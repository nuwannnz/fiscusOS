export const parsePostgresUrl = (value: string) => {
  try {
    const { protocol, username, password, pathname } = new URL(value);
    if (protocol !== "postgres:" && protocol !== "postgresql:") return;
    if (!username || !password) return;
    return {
      role: decodeURIComponent(username),
      password: decodeURIComponent(password),
      database: pathname.slice(1),
    };
  } catch {
    return;
  }
};
