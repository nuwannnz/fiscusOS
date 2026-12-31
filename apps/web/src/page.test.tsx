import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { findRemoteAddresses } from "./test/helpers/find-remote-addresses.js";
import { readBuiltFiles } from "./test/helpers/read-built-files.js";
import { readBuiltPage } from "./test/helpers/read-built-page.js";

describe("built page", () => {
  it("has a language and a title", () => {
    const page = readBuiltPage();

    expect(page.documentElement.lang).toBe("en");
    expect(page.title).toBe("fiscusOS");
  });

  it("sets the viewport to the device width", () => {
    const viewport = readBuiltPage().querySelector('meta[name="viewport"]');

    expect(viewport?.getAttribute("content")).toBe(
      "width=device-width, initial-scale=1",
    );
  });

  it("has a policy that allows only its own files, before anything loads", () => {
    const [first] = readBuiltPage().head.children;

    expect(first?.getAttribute("http-equiv")).toBe("Content-Security-Policy");
    const policy = first?.getAttribute("content");
    expect(policy).toContain("default-src 'none'; script-src 'self'");
    expect(policy).not.toMatch(/unsafe|nonce|https?:/);
    expect(
      readBuiltPage().querySelector("style, script:not([src])"),
    ).toBeNull();
  });

  it("says that JavaScript is required when it is disabled", () => {
    const notice = readBuiltPage().querySelector("noscript");

    expect(notice?.textContent?.replace(/\s+/g, " ").trim()).toBe(
      "fiscusOS requires JavaScript. Turn it on in your browser, then reload this page.",
    );
  });

  it("loads nothing from other hosts", () => {
    const addresses = [
      ...readBuiltPage().querySelectorAll("[src], [href]"),
    ].map(
      (element) =>
        element.getAttribute("src") ?? element.getAttribute("href") ?? "",
    );

    expect(addresses.length).toBeGreaterThan(0);
    for (const address of addresses) expect(address).toMatch(/^\/(?!\/)/);
    for (const { name, text } of readBuiltFiles()) {
      expect(findRemoteAddresses(text), name).toEqual([]);
    }
  });

  it("shows the app in the built page's root element", async () => {
    const root = readBuiltPage().querySelector("#root");
    document.body.append(document.adoptNode(root!));

    await import("./main.js");

    expect(
      await screen.findByRole("heading", { level: 1, name: "fiscusOS" }),
    ).toBeDefined();
    expect(findRemoteAddresses(document.documentElement.outerHTML)).toEqual([]);
  });
});
