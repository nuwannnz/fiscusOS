import { screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { answerWith } from "../../api/test/helpers/answer-with.js";
import { routes } from "../../routes.js";
import { openPage } from "../../test/helpers/open-page.js";

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
});

const readParts = async () => {
  await screen.findByRole("heading", { level: 1, name: "System status" });
  return screen
    .getAllByRole("definition")
    .map((definition) => definition.textContent);
};

it.each([
  ["both work", { database: "available" }, 200, ["Available", "Available"]],
  [
    "the database is down",
    { database: "unavailable" },
    200,
    ["Available", "Unavailable"],
  ],
  ["the API is down", "", 502, ["Unavailable", "Not known"]],
])("shows when %s", async (_name, body, status, expected) => {
  const sent = answerWith(body, { status });
  openPage(routes, "/status");

  expect(await readParts()).toEqual(expected);
  expect(sent.mock.lastCall?.[0]).toBe("/v1/status");
});

it("checks again on request", async () => {
  answerWith("").mockRejectedValueOnce(new TypeError("Failed to fetch"));
  const { user } = openPage(routes, "/status");
  expect(await readParts()).toEqual(["Unavailable", "Not known"]);
  answerWith({ database: "available" });

  await user.click(screen.getByRole("button", { name: "Check again" }));

  expect(await screen.findByText("Everything is working.")).toBeTruthy();
});

it("shows the error page when the API itself reports a failure", async () => {
  const failure = { code: "internal_error", message: "Oops.", requestId: "id" };
  answerWith(failure, { status: 500 });
  openPage(routes, "/status");

  expect((await screen.findByRole("alert")).textContent).toContain("Oops.");
});
