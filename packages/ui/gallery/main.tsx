import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { I18nProvider } from "../src/index.js";
import "../src/styles/index.css";
import { Gallery } from "./gallery.js";

const root = document.getElementById("root");
if (!root) throw new Error("Missing the root element");

createRoot(root).render(
  <StrictMode>
    <I18nProvider locale="en-GB">
      <Gallery />
    </I18nProvider>
  </StrictMode>,
);
