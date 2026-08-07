import "server-only";
import path from "node:path";
import { evaluate } from "next-mdx-remote-client/rsc";
import { getFrontmatter } from "next-mdx-remote-client/utils";
import {
  contentRoot,
  defaultContentLocale,
  fileExists,
  listMdxFiles,
  readMdxFile,
  slugFromPath,
} from "./files";
import { mdxComponents, mdxOptions } from "./mdx";

export type DocFrontmatter = {
  title: string;
  description?: string;
  group: string;
  order?: number;
} & Record<string, unknown>;

export interface DocPage {
  slug: string;
  title: string;
  description?: string;
  group: string;
  order: number;
}

export interface DocGroup {
  group: string;
  pages: DocPage[];
}

export interface Doc extends DocPage {
  content: React.JSX.Element;
}

function docsDir(locale: string): string {
  return path.join(contentRoot, locale, "docs");
}

function sortPages(pages: DocPage[]): void {
  pages.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

async function readDocs(locale: string): Promise<DocPage[]> {
  const dir = docsDir(locale);
  const files = await listMdxFiles(dir);

  const pages = await Promise.all(
    files.map(async (filePath) => {
      const source = await readMdxFile(filePath);
      const { frontmatter } = getFrontmatter<DocFrontmatter>(source);
      return {
        slug: slugFromPath(filePath, dir),
        title: frontmatter.title,
        description: frontmatter.description,
        group: frontmatter.group,
        order: frontmatter.order ?? 0,
      };
    }),
  );

  return pages;
}

export async function getDocs(locale: string): Promise<DocPage[]> {
  return readDocs(locale);
}

export async function getDocsGroups(locale: string): Promise<DocGroup[]> {
  const pages = await readDocs(locale);
  const groups = new Map<string, DocPage[]>();

  for (const page of pages) {
    const list = groups.get(page.group) ?? [];
    list.push(page);
    groups.set(page.group, list);
  }

  const result: DocGroup[] = [];
  for (const [group, groupPages] of groups.entries()) {
    sortPages(groupPages);
    result.push({ group, pages: groupPages });
  }
  return result;
}

export async function getDoc(locale: string, slug: string): Promise<Doc | null> {
  let filePath = path.join(docsDir(locale), `${slug}.mdx`);
  if (!(await fileExists(filePath))) {
    filePath = path.join(docsDir(defaultContentLocale), `${slug}.mdx`);
  }
  if (!(await fileExists(filePath))) {
    return null;
  }
  const source = await readMdxFile(filePath);

  const { frontmatter, content } = await evaluate<DocFrontmatter>({
    source,
    components: mdxComponents,
    options: mdxOptions,
  });

  return {
    slug,
    title: frontmatter.title,
    description: frontmatter.description,
    group: frontmatter.group,
    order: frontmatter.order ?? 0,
    content,
  };
}
