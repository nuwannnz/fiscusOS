export const ERRORS = {
  invalid_request: {
    status: 400,
    message: "The request is not valid. Check it and try again.",
  },
  not_found: {
    status: 404,
    message: "Nothing was found at this address.",
  },
  request_too_large: {
    status: 413,
    message: "The request is too large. Send less data.",
  },
  internal_error: {
    status: 500,
    message:
      "Something went wrong. Try again, and quote the request ID if it continues.",
  },
} as const;
