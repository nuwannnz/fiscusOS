import { TextLink } from "@fiscus-os/ui";
import { PLATFORM_FORGOTTEN_PASSWORD } from "../platform/constants/platform.js";
import { ChoosePasswordPage } from "./choose-password-page.js";

export const ResetPasswordPage = () => (
  <ChoosePasswordPage
    title="Choose a new password"
    introduction="Setting it signs you out everywhere. Then sign in with the new password."
    incompleteLinkHelp="Open the link in your email again, or copy all of it."
  >
    <p>
      <TextLink href={PLATFORM_FORGOTTEN_PASSWORD}>Ask for a new link</TextLink>
    </p>
  </ChoosePasswordPage>
);
