import { protectedProcedure, publicProcedure } from "@acme/api/procedures";
import { asc, count, desc, eq, type SQLWrapper } from "@acme/db";
import { CreatePostSchema, Post } from "@acme/db/schema";
import { pageOffset } from "@acme/validators/paging";
import { PostPageInput, type PostSort } from "@acme/validators/post";
import { z } from "zod/v4";

import { matchesSearch } from "../paging";

/** What each sortable column sorts by. */
const SORT_BY: Record<PostSort, SQLWrapper> = {
  createdAt: Post.createdAt,
  title: Post.title,
};

const SEARCHED = [Post.title, Post.content];

export default {
  /** One page of posts, newest first unless the caller sorts otherwise. */
  all: publicProcedure
    .route({
      method: "GET",
      path: "/all",
    })
    .input(PostPageInput)
    .handler(async ({ context, input }) => {
      const where = matchesSearch(SEARCHED, input.search);
      const [counted] = await context.db
        .select({ total: count() })
        .from(Post)
        .where(where);
      const sortBy = SORT_BY[input.sort.id];
      const rows = await context.db
        .select()
        .from(Post)
        .where(where)
        // The id breaks ties, so rows never move between pages.
        .orderBy(input.sort.desc ? desc(sortBy) : asc(sortBy), asc(Post.id))
        .limit(input.pageSize)
        .offset(pageOffset(input));
      return { rows, total: counted?.total ?? 0 };
    }),

  byId: publicProcedure
    .route({
      method: "GET",
      path: "/byId/{id}",
    })
    .input(z.object({ id: z.string() }))
    .handler(({ context, input }) =>
      context.db.query.Post.findFirst({
        where: { id: input.id },
      })
    ),

  create: protectedProcedure
    .route({
      method: "POST",
      path: "/create",
    })
    .input(CreatePostSchema)
    .handler(({ context, input }) => context.db.insert(Post).values(input)),

  delete: protectedProcedure
    .route({
      method: "DELETE",
      path: "/delete/{id}",
    })
    .input(z.object({ id: z.string() }))
    .handler(({ context, input }) =>
      context.db.delete(Post).where(eq(Post.id, input.id))
    ),
};
