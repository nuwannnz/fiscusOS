import { I18nProvider, RouterProvider, TopBar } from "@fiscus-os/ui";
import {
  Outlet,
  ScrollRestoration,
  useHref,
  useLocation,
  useNavigate,
  useNavigation,
} from "react-router";
import { APP_NAME, LOCALE, TABS } from "./constants/shell.js";
import { useFocusOnNavigation } from "./helpers/use-focus-on-navigation.js";
import { useIsSlow } from "./helpers/use-is-slow.js";
import { LoadingMessage } from "./loading-message.js";

export const Layout = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const main = useFocusOnNavigation(pathname);
  // The current page stays, so that anything typed in it is not lost.
  const isSlow = useIsSlow(useNavigation().state !== "idle");

  return (
    <I18nProvider locale={LOCALE}>
      <RouterProvider
        navigate={(href) => void navigate(href)}
        useHref={useHref}
      >
        <TopBar title={APP_NAME} tabs={TABS} current={pathname} />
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
