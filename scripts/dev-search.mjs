// Serve the last production index during local authoring.
import { createReadStream, existsSync } from "node:fs";
import { resolve } from "node:path";
export default function devSearch() {
  return {
    name: "backendatlas-local-search",
    configureServer(server) {
      server.middlewares.use("/pagefind", (req, res, next) => {
        const match = /^\/([\w.-]+(?:\/[\w.-]+)*)$/.exec(
          (req.url || "").split("?")[0],
        );
        if (!match || match[1].split("/").includes("..")) return next();
        const path = resolve("dist/client/pagefind", match[1]);
        if (!existsSync(path)) return next();
        res.setHeader(
          "Content-Type",
          path.endsWith(".js")
            ? "text/javascript"
            : path.endsWith(".json")
              ? "application/json"
              : "application/octet-stream",
        );
        createReadStream(path).on("error", next).pipe(res);
      });
    },
  };
}
