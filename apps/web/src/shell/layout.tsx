import { I18nProvider, RouterProvider, TopBar } from "@fiscus-os/ui";
import {
  Outlet,
  ScrollRestoration,
  useHref,
  useLocation,
  useNavigate,
  useNavigation,
  useRouteLoaderData,
} from "react-router";
import { PLATFORM_ROUTE_ID } from "../pages/platform/constants/platform.js";
import { APP_NAME, LOCALE, TABS } from "./constants/shell.js";
import { useFocusOnNavigation } from "./helpers/use-focus-on-navigation.js";
import { useIsSlow } from "./helpers/use-is-slow.js";
import { LoadingMessage } from "./loading-message.js";
import { PlatformBar } from "./platform-bar.js";

export const Layout = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isPlatform = useRouteLoaderData(PLATFORM_ROUTE_ID) !== undefined;
  const main = useFocusOnNavigation(pathname);
  // The current page stays, so that anything typed in it is not lost.
  const isSlow = useIsSlow(useNavigation().state !== "idle");

  return (
    <I18nProvider locale={LOCALE}>
      <RouterProvider
        navigate={(href) => void navigate(href)}
        useHref={useHref}
      >
        {isPlatform ? (
          <PlatformBar current={pathname} />
        ) : (
          <TopBar title={APP_NAME} tabs={TABS} current={pathname} />
        )}
        <main
          ref={main}
          tabIndex={-1}
          className="mx-auto flex max-w-3xl flex-col gap-3 p-5 outline-none max-md:p-3"
        >
          <div role="status">{isSlow && <LoadingMessage />}</div>
          <Outlet />
        </main>
        <ScrollRestoration />
      </RouterProvider>
    </I18nProvider>
  );
};
