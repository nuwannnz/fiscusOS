import {
  ALLOWED_BY_KIND,
  ALLOWED_BY_LAYER,
  DOMAIN_BANNED_PACKAGES,
} from "../constants/boundaries.mjs";

export const findProblem = (source, target, specifier) => {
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
