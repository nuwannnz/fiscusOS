export const DUPLICATE_VALUE = {
  message: 'duplicate key value violates unique constraint "users_email_key"',
  code: "23505",
  detail: "Key (email)=(jane@example.com) already exists.",
  schema: "public",
  table: "users",
  constraint: "users_email_key",
  severity: "ERROR",
  routine: "_bt_check_unique",
};

export const INVALID_VALUE = {
  message: 'invalid input syntax for type uuid: "jane@example.com"',
  code: "22P02",
  where: "unnamed portal parameter $1 = 'jane@example.com'",
  severity: "ERROR",
  routine: "string_to_uuid",
};
