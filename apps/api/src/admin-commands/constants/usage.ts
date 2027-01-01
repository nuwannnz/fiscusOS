export const CREATE_COMMAND = "platform:create-admin";

export const CREATE_USAGE = `Give only a name and an email address, such as: pnpm ${CREATE_COMMAND} --name "Ada Lovelace" --email ada@example.com. The password is asked for, and is never an option.`;

export const RESET_COMMAND = "platform:reset-admin-password";

export const RESET_USAGE = `Give only an email address, such as: pnpm ${RESET_COMMAND} --email ada@example.com. The new password is asked for, and is never an option.`;
