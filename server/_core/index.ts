import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import compression from "compression";
import helmet from "helmet";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerBillingWebhook } from "../billing/webhook";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { startAutoRefresh } from "../dailyUpdate";
import { registerScheduledRefresh } from "../scheduledRefresh";

const isProduction = process.env.NODE_ENV === "production";

/**
 * Request body ceiling.
 *
 * The largest legitimate body is a base64 voice clip, capped at 4 MB of audio
 * by `routers/jarvis.ts` — roughly 5.4 MB once encoded. 8 MB leaves headroom
 * for the JSON envelope. The previous 50 MB limit let any anonymous caller make
 * the process allocate 50 MB per request.
 */
const MAX_BODY_SIZE = "8mb";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);

  // The app runs behind the platform's reverse proxy. Without this, `req.ip`
  // reports the proxy address — which would make per-IP rate limiting collapse
  // every visitor into one bucket — and `req.protocol` never reads as https.
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          // Vite injects inline styles, and the HUD relies heavily on inline
          // style attributes for computed glows and animation timings.
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://fonts.googleapis.com",
          ],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
          // No page-loaded image comes from a third party any more: the only
          // one was an invisible body background, now removed. The OG image is
          // still CDN-hosted, but social crawlers fetch that server-side, so
          // it is not governed by this policy.
          imgSrc: ["'self'", "data:", "blob:"],
          // The ambient audio track is still served from the Manus CDN.
          mediaSrc: ["'self'", "blob:", "https://files.manuscdn.com"],
          connectSrc: ["'self'", ...(isProduction ? [] : ["ws:", "wss:"])],
          scriptSrc: isProduction
            ? ["'self'"]
            : // Vite's dev client needs eval for HMR.
              ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
          frameAncestors: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
      // The OG image and audio track are served from the Manus CDN.
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    })
  );

  // Shrinks the JS bundle and the news JSON payloads over the wire.
  app.use(compression());

  // Before the JSON parser: signatures are checked against the raw body.
  registerBillingWebhook(app);

  app.use(express.json({ limit: MAX_BODY_SIZE }));
  app.use(express.urlencoded({ limit: MAX_BODY_SIZE, extended: true }));

  registerOAuthRoutes(app);
  registerScheduledRefresh(app);

  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
      onError({ error, path }) {
        // Always log the real error server-side; the client only sees the
        // redacted message produced by the errorFormatter in _core/trpc.ts.
        if (error.code === "INTERNAL_SERVER_ERROR") {
          console.error(
            `[tRPC] ${path ?? "<no path>"} failed:`,
            error.cause ?? error
          );
        }
      },
    })
  );

  if (!isProduction) {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
    startAutoRefresh(60);
  });
}

startServer().catch(error => {
  console.error("[Server] Failed to start:", error);
  process.exit(1);
});
