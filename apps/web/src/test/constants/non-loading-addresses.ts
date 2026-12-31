// XML namespaces, help links of React and React Router, and a base that React
// Router uses to read addresses: named in the bundle, never fetched.
export const NON_LOADING_ADDRESSES: ReadonlySet<string> = new Set([
  "http://localhost",
  "http://www.w3.org/1998/Math/MathML",
  "http://www.w3.org/1999/xlink",
  "http://www.w3.org/2000/svg",
  "http://www.w3.org/XML/1998/namespace",
  "https://react.dev/errors/",
  "https://tailwindcss.com",
  "https://reactrouter.com/en/main/routers/picking-a-router.",
]);
