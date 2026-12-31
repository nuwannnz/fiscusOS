export type ReceivedRequest = {
  headers: Record<string, string | string[] | undefined>;
  rawBody?: Uint8Array;
};

// Express gives an empty object for an empty body, so only its size can tell.
// The headers give no size for chunks, and nothing keeps an unread body.
export const hasBody = ({ headers, rawBody }: ReceivedRequest) =>
  rawBody
    ? rawBody.length > 0
    : headers["transfer-encoding"] !== undefined ||
      Number(headers["content-length"]) > 0;
