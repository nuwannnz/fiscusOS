export const AVAILABILITY = {
  available: { word: "Available", tone: "positive" },
  unavailable: { word: "Unavailable", tone: "negative" },
  unknown: { word: "Not known", tone: "neutral" },
} as const;

/** What the client reports when the API gives no answer of its own. */
export const NO_ANSWER_CODES = ["unreachable", "unexpected_response"];
