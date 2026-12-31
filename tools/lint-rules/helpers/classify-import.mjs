import { dirname, relative, resolve, sep } from "node:path";
import {
  APP_KINDS,
  COMPOSED_LAYERS,
  ENTRY_POINT,
  LAYERS,
  MODULE_KIND,
  PACKAGE_KINDS,
  SCOPE,
  UNLAYERED,
} from "../constants/boundaries.mjs";

const toProjectPath = (root, path) => relative(root, path).split(sep).join("/");

const findArea = (modulePath) => {
  if (/^(src(\/index(\.[cm]?[jt]sx?)?)?)?$/.test(modulePath)) {
    return ENTRY_POINT;
  }
  const layer = LAYERS.find((name) =>
    `${modulePath}/`.startsWith(`src/${name}/`),
  );
  return layer ?? UNLAYERED;
};

export const classifySource = (root, filePath) => {
  const path = toProjectPath(root, filePath);
  const module = path.match(/^(packages\/modules\/([^/]+))\/(.*)$/);
  if (module) {
    const [, moduleRoot, name, modulePath] = module;
    return {
      kind: MODULE_KIND,
      name,
      moduleRoot: resolve(root, moduleRoot),
      area: findArea(modulePath),
    };
  }
  return { kind: path.split("/")[1] };
};

export const classifyTarget = (source, filePath, specifier) => {
  if (/^(\.\.?(\/|$)|\/)/.test(specifier)) {
    if (!source.moduleRoot) return { type: "ignored" };
    const modulePath = toProjectPath(
      source.moduleRoot,
      resolve(dirname(filePath), specifier),
    );
    if (modulePath === ".." || modulePath.startsWith("../")) {
      return { type: "outside" };
    }
    return { type: "area", area: findArea(modulePath) };
  }
  if (specifier.startsWith("#") && source.moduleRoot) return { type: "alias" };
  if (!specifier.startsWith(SCOPE)) return { type: "external" };
  const [name, ...subpath] = specifier.slice(SCOPE.length).split("/");
  if ([...PACKAGE_KINDS, ...APP_KINDS].includes(name)) {
    return { type: "workspace", kind: name };
  }
  const isComposed =
    source.kind === "api" && COMPOSED_LAYERS.includes(subpath.join("/"));
  if (subpath.length > 0 && !isComposed) return { type: "internals" };
  if (name === source.name) return { type: "self" };
  return { type: "workspace", kind: MODULE_KIND };
};
