// The first of two placeholders must match a character, so empty text does not
// compile. TypeScript would reduce two strings to one, which can be empty.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PermissionName = `${any}${string}`;

export type RouteAccess = "public" | { readonly permission: PermissionName };
