import { chromium } from "@playwright/test";
import { INSTALL_COMMAND } from "../constants/environment.js";

export async function requireBrowser(): Promise<void> {
  try {
    const browser = await chromium.launch();
    await browser.close();
  } catch (error) {
    if (!String(error).includes("Executable doesn't exist")) throw error;
    throw new Error(`The browser is not installed. Run: ${INSTALL_COMMAND}`, {
      cause: error,
    });
  }
}
