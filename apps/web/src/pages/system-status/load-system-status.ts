import { statusRoute } from "@fiscus-os/contracts";
import { ApiFailure } from "../../api/api-failure.js";
import { callApi } from "../../api/call-api.js";
import {
  NO_ANSWER_CODES,
  type AVAILABILITY,
} from "./constants/system-status.js";

export interface SystemStatus {
  readonly api: keyof typeof AVAILABILITY;
  readonly database: keyof typeof AVAILABILITY;
}

export const loadSystemStatus = async (): Promise<SystemStatus> => {
  try {
    const { database } = await callApi(statusRoute);
    return { api: "available", database };
  } catch (error) {
    if (error instanceof ApiFailure && NO_ANSWER_CODES.includes(error.code)) {
      return { api: "unavailable", database: "unknown" };
    }
    throw error;
  }
};
