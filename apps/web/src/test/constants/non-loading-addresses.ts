// XML namespaces, schema names, help links, and addresses that React Router and
// Zod only parse: named in the bundle, never fetched.
export const NON_LOADING_ADDRESSES: ReadonlySet<string> = new Set([
  "http://[${e}]",
  "http://json-schema.org/draft-04/schema#",
  "http://json-schema.org/draft-07/schema#",
  "http://localhost",
  "http://www.w3.org/1998/Math/MathML",
  "http://www.w3.org/1999/xlink",
  "http://www.w3.org/2000/svg",
  "http://www.w3.org/XML/1998/namespace",
  "https://github.com/ungap/url-search-params.",
  "https://json-schema.org/draft/2020-12/schema",
  "https://react.dev/errors/",
  "https://tailwindcss.com",
  "https://reactrouter.com/en/main/routers/picking-a-router.",
]);
