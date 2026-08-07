import "server-only";
import { access } from "node:fs/promises";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { getFrontmatter } from "next-mdx-remote-client/utils";
import { routing } from "@saas/i18n/routing";
import type { Locale } from "@saas/i18n/routing";

export const contentRoot = path.join(process.cwd(), "content");
export const defaultContentLocale: Locale = "en";

export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

export function resolveLocale(requested: string | undefined): Locale {
  const locale = (requested ?? routing.defaultLocale) as Locale;
  return routing.locales.includes(locale) ? locale : routing.defaultLocale;
}

export async function readMdxFile(filePath: string): Promise<string> {
  return readFile(filePath, "utf8");
}

export async function readMdxFrontmatter<TFrontmatter extends Record<string, unknown>>(
  filePath: string,
): Promise<TFrontmatter> {
  const source = await readMdxFile(filePath);
  const { frontmatter } = getFrontmatter<TFrontmatter>(source);
  return frontmatter;
}

export async function listMdxFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listMdxFiles(fullPath)));
    } else if (entry.isFile() && entry.name.endsWith(".mdx")) {
      files.push(fullPath);
    }
  }
  return files;
}

export function slugFromPath(filePath: string, baseDir: string): string {
  const relative = path.relative(baseDir, filePath);
  return relative
    .replace(/\.mdx$/, "")
    .split(path.sep)
    .join("/");
}
