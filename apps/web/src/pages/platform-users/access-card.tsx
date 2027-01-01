import { Button, Card, SelectField } from "@fiscus-os/ui";
import { useState } from "react";
import { ConfirmPasswordDialog } from "../platform/confirm-password-dialog.js";
import { PLATFORM_USERS, ROLE_NAMES } from "../platform/constants/platform.js";
import { ROLE_OPTIONS } from "./constants/platform-users.js";
import type { ManagedUser } from "./load-platform-users.js";

export const AccessCard = ({ user }: { readonly user: ManagedUser }) => {
  const [role, setRole] = useState<string>(user.role);
  const [asking, setAsking] = useState<"role" | "deactivation">();
  const address = `${PLATFORM_USERS}/${user.id}`;
  const close = () => setAsking(undefined);

  return (
    <Card title="Access">
      <div className="flex flex-col items-start gap-3">
        <SelectField
          label="Role"
          options={ROLE_OPTIONS}
          value={role}
          onChange={setRole}
          help="Platform admins can also invite users and change their access."
        />
        <div className="flex flex-wrap gap-2">
          <Button
            isDisabled={role === user.role}
            onPress={() => setAsking("role")}
          >
            Change the role
          </Button>
          <Button variant="danger" onPress={() => setAsking("deactivation")}>
            Deactivate
          </Button>
        </div>
      </div>
      {asking === "role" && (
        <ConfirmPasswordDialog
          title="Change the role"
          confirmLabel="Change the role"
          variant="primary"
          action={`${address}/role`}
          fields={{ role }}
          onClose={close}
        >
          {user.name} will be: {ROLE_NAMES[role as ManagedUser["role"]]}. This
          applies at once.
        </ConfirmPasswordDialog>
      )}
      {asking === "deactivation" && (
        <ConfirmPasswordDialog
          title={`Deactivate ${user.name}?`}
          confirmLabel="Deactivate"
          variant="danger"
          action={`${address}/deactivation`}
          onClose={close}
        >
          They are signed out at once and can no longer sign in. This cannot be
          undone.
        </ConfirmPasswordDialog>
      )}
    </Card>
  );
};
