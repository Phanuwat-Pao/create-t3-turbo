import { appRouter, createContext } from "@acme/api";
import { SmartCoercionPlugin } from "@orpc/json-schema";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { onError } from "@orpc/server";
import { CORSPlugin } from "@orpc/server/plugins";
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4";

import { auth } from "~/auth/server";
import origins from "~/config/origin";
import { s3 } from "~/server/s3";

function logError(error: unknown) {
  console.error(error);
}

const handler = new OpenAPIHandler(appRouter, {
  interceptors: [onError(logError)],
  plugins: [
    // No CompressionPlugin: Next 16.4.6 drops a route handler's
    // Content-Encoding (GHSA-pc58-hwjq-p385) and gzips the body itself,
    // so the plugin's gzip went out twice under one header.
    new CORSPlugin({
      credentials: true,
      exposeHeaders: ["Content-Disposition"],
      origin: origins,
    }),
    // A query string carries only text: `?page=2&sort[desc]=false` needs
    // turning into the number and boolean the input schemas expect.
    new SmartCoercionPlugin({
      schemaConverters: [new ZodToJsonSchemaConverter()],
    }),
  ],
});

async function handleRequest(request: Request) {
  const context = await createContext({
    auth: auth as Parameters<typeof createContext>[0]["auth"],
    headers: request.headers,
    s3,
  });
  // Provide initial context if needed
  const { response } = await handler.handle(request, {
    context,
    prefix: `/api/rest`,
  });

  return response ?? new Response("Not found", { status: 404 });
}

export const HEAD = handleRequest;
export const GET = handleRequest;
export const POST = handleRequest;
export const PUT = handleRequest;
export const PATCH = handleRequest;
export const DELETE = handleRequest;
