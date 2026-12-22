import type { Instrumentation } from "next";
import { log } from "@/lib/log";

/** Every uncaught server error (render, Server Action, Route Handler) as one structured line. */
export const onRequestError: Instrumentation.onRequestError = (err, request, context) => {
  log("error", "server_error", {
    path: request.path.split("?")[0],
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
    error: err instanceof Error ? err.message : "unknown",
  });
};
