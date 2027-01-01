import { expect, it } from "vitest";
import { configurationSchema } from "./configuration-schema.js";

const { TRUSTED_PROXIES, SMTP_URL, SMTP_TLS, EMAIL_FROM, WEB_URL } =
  configurationSchema.shape;

it.each([
  [undefined, []],
  ["10.0.0.1", ["10.0.0.1"]],
  ["10.0.0.0/8, fd00::/8,::1", ["10.0.0.0/8", "fd00::/8", "::1"]],
])("reads the trusted proxies %s", (text, expected) => {
  expect(TRUSTED_PROXIES.parse(text)).toEqual(expected);
});

it.each(["true", "1", "10.0.0.0/99", "10.0.0.1 10.0.0.2"])(
  "refuses %s as trusted proxies",
  (text) => {
    expect(() => TRUSTED_PROXIES.parse(text)).toThrow("Expected IP addresses");
  },
);

it("reads the mail settings, which require encryption unless it is turned off", () => {
  const address = "smtps://user:p%40ss@mail.example.com:465";

  expect(SMTP_URL.parse(address).href).toBe(address);
  expect(SMTP_TLS.parse(undefined)).toBe("required");
  expect(SMTP_TLS.parse("off")).toBe("off");
  expect(EMAIL_FROM.parse("no-reply@example.com")).toBe("no-reply@example.com");
  expect(WEB_URL.parse("https://books.example.com").href).toBe(
    "https://books.example.com/",
  );
});

it.each([
  ["a missing mail server", SMTP_URL, undefined],
  ["another protocol", SMTP_URL, "https://user:secret@mail.example.com"],
  ["a mail server without a host", SMTP_URL, "smtp:secret"],
  ["an unknown encryption", SMTP_TLS, "secret"],
  ["a sender that is not an address", EMAIL_FROM, "secret"],
  ["a missing web address", WEB_URL, undefined],
  ["a web address with a path", WEB_URL, "https://example.com/secret"],
  ["a web address with a password", WEB_URL, "https://user:secret@example.com"],
])("refuses %s without repeating it", (_name, setting, value) => {
  const result = setting.safeParse(value);

  expect(result.error?.message).toContain("Expected");
  expect(result.error?.message).not.toContain("secret");
});
