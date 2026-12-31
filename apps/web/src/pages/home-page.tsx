import { APP_NAME } from "../shell/constants/shell.js";
import { Page } from "../shell/page.js";

export const HomePage = () => (
  <Page title={APP_NAME}>
    <p>This app is being built.</p>
  </Page>
);
