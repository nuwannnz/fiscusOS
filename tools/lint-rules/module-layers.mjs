import {
  ALLOWED_BY_KIND,
  ALLOWED_BY_LAYER,
  DOMAIN_BANNED_PACKAGES,
} from "./constants/boundaries.mjs";
import { classifySource, classifyTarget } from "./helpers/classify-import.mjs";
import { findWorkspaceRoot } from "./helpers/find-workspace-root.mjs";

const findProblem = (source, target, specifier) => {
  const layer = ALLOWED_BY_LAYER[source.area];
  switch (target.type) {
    case "outside":
      return "a relative path cannot leave its module";
    case "alias":
      return "the target of a # import cannot be checked";
    case "internals":
      return "a module is imported only through its entry point";
    case "self":
      return "a module cannot import its own package name";
    case "area":
      return layer.layers.includes(target.area)
        ? undefined
        : `${source.area} cannot import ${target.area}`;
    case "workspace": {
      const allowed = layer?.workspace ?? ALLOWED_BY_KIND[source.kind] ?? [];
      return allowed.includes(target.kind)
        ? undefined
        : `${source.area ?? source.kind} cannot import ${target.kind}`;
    }
    case "external":
      return source.area === "domain" && DOMAIN_BANNED_PACKAGES.test(specifier)
        ? "domain cannot depend on a framework"
        : undefined;
    default:
      return undefined;
  }
};

export default {
  meta: {
    type: "problem",
    messages: { forbidden: "'{{specifier}}' is not allowed: {{reason}}." },
  },
  create(context) {
    const source = classifySource(
      findWorkspaceRoot(context.filename),
      context.filename,
    );
    const check = (node) => {
      const specifier = node.source?.value;
      if (typeof specifier !== "string") return;
      const target = classifyTarget(source, context.filename, specifier);
      const reason = findProblem(source, target, specifier);
      if (reason) {
        context.report({
          node,
          messageId: "forbidden",
          data: { specifier, reason },
        });
      }
    };
    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    };
  },
};
