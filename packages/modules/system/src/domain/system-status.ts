export type Availability = "available" | "unavailable";

export interface SystemStatus {
  readonly database: Availability;
}
