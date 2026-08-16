import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  addBookmark,
  listBookmarkArticleIds,
  removeBookmark,
} from "../bookmarks";
import { router, userWriteProcedure } from "../procedures";

const bookmarkInput = z.object({ articleId: z.number().int().positive() });

/** Personal read-later list. Every route requires an authenticated session. */
export const bookmarksRouter = router({
  ids: userWriteProcedure.query(({ ctx }) =>
    listBookmarkArticleIds(ctx.user.id)
  ),

  add: userWriteProcedure
    .input(bookmarkInput)
    .mutation(async ({ ctx, input }) => {
      const saved = await addBookmark(ctx.user.id, input.articleId);
      if (!saved) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Article is no longer available",
        });
      }
      return { saved: true } as const;
    }),

  remove: userWriteProcedure
    .input(bookmarkInput)
    .mutation(async ({ ctx, input }) => {
      await removeBookmark(ctx.user.id, input.articleId);
      return { removed: true } as const;
    }),
});
