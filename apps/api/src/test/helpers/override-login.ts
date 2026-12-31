// Parameters override the URL's username, so only Postgres sees the real role.
export const overrideLogin = (applicationUrl: string, loginUrl: string) => {
  const url = new URL(applicationUrl);
  const login = new URL(loginUrl);
  url.searchParams.set("user", decodeURIComponent(login.username));
  url.searchParams.set("password", decodeURIComponent(login.password));
  return url.href;
};
