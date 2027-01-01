/** Nothing if the text is not a URL with one of these protocols, and a host. */
export const parseUrl = (
  text: string,
  protocols: readonly string[],
): URL | undefined => {
  const url = URL.parse(text);
  return url && url.hostname !== "" && protocols.includes(url.protocol)
    ? url
    : undefined;
};
