/** A stand-in for drizzle's select builder, for the router tests. */
import { PgDialect } from "@acme/db";
import { vi } from "vitest";

export interface RecordedQuery {
  limit?: number;
  offset?: number;
  orderBy?: unknown[];
  where?: unknown;
}

/**
 * Every query resolves to the next result in `results`, and each query's
 * clauses land in `queries`, in order.
 */
export function fakeSelect(results: unknown[][]) {
  const queries: RecordedQuery[] = [];
  const select = vi.fn(() => {
    const recorded: RecordedQuery = {};
    queries.push(recorded);
    const result = results[queries.length - 1] ?? [];
    const chain = {
      from: () => chain,
      leftJoin: () => chain,
      limit: (value: number) => {
        recorded.limit = value;
        return chain;
      },
      offset: (value: number) => {
        recorded.offset = value;
        return chain;
      },
      orderBy: (...args: unknown[]) => {
        recorded.orderBy = args;
        return chain;
      },
      // oxlint-disable-next-line unicorn/no-thenable -- drizzle builders are awaited
      then: (resolve: (value: unknown) => unknown) => resolve(result),
      where: (value: unknown) => {
        recorded.where = value;
        return chain;
      },
    };
    return chain;
  });
  return { queries, select };
}

const dialect = new PgDialect();

/** The SQL text and parameters of a recorded clause. */
export const toSql = (value: unknown) =>
  dialect.sqlToQuery(value as Parameters<typeof dialect.sqlToQuery>[0]);
