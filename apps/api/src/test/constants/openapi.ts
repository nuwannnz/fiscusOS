export const NUMBER_SCHEMA = {
  type: "number",
  minimum: Number.MIN_SAFE_INTEGER,
  maximum: Number.MAX_SAFE_INTEGER,
};

const NAMED_SCHEMA = {
  type: "object",
  properties: { name: { type: "string" } },
  required: ["name"],
  additionalProperties: false,
};

export const SAMPLE_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    owner: NAMED_SCHEMA,
    tags: { type: "array", items: NAMED_SCHEMA },
  },
  required: ["name", "owner", "tags"],
  additionalProperties: false,
};
