class DatabaseError extends Error {}

export function createDatabaseError(sample: {
  message: string;
  code: string;
}): Error {
  const { message, ...properties } = sample;
  return Object.assign(new DatabaseError(message), properties);
}
