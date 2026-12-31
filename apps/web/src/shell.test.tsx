import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiFailure } from "./api/api-failure.js";
import { createRoutes, routes } from "./routes.js";
import { LOADING_DELAY_MS } from "./shell/constants/shell.js";
import { openPage } from "./test/helpers/open-page.js";

const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name });

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the shell", () => {
  it("shows a page in one main landmark, with its name in the tab", async () => {
    openPage(routes, "/");

    expect(screen.getByRole("main").contains(await heading("fiscusOS"))).toBe(
      true,
    );
    expect(document.title).toBe("fiscusOS");
    expect(
      screen.getByRole("link", { name: "Home" }).getAttribute("aria-current"),
    ).toBe("page");
  });

  it("shows the not-found page for an unknown address, with a way back", async () => {
    const { user } = openPage(routes, "/nowhere");
    expect(await heading("Page not found")).toBeTruthy();
    expect(document.title).toBe("Page not found · fiscusOS");

    await user.click(screen.getByRole("link", { name: "go to the home page" }));

    expect(await heading("fiscusOS")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });

  it("does not move focus when it first opens", async () => {
    openPage(routes, "/");
    await heading("fiscusOS");

    expect(document.activeElement).toBe(document.body);
  });
});

describe("a page that loads", () => {
  it("says so at first, and keeps the current page during later waits", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let finish = () => {};
    const wait = () =>
      new Promise<null>((resolve) => (finish = () => resolve(null)));
    const pages = createRoutes([
      { index: true, element: <h1>First</h1>, loader: wait },
      { path: "slow", element: <h1>Slow</h1>, loader: wait },
    ]);
    const { router } = openPage(pages, "/");
    expect(await screen.findByText("Loading…")).toBeTruthy();
    await act(async () => finish());
    await heading("First");

    act(() => void router.navigate("/slow"));
    expect(screen.queryByText("Loading…")).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(LOADING_DELAY_MS));

    expect(screen.getByText("Loading…")).toBeTruthy();
    expect(await heading("First")).toBeTruthy();
    await act(async () => finish());
    expect(await heading("Slow")).toBeTruthy();
    expect(screen.queryByText("Loading…")).toBeNull();
    vi.useRealTimers();
  });
});

describe("a page that fails", () => {
  const openFailing = (loader: () => unknown) =>
    openPage(
      createRoutes([{ index: true, element: <h1>Loaded</h1>, loader }]),
      "/",
    );

  it("shows the API's message and request ID, keeps the shell, and can try again", async () => {
    const loader = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiFailure({
          code: "internal_error",
          message: "It broke.",
          requestId: "request-1",
        }),
      )
      .mockResolvedValue(null);
    const { user } = openFailing(loader);

    expect(await heading("Something went wrong")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain(
      "It broke. Request ID: request-1",
    );
    expect(screen.getByRole("link", { name: "Home" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await heading("Loaded")).toBeTruthy();
  });

  it("does not show the text of an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    openFailing(() => {
      throw new Error("secret detail");
    });

    expect(await heading("Something went wrong")).toBeTruthy();
    expect(document.body.textContent).not.toContain("secret detail");
  });

  it("shows the not-found page when what it asked for does not exist", async () => {
    openFailing(() => {
      throw new Response(null, { status: 404 });
    });

    expect(await heading("Page not found")).toBeTruthy();
  });
});
