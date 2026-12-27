import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { resolvePlan } from "./plan";
import {
  alertsRouter,
  billingRouter,
  newsRouter,
  jarvisRouter,
  dailyUpdateRouter,
  metricsRouter,
  bookmarksRouter,
} from "./routers/index";

export const appRouter = router({
  system: systemRouter,

  alerts: alertsRouter,
  news: newsRouter,
  jarvis: jarvisRouter,
  dailyUpdate: dailyUpdateRouter,
  metrics: metricsRouter,
  billing: billingRouter,
  bookmarks: bookmarksRouter,

  auth: router({
    /**
     * Current session, or null when signed out. The client uses the `role`
     * field to decide whether to render owner-only controls; the server
     * enforces the same rule independently via `adminProcedure`.
     */
    me: publicProcedure.query(async ({ ctx }) =>
      ctx.user
        ? {
            id: ctx.user.id,
            name: ctx.user.name,
            email: ctx.user.email,
            role: ctx.user.role,
            plan: await resolvePlan(ctx.user),
          }
        : null
    ),

    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
});

export type AppRouter = typeof appRouter;
