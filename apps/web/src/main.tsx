import "@fiscus-os/ui/styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { config } from "zod";
import { routes } from "./routes.js";

// Zod otherwise compiles its checks with eval, which the policy blocks.
config({ jitless: true });

const root = document.getElementById("root");
if (!root) throw new Error("The page has no #root element to show the app in.");

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={createBrowserRouter(routes)} />
  </StrictMode>,
);
