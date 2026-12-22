/**
 * Typecheck in a memory budget. `pnpm typecheck` runs it for every package,
 * CI's typecheck job runs it the same way as the gate the image build waits
 * on, and the pre-push hook (also `pnpm check:changed`) runs it for what
 * changed:
 *
 *   node scripts/check-changed.ts                       every package
 *   node scripts/check-changed.ts --since=origin/HEAD   the packages changed
 *       since the merge base with that ref, uncommitted edits included, and
 *       every package that depends on them
 *
 * Other arguments go to `turbo run typecheck` as they are (`--filter=...`).
 * The checked-out tree is what gets checked, so a push of a ref other than
 * HEAD is checked by CI only.
 *
 * `TYPECHECK_MEMORY_GB=4` (the default) or `8` names the most the run may
 * hold. turbo cannot schedule by memory, so each budget is a concurrency the
 * largest tasks cannot add up past. Measured 2026-12-22 with tsc-rs 0.9.0
 * on a 16-core machine as the PSS of the whole process tree, every task cold
 * (`TURBO_FORCE=true` and every `.cache/tsbuildinfo.json` deleted, since
 * `--force` alone leaves tsc's incremental state warm):
 *
 * - Per task, with its pnpm wrapper: @acme/nextjs 496 MiB, @acme/expo 386,
 *   @acme/api 313 and its build 310, @acme/auth 207, @acme/ui 194, the other
 *   seven 20 to 169. turbo, this script and the root typecheck hold about
 *   230 MiB.
 * - 4 GB: six at a time, since the six largest add up to 1.86 GiB.
 * - 8 GB: twelve at a time, since all 13 add up to 2.44 GiB.
 * - Both measure about 1 GiB and 2 s cold, because typecheck waits for the
 *   dependencies' builds and never more than about four tasks overlap. The
 *   budgets hold even where that ordering would not.
 * - tsc-rs 0.8.0 took about twice the memory (2026-12-01): the web app 953
 *   MiB, the six largest 3.31 GiB, the whole run 1.6 GiB in 3 to 4 s.
 *
 * tsc-rs runs four checkers by default, and memory grows with each one. The
 * web app's typecheck is 419 MiB with four, 298 MiB `--singleThreaded`. When
 * the six largest pass about 3.9 GiB, the 4 GB budget no longer holds at six;
 * run the largest task on its own after the rest, single-threaded, instead of
 * lowering everything.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const CONCURRENCY: Record<string, number> = { "4": 6, "8": 12 };

const root = path.join(import.meta.dirname, "..");
const runsDir = path.join(root, ".turbo", "runs");

const budget = process.env.TYPECHECK_MEMORY_GB?.trim() || "4";
const concurrency = CONCURRENCY[budget];
if (concurrency === undefined) {
  process.stderr.write(
    `TYPECHECK_MEMORY_GB="${budget}" is not one of ${Object.keys(CONCURRENCY).join(", ")}. Set 4 or 8, or unset it for 4.\n`
  );
  process.exit(1);
}

const args = process.argv.slice(2);
const since = args
  .find((arg) => arg.startsWith("--since="))
  ?.slice("--since=".length);
const passThrough = args.filter((arg) => !arg.startsWith("--since="));

function mergeBase(ref: string): string | undefined {
  try {
    return execFileSync("git", ["merge-base", "HEAD", ref], {
      cwd: root,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return undefined;
  }
}

const filter: string[] = [];
if (since) {
  const base = mergeBase(since);
  if (base) {
    // turbo compares the base with the working tree, so uncommitted edits
    // count as changed.
    filter.push(`--filter=...[${base}]`);
  } else {
    process.stderr.write(
      `check-changed: no merge base with ${since} (fetch it, or run \`git remote set-head origin --auto\`), so every package is checked.\n`
    );
  }
}

function listRuns(): string[] {
  try {
    return readdirSync(runsDir).filter((name) => name.endsWith(".json"));
  } catch {
    return [];
  }
}

// turbo comes from node_modules/.bin, so the hook can run this as plain
// `node`: `pnpm exec` would keep two more pnpm processes alive in the budget.
const env = { ...process.env };
const pathKey =
  Object.keys(env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
env[pathKey] = [path.join(root, "node_modules", ".bin"), env[pathKey]].join(
  path.delimiter
);

// typecheck:root is the root package's own, for scripts/ and the root
// configs, which belong to no workspace package.
const turboArgs = [
  "run",
  "typecheck",
  "typecheck:root",
  ...filter,
  ...passThrough,
];
// The shell finds turbo's Windows shim.
const shell = process.platform === "win32";

// The tasks that run a script, as opposed to the ones turbo only hashes.
const plan = spawnSync("turbo", [...turboArgs, "--dry=json"], {
  cwd: root,
  encoding: "utf-8",
  env,
  maxBuffer: 64 * 1024 * 1024,
  shell,
});
if (plan.error || plan.status !== 0) {
  process.stderr.write(
    plan.error
      ? `could not run turbo: ${plan.error.message}. Run \`pnpm install\` so node_modules/.bin/turbo exists.\n`
      : plan.stderr
  );
  process.exit(plan.status || 1);
}
const planned = (
  JSON.parse(plan.stdout) as { tasks: { command: string }[] }
).tasks.filter((task) => task.command !== "<NONEXISTENT>").length;

const earlier = new Set(listRuns());
const result = spawnSync(
  "turbo",
  [
    ...turboArgs,
    `--concurrency=${concurrency}`,
    "--output-logs=errors-only",
    "--summarize",
  ],
  { cwd: root, env, shell, stdio: "inherit" }
);

// turbo 2.11 exits 0 when a SIGTERM stops it partway: it kills the running
// tasks and never starts the rest. Only its run summary tells that apart
// from a clean run, so read it, and remove it so .turbo/runs does not fill
// up.
interface Execution {
  cached: number;
  success: number;
}
let execution: Execution | undefined;
for (const name of listRuns().filter((run) => !earlier.has(run))) {
  try {
    const summary = JSON.parse(
      readFileSync(path.join(runsDir, name), "utf-8")
    ) as { execution?: Execution };
    ({ execution } = summary);
  } catch {
    execution = undefined;
  }
  rmSync(path.join(runsDir, name), { force: true });
}

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}
if (!execution) {
  process.stderr.write(
    "turbo exited 0 but left no run summary, so there is no telling whether every task ran. Failing.\n"
  );
  process.exit(1);
}
// A cache hit counts in `cached`, not in `success`.
const finished = execution.success + execution.cached;
if (finished < planned) {
  process.stderr.write(
    `turbo exited 0 but finished only ${finished} of ${planned} tasks, most likely stopped by a signal. Failing.\n`
  );
  process.exit(1);
}
if (since && planned === 0) {
  process.stdout.write(`check-changed: nothing to typecheck since ${since}.\n`);
}
