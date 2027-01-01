import type { Answer } from "../../../../api/test/helpers/answer-in-turn.js";
import type { ManagedUser } from "../../load-platform-users.js";

/** The user that the sample session belongs to. */
export const ADA: ManagedUser = {
  id: "id-of-Ada",
  name: "Ada",
  email: "ada@example.com",
  status: "active",
  role: "platform-admin",
};

export const GRACE: ManagedUser = {
  id: "id-of-Grace",
  name: "Grace",
  email: "grace@example.com",
  status: "invited",
  role: "platform-staff",
};

export const listOf = (...users: ManagedUser[]): Answer => ({
  status: 200,
  body: { users },
});
