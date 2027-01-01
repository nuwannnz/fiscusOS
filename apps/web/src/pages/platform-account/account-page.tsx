import { Page } from "../../shell/page.js";
import { PasswordCard } from "./password-card.js";
import { SessionsCard } from "./sessions-card.js";

/** Where platform users look after their own password and sessions. */
export const AccountPage = () => (
  <Page title="Your account">
    <PasswordCard />
    <SessionsCard />
  </Page>
);
