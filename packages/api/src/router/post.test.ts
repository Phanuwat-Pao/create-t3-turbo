import { call } from "@orpc/server";

import type { Context } from "../orpc";
import { fakeSelect, toSql } from "./fake-select";
import postRouter from "./post";

function createContext(select: ReturnType<typeof vi.fn>): Context {
  return {
    authApi: {} as Context["authApi"],
    db: { select } as unknown as Context["db"],
    s3: {} as Context["s3"],
    session: null,
  };
}

describe("post router", () => {
  it("returns one newest-first page and the total, signed out", async () => {
    const rows = [
      {
        content: "Hello",
        createdAt: new Date("2026-12-01T00:00:00Z"),
        id: "post_11",
        title: "Eleventh",
        updatedAt: null,
      },
    ];
    const { queries, select } = fakeSelect([[{ total: 11 }], rows]);

    const result = await call(
      postRouter.all,
      { page: 2, pageSize: 10 },
      { context: createContext(select) }
    );

    expect(result).toEqual({ rows, total: 11 });
    const [counted, page] = queries;
    expect(counted?.where).toBeUndefined();
    expect(page).toMatchObject({ limit: 10, offset: 10 });
    expect(page?.orderBy?.map((part) => toSql(part).sql)).toEqual([
      '"post"."created_at" desc',
      '"post"."id" asc',
    ]);
  });

  it("searches titles and contents and sorts on the server", async () => {
    const { queries, select } = fakeSelect([[{ total: 0 }], []]);

    await call(
      postRouter.all,
      { search: "hello", sort: { desc: false, id: "title" } },
      { context: createContext(select) }
    );

    const [counted, page] = queries;
    expect(toSql(counted?.where).params).toEqual(["%hello%", "%hello%"]);
    expect(page?.where).toBe(counted?.where);
    expect(toSql(page?.orderBy?.[0]).sql).toBe('"post"."title" asc');
    expect(page).toMatchObject({ limit: 25, offset: 0 });
  });

  it("refuses a page size above the maximum", async () => {
    const { select } = fakeSelect([]);

    await expect(
      call(
        postRouter.all,
        { pageSize: 101 },
        { context: createContext(select) }
      )
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(select).not.toHaveBeenCalled();
  });
});
