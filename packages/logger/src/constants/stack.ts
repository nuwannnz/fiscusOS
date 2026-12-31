// Such as "Error: ", "TypeError [ERR_INVALID_URL]: ", or "Error" without a message.
export const STACK_NAME = /^[\w$.]+(?: \[\w+\])?(?:: )?/;

export const STACK_LINES = /^(?:\n {4}at .*)+$/;
