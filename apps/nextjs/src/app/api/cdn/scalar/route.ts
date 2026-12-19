import { readFile } from "node:fs/promises";
import path from "node:path";

// Read once at build time from the installed package, so the docs page
// loads no script from a CDN.
export const dynamic = "force-static";

export async function GET() {
  const file = await readFile(
    path.join(
      process.cwd(),
      "node_modules/@scalar/api-reference/dist/browser/standalone.js"
    ),
    "utf-8"
  );
  return new Response(file, {
    headers: { "Content-Type": "text/javascript" },
  });
}
