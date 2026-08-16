import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from "@shared/const";
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

export const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
  /**
   * Never leak internal failure detail to the browser in production. Handlers
   * routinely surface `error.message` from a DB driver, an RSS fetch or an LLM
   * SDK, which can carry connection strings, hostnames and upstream payloads.
   * The full error is still logged server-side by the Express adapter.
   */
  errorFormatter({ shape, error }) {
    const isServerFault =
      error.code === "INTERNAL_SERVER_ERROR" &&
      !error.cause?.name?.includes("ZodError");

    if (process.env.NODE_ENV === "production" && isServerFault) {
      return { ...shape, message: "Internal server error" };
    }

    return shape;
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user || ctx.user.role !== "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  })
);
