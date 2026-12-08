// Runs the Next.js CLI (`node scripts/next.mjs dev|build|start|typegen ...`).
//
// Why this exists: on some Windows machines, Application Control (e.g. Smart App Control) blocks Next's
// native compiler binary (@next/swc-win32-*). Next's own WebAssembly fallback is broken on Windows
// (it resolves the package path wrongly and cannot spawn `npm` to download it), so when the native
// binary is blocked we point Next at the official WebAssembly build installed as a devDependency
// (@next/swc-wasm-nodejs, same version as `next`). Turbopack needs the native binary, so in that case
// dev/build use webpack. Everywhere else (Linux CI, macOS, unrestricted Windows) this is a pass-through.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const env = { ...process.env };

function nativeCompilerBlocked() {
  if (process.platform !== "win32") return false;
  try {
    require(`@next/swc-win32-${process.arch}-msvc`);
    return false;
  } catch (e) {
    // Only fall back when the binary exists but cannot be loaded; a missing package is a real install problem.
    return e?.code !== "MODULE_NOT_FOUND";
  }
}

if (nativeCompilerBlocked()) {
  env.NEXT_TEST_WASM_DIR = path.dirname(require.resolve("@next/swc-wasm-nodejs/package.json"));
  const command = args[0];
  if ((command === "dev" || command === "build") && !args.includes("--webpack")) {
    args.push("--webpack");
  }
  console.warn(
    "[scripts/next.mjs] Native Next.js compiler is blocked on this machine; using the WebAssembly compiler with webpack.",
  );
}

const nextBin = require.resolve("next/dist/bin/next");
const result = spawnSync(process.execPath, [nextBin, ...args], { stdio: "inherit", env });
process.exit(result.status ?? 1);
