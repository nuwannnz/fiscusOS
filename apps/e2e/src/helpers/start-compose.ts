import { MIGRATE_SERVICE } from "../constants/environment.js";
import { runCompose } from "./run-compose.js";

export function startCompose(compose = runCompose): () => void {
  const list = (...args: string[]): string[] =>
    compose(...args).match(/\S+/g) ?? [];
  const services = list("config", "--services");
  const running = list("ps", "--services", "--status", "running");
  // migrate exits once done, and the API starts only after it.
  const isRunning = (service: string) =>
    running.includes(service === MIGRATE_SERVICE ? "api" : service);
  const missing = services.filter((service) => !isRunning(service));

  if (missing.length === 0) {
    // Waits for services that are still starting, and changes nothing.
    compose("up", "--wait", "--no-recreate");
    return () => {};
  }

  // Never --volumes: the developer's data must survive.
  const startsAll = missing.length === services.length;
  const only = startsAll ? [] : ["--no-deps", ...missing];
  const stop = () => {
    compose("down", ...(startsAll ? [] : missing));
  };
  try {
    compose("up", "--build", "--wait", ...only);
  } catch (error) {
    stop();
    throw error;
  }
  return stop;
}
