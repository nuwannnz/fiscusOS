import { expect, it } from "vitest";
import { readSmtpUrl } from "./read-smtp-url.js";

it.each([
  ["smtp://mail", { host: "mail", port: 587, secure: false }],
  ["smtp://mail:1025", { host: "mail", port: 1025, secure: false }],
  [
    "smtps://ada%40example.com:p%2Fss@mail.example.com",
    {
      host: "mail.example.com",
      port: 465,
      secure: true,
      auth: { user: "ada@example.com", pass: "p/ss" },
    },
  ],
  ["smtp://[::1]:25", { host: "::1", port: 25, secure: false }],
])("reads %s", (text, expected) => {
  expect(readSmtpUrl(new URL(text))).toEqual(expected);
});
