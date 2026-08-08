#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { fileURLToPath } from "node:url";

const TEMPLATE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

const SKIP_DIRS = new Set([
  ".git",
  ".next",
  ".turbo",
  ".turbo-cache",
  ".vercel",
  ".cache",
  "node_modules",
  "dist",
  "out",
  "coverage",
  "build",
  "generated",
]);
const SKIP_FILES = new Set(["pnpm-lock.yaml", ".DS_Store", "Thumbs.db"]);

const args = process.argv.slice(2);

function flag(name) {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const value = args[i + 1];
  if (value === undefined || value.startsWith("--")) return undefined;
  return value;
}

function has(name) {
  return args.includes(name);
}

function titleCase(value) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function dbName(slug) {
  return slug.replace(/-/g, "_");
}

function isValidSlug(value) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function isValidScope(value) {
  return /^@[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/.test(value);
}

function readFlags() {
  const flags = {
    slug: flag("--name"),
    scope: flag("--scope"),
    display: flag("--display"),
    target: flag("--target"),
    yes: has("--yes"),
    force: has("--force"),
    install: !has("--no-install"),
    git: !has("--no-git"),
  };

  if (flags.slug && !isValidSlug(flags.slug)) {
    console.error(`error: invalid --name "${flags.slug}" (use kebab-case, e.g. my-saas)`);
    process.exit(1);
  }
  if (flags.scope && !isValidScope(flags.scope)) {
    console.error(`error: invalid --scope "${flags.scope}" (use npm scope syntax, e.g. @my-saas)`);
    process.exit(1);
  }

  return flags;
}

function shouldCopy(src) {
  const name = src.split(/[\\/]/).pop();
  if (SKIP_DIRS.has(name)) return false;
  if (SKIP_FILES.has(name)) return false;
  if (name === ".env") return false;
  if (name.startsWith(".env.") && !name.endsWith(".example")) return false;
  return true;
}

function collectFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (!shouldCopy(full)) continue;
    if (entry.isDirectory()) files.push(...collectFiles(full));
    else files.push(full);
  }
  return files;
}

function isText(buffer) {
  return !buffer.includes(0);
}

function renameTarget(target, options) {
  const replacements = [
    ["@saas/", `${options.scope}/`],
    ["saas-base", options.slug],
    ["saas_base", options.dbName],
    ["SaaS Base", options.display],
  ];

  for (const file of collectFiles(target)) {
    const buffer = readFileSync(file);
    if (!isText(buffer)) continue;
    const content = buffer.toString("utf8");
    let updated = content;
    for (const [from, to] of replacements) {
      if (updated.includes(from)) updated = updated.split(from).join(to);
    }
    if (updated !== content) writeFileSync(file, updated);
  }
}

function stripScaffoldOnly(target) {
  const start = "<!-- scaffold:strip -->";
  const re = /<!--\s*scaffold:strip\s*-->[\s\S]*?<!--\s*scaffold:strip-end\s*-->/g;
  for (const file of collectFiles(target)) {
    const buffer = readFileSync(file);
    if (!isText(buffer)) continue;
    const content = buffer.toString("utf8");
    if (!content.includes(start)) continue;
    const stripped = content.replace(re, "").replace(/\n{3,}/g, "\n\n");
    if (stripped !== content) writeFileSync(file, stripped);
  }
}

function run(cmd, cmdArgs, cwd, options = {}) {
  const result = spawnSync(cmd, cmdArgs, {
    cwd,
    stdio: "inherit",
    ...options,
  });
  if (result.status !== 0) {
    console.error(`error: "${cmd}" failed with exit code ${result.status}`);
    process.exit(1);
  }
}

function runGit(cmdArgs, cwd) {
  const result = spawnSync("git", cmdArgs, { cwd, stdio: "inherit", shell: false });
  if (result.status !== 0) {
    console.error(`error: "git" failed with exit code ${result.status}`);
    process.exit(1);
  }
}

async function main() {
  if (has("--help") || has("-h")) {
    console.log(
      [
        "SaaS Base — scaffolding CLI",
        "",
        "Usage:",
        "  pnpm scaffold [options]",
        "",
        "Options:",
        "  --name <slug>       New project name (kebab-case). Default: my-saas",
        "  --scope <scope>     Package scope. Default: @<name>",
        "  --display <name>    Human-readable product name. Default: title-cased name",
        "  --target <dir>      Target directory. Default: ../<name>",
        "  --yes               Non-interactive, use defaults for anything not provided",
        "  --force             Overwrite an existing target directory",
        "  --no-install        Skip `pnpm install` in the new project",
        "  --no-git            Skip `git init` in the new project",
        "",
      ].join("\n"),
    );
    process.exit(0);
  }

  const flags = readFlags();

  const interactive = !flags.yes && Boolean(process.stdin.isTTY);

  if (interactive) {
    const rl = createInterface({ input, output });
    const ask = async (question, validate, fallback) => {
      for (;;) {
        const answer = (await rl.question(question)).trim() || fallback;
        if (answer && (!validate || validate(answer))) return answer;
        console.log(`  Invalid value.${fallback ? ` Try something like: ${fallback}` : ""}`);
      }
    };

    flags.slug ??= await ask("Project name (kebab-case) [my-saas]: ", isValidSlug, "my-saas");
    flags.scope ??= await ask(`Package scope [@${flags.slug}]: `, isValidScope, `@${flags.slug}`);
    flags.display ??= await ask(
      `Display name [${titleCase(flags.slug)}]: `,
      (value) => value.length > 0,
      titleCase(flags.slug),
    );
    flags.target ??= await ask(
      `Target directory [${join(dirname(TEMPLATE_ROOT), flags.slug)}]: `,
      null,
      join(dirname(TEMPLATE_ROOT), flags.slug),
    );
  }

  const slug = flags.slug ?? "my-saas";
  const scope = flags.scope ?? `@${slug}`;
  const display = flags.display ?? titleCase(slug);
  const target = flags.target ?? join(dirname(TEMPLATE_ROOT), slug);

  const resolvedTarget = resolve(target);
  if (resolvedTarget === TEMPLATE_ROOT) {
    console.error("error: target directory must not be the template itself.");
    process.exit(1);
  }
  if (
    resolvedTarget.startsWith(TEMPLATE_ROOT + "\\") ||
    resolvedTarget.startsWith(TEMPLATE_ROOT + "/")
  ) {
    console.error("error: target directory must not be inside the template.");
    process.exit(1);
  }

  if (existsSync(resolvedTarget) && !flags.force) {
    console.error(`error: target "${resolvedTarget}" already exists. Use --force to overwrite.`);
    process.exit(1);
  }

  console.log("");
  console.log(`  Product name   ${display}`);
  console.log(`  Package scope  ${scope}`);
  console.log(`  Project name   ${slug}`);
  console.log(`  Database name  ${dbName(slug)}`);
  console.log(`  Target         ${resolvedTarget}`);
  console.log("");

  if (existsSync(resolvedTarget)) {
    rmSync(resolvedTarget, { recursive: true, force: true });
  }

  for (const file of collectFiles(TEMPLATE_ROOT)) {
    const relative = file.slice(TEMPLATE_ROOT.length).replace(/^[\\/]/, "");
    const dest = join(resolvedTarget, relative);
    cpSync(file, dest, { recursive: false });
  }

  stripScaffoldOnly(resolvedTarget);

  renameTarget(resolvedTarget, { slug, scope, display, dbName: dbName(slug) });

  console.log("Copied and renamed template.");

  if (flags.install) {
    console.log("Installing dependencies...");
    run("pnpm", ["install"], resolvedTarget);
    console.log("Generating Prisma client...");
    run("pnpm", ["--filter", `${scope}/db`, "run", "db:generate"], resolvedTarget);
  }

  if (flags.git) {
    runGit(["init", "-b", "main"], resolvedTarget);
    runGit(["add", "-A"], resolvedTarget);
    runGit(["commit", "-m", `feat: scaffold ${slug} from saas-base`], resolvedTarget);
  }

  console.log("");
  console.log(`Scaffolded ${slug} at ${resolvedTarget}`);
  console.log("");
  console.log("Next steps:");
  console.log(`  cd ${resolvedTarget}`);
  if (!flags.install) console.log("  pnpm install");
  console.log("  cp apps/web/.env.example apps/web/.env   # then fill in values");
  console.log(`  createdb ${dbName(slug)}    # create a fresh Postgres database`);
  console.log("  pnpm dev");
  console.log("");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
