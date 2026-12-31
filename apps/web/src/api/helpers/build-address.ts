import { PATH_NAME, type RouteDescription } from "@fiscus-os/contracts";

export type RequestValues = Readonly<Record<string, unknown>>;

const encodeSegment = (name: string, value: unknown) => {
  const text = String(value ?? "");
  // Browsers resolve dots even when encoded, which would reach another route.
  if (["", ".", ".."].includes(text)) {
    throw new Error(`The path value "${name}" is empty, "." or "..".`);
  }
  return encodeURIComponent(text);
};

export const buildAddress = (
  { path }: RouteDescription,
  parameters: RequestValues = {},
  query: RequestValues = {},
) => {
  const address = path.replace(PATH_NAME, (_match, name: string) =>
    [parameters[name]]
      .flat()
      .map((value) => encodeSegment(name, value))
      .join("/"),
  );
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    for (const item of [value].flat()) {
      if (item !== undefined) search.append(name, String(item));
    }
  }
  return search.size > 0 ? `${address}?${search}` : address;
};
