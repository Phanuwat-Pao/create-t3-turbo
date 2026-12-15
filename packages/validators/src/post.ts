/** Input of the posts list (`post.all`). */
import { pagedQuery } from "./paging";

/** Columns the posts list sorts on. */
export const POST_SORTS = ["createdAt", "title"] as const;

export type PostSort = (typeof POST_SORTS)[number];

export const PostPageInput = pagedQuery(POST_SORTS, {
  desc: true,
  id: "createdAt",
});
