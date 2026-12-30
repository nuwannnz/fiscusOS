import ts from "typescript";
import { HIDDEN_MODIFIERS, RAW_TYPE_FLAGS } from "../constants/raw-values.mjs";

const findRawName = (type) =>
  RAW_TYPE_FLAGS.find(([flag]) => type.flags & flag)?.[1];

const isHidden = (declaration) =>
  Boolean(ts.getCombinedModifierFlags(declaration) & HIDDEN_MODIFIERS) ||
  Boolean(declaration.name && ts.isPrivateIdentifier(declaration.name));

const isCallable = (type) =>
  type.getCallSignatures().length > 0 ||
  type.getConstructSignatures().length > 0;

export const findRawValues = (checker, sourceFile) => {
  const found = new Map();
  const visited = new Map();
  const openAliases = new Set();
  const isLocal = (declaration) => declaration?.getSourceFile() === sourceFile;

  // A concrete type may be a brand on a raw one.
  const isBranded = (members) =>
    members.some(findRawName) &&
    members.some(
      (member) =>
        !findRawName(member) && checker.getPropertiesOfType(member).length > 0,
    );

  const isProjectAlias = (symbol) =>
    symbol?.declarations?.some(
      (declaration) => !declaration.getSourceFile().isDeclarationFile,
    );

  const walk = (type, node) => {
    const raw = findRawName(type);
    if (raw) {
      found.set(node, raw);
      return;
    }
    if (!visited.has(node)) visited.set(node, new Set());
    if (visited.get(node).has(type)) return;
    visited.get(node).add(type);

    if (type.isIntersection() && isBranded(type.types)) return;
    if (type.isUnionOrIntersection()) {
      for (const member of type.types) walk(member, node);
      return;
    }
    const { TypeParameter, IndexedAccess, Conditional } = ts.TypeFlags;
    if (type.flags & (TypeParameter | IndexedAccess)) {
      const constraint = checker.getBaseConstraintOfType(type);
      if (constraint) walk(constraint, node);
      return;
    }
    for (const argument of type.aliasTypeArguments ?? []) walk(argument, node);
    // The base constraint of a conditional type can drop a raw branch.
    if (type.flags & Conditional) {
      const { trueType, falseType } = type.root.node;
      for (const branch of [trueType, falseType]) {
        walk(checker.getTypeFromTypeNode(branch), node);
      }
    }
    if (!(type.flags & ts.TypeFlags.Object)) return;
    const isReference = type.objectFlags & ts.ObjectFlags.Reference;
    if (isReference) {
      for (const argument of checker.getTypeArguments(type)) {
        walk(argument, node);
      }
    }
    // A tuple's own members repeat its type arguments, plus a numeric length.
    if (checker.isTupleType(type)) return;
    const { aliasSymbol } = type;
    // A local alias may name a library mapped type such as Record.
    const isOwn = [type.symbol, aliasSymbol].some((symbol) =>
      symbol?.declarations?.some(isLocal),
    );
    // An inline mapped or rest type is new here, though its members are not.
    const { Mapped, ObjectRestType } = ts.ObjectFlags;
    const isDerived =
      type.objectFlags & ObjectRestType ||
      (type.objectFlags & Mapped && !isProjectAlias(aliasSymbol));
    if (!isOwn && !isDerived) return;
    // A recursive generic alias expands forever.
    if (openAliases.has(aliasSymbol)) return;
    if (aliasSymbol) openAliases.add(aliasSymbol);
    walkMembers(isReference ? type.target : type, node);
    openAliases.delete(aliasSymbol);
  };

  const walkMembers = (type, node) => {
    // Inherited members are skipped, so the base type shows what it holds.
    if (type.isClassOrInterface()) {
      for (const base of checker.getBaseTypes(type)) walk(base, node);
    }
    // Spreads, rests and mapped types copy members that other files declare.
    const isCopy =
      !type.isClassOrInterface() && type.getConstructSignatures().length === 0;
    for (const property of checker.getPropertiesOfType(type)) {
      walkProperty(property, node, isCopy);
    }
    for (const signature of [
      ...type.getCallSignatures(),
      ...type.getConstructSignatures(),
    ]) {
      walkSignature(signature);
    }
    for (const index of checker.getIndexInfosOfType(type)) {
      const local = isLocal(index.declaration) ? index.declaration : undefined;
      if (index.declaration && !local && !isCopy) continue;
      walk(index.keyType, local ?? node);
      walk(index.type, local ?? node);
    }
  };

  const walkProperty = (property, node, isCopy) => {
    const declarations = property.declarations ?? [];
    const local = declarations.filter(isLocal);
    // Mapped type properties have no declaration, unlike inherited ones.
    if (declarations.length > 0 && local.length === 0 && !isCopy) return;
    if (declarations.some(isHidden)) return;
    const readable = local.find(
      (declaration) => !ts.isSetAccessorDeclaration(declaration),
    );
    if (readable || local.length === 0) {
      walk(checker.getTypeOfSymbol(property), readable ?? node);
    }
    for (const setter of local.filter(ts.isSetAccessorDeclaration)) {
      const [parameter] = setter.parameters;
      walk(checker.getTypeAtLocation(parameter), parameter);
    }
  };

  // Inherited and default constructors have no local declaration.
  const walkSignature = (signature) => {
    const declaration = signature.getDeclaration();
    if (!isLocal(declaration) || isHidden(declaration)) return;
    for (const parameter of signature.getParameters()) {
      walk(
        checker.getTypeOfSymbol(parameter),
        parameter.valueDeclaration ?? declaration,
      );
    }
    walk(checker.getReturnTypeOfSignature(signature), declaration);
  };

  // Finds the functions an exported value holds.
  const walkValue = (type, node, seen = new Set()) => {
    const value = checker.getNonNullableType(type);
    if (isCallable(value)) return walk(value, node);
    if (seen.has(value)) return;
    seen.add(value);
    // Members of a union share few properties, so each is read alone.
    if (value.isUnion()) {
      for (const member of value.types) walkValue(member, node, seen);
      return;
    }
    for (const property of checker.getPropertiesOfType(value)) {
      const declarations = property.declarations ?? [];
      const local = declarations.find(isLocal);
      // Mapped type and tuple properties have no declaration.
      if (declarations.length > 0 && !local) continue;
      if (declarations.some(isHidden)) continue;
      walkValue(checker.getTypeOfSymbol(property), local ?? node, seen);
    }
    for (const index of checker.getIndexInfosOfType(value)) {
      walkValue(index.type, node, seen);
    }
  };

  const walkExport = (symbol) => {
    const declaration = symbol.declarations?.find(isLocal);
    // Re-exports are checked in the file that declares them.
    if (!declaration) return;
    const { Class, Interface, TypeAlias, Module, Value } = ts.SymbolFlags;
    if (symbol.flags & (Class | Interface | TypeAlias)) {
      walk(checker.getDeclaredTypeOfSymbol(symbol), declaration);
    }
    if (symbol.flags & Module) walkExports(symbol);
    // A function may share its name with a type.
    if (!(symbol.flags & Value)) return;
    const valueDeclaration = isLocal(symbol.valueDeclaration)
      ? symbol.valueDeclaration
      : declaration;
    const type = checker.getTypeOfSymbol(symbol);
    // Namespace members are already walked as exports.
    if (!(symbol.flags & Module) || isCallable(type)) {
      walkValue(type, valueDeclaration);
    }
  };

  const walkExports = (moduleSymbol) => {
    for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
      walkExport(
        symbol.flags & ts.SymbolFlags.Alias
          ? checker.getAliasedSymbol(symbol)
          : symbol,
      );
    }
  };

  const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
  if (moduleSymbol) walkExports(moduleSymbol);
  return found;
};
