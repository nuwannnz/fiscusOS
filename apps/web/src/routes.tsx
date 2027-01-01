import type { RouteObject } from "react-router";
import { ErrorPage } from "./pages/error-page.js";
import { HomePage } from "./pages/home-page.js";
import { NotFoundPage } from "./pages/not-found-page.js";
import { loadSystemStatus } from "./pages/system-status/load-system-status.js";
import { SystemStatusPage } from "./pages/system-status/system-status-page.js";
import { Layout } from "./shell/layout.js";
import { LoadingMessage } from "./shell/loading-message.js";

/** Pages inside the layout, which stays when one of them fails or loads. */
export const createRoutes = (pages: RouteObject[]): RouteObject[] => [
  {
    element: <Layout />,
    // Shown only when the layout itself fails.
    errorElement: (
      <main className="p-5">
        <ErrorPage />
      </main>
    ),
    children: [
      {
        errorElement: <ErrorPage />,
        hydrateFallbackElement: <LoadingMessage />,
        children: [...pages, { path: "*", element: <NotFoundPage /> }],
      },
    ],
  },
];

export const routes = createRoutes([
  { index: true, element: <HomePage /> },
  {
    path: "status",
    element: <SystemStatusPage />,
    loader: loadSystemStatus,
  },
]);
