import { z } from "zod";

export const platformRole = z.enum(["platform-admin", "platform-staff"]);
