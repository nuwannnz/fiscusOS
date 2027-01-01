const HOST = "127.0.0.1";
const PORT = "5175";

export const BUILT_ADDRESS = `http://${HOST}:${PORT}`;
export const BUILT_COMMAND = `pnpm exec nx run @fiscus-os/web:build --output-style=static && pnpm --filter @fiscus-os/web preview --host ${HOST} --port ${PORT} --strictPort`;
