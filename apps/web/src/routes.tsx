import type { RouteObject } from "react-router";
import { ErrorPage } from "./pages/error-page.js";
import { HomePage } from "./pages/home-page.js";
import { NotFoundPage } from "./pages/not-found-page.js";
import { PLATFORM_ROUTE_ID } from "./pages/platform/constants/platform.js";
import {
  loadPlatformUser,
  keepPageAfterFailure,
} from "./pages/platform/load-platform-user.js";
import { signIn, signOut } from "./pages/platform/platform-actions.js";
import { PlatformHomePage } from "./pages/platform/platform-home-page.js";
import { PlatformPages } from "./pages/platform/platform-pages.js";
import { PlatformSignInPage } from "./pages/platform/platform-sign-in-page.js";
import { acceptInvitation } from "./pages/platform-invitation/accept-invitation.js";
import { AcceptInvitationPage } from "./pages/platform-invitation/accept-invitation-page.js";
import { InviteUserPage } from "./pages/platform-users/invite-user-page.js";
import {
  loadManagedUser,
  loadPlatformUsers,
} from "./pages/platform-users/load-platform-users.js";
import {
  changeRole,
  deactivateUser,
  inviteUser,
  resendInvitation,
} from "./pages/platform-users/platform-user-actions.js";
import { PlatformUserPage } from "./pages/platform-users/platform-user-page.js";
import { PlatformUsersPage } from "./pages/platform-users/platform-users-page.js";
import { loadSystemStatus } from "./pages/system-status/load-system-status.js";
import { SystemStatusPage } from "./pages/system-status/system-status-page.js";
import { Layout } from "./shell/layout.js";
import { LoadingMessage } from "./shell/loading-message.js";

/** Pages for a signed-in platform user. */
export const createPlatformRoute = (pages: RouteObject[]): RouteObject => ({
  id: PLATFORM_ROUTE_ID,
  element: <PlatformPages />,
  loader: loadPlatformUser,
  shouldRevalidate: keepPageAfterFailure,
  children: pages,
});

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
  {
    path: "platform",
    children: [
      { path: "sign-in", element: <PlatformSignInPage />, action: signIn },
      { path: "sign-out", action: signOut },
      {
        path: "invitation",
        element: <AcceptInvitationPage />,
        action: acceptInvitation,
      },
      createPlatformRoute([
        { index: true, element: <PlatformHomePage /> },
        {
          path: "users",
          children: [
            {
              index: true,
              element: <PlatformUsersPage />,
              loader: loadPlatformUsers,
              shouldRevalidate: keepPageAfterFailure,
            },
            {
              path: "invite",
              element: <InviteUserPage />,
              action: inviteUser,
            },
            {
              path: ":id",
              element: <PlatformUserPage />,
              loader: loadManagedUser,
              shouldRevalidate: keepPageAfterFailure,
            },
            { path: ":id/invitation", action: resendInvitation },
            { path: ":id/role", action: changeRole },
            { path: ":id/deactivation", action: deactivateUser },
          ],
        },
      ]),
    ],
  },
]);
