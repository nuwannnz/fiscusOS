import { TextLink } from "@fiscus-os/ui";
import { Page } from "../shell/page.js";

export const NotFoundPage = () => (
  <Page title="Page not found">
    <p>
      There is nothing at this address. Check it for mistakes, or{" "}
      <TextLink href="/">go to the home page</TextLink>.
    </p>
  </Page>
);
