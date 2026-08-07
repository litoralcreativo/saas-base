import "server-only";
import path from "node:path";
import { evaluate } from "next-mdx-remote-client/rsc";
import {
  contentRoot,
  defaultContentLocale,
  fileExists,
  listMdxFiles,
  readMdxFile,
  slugFromPath,
} from "./files";
import { mdxComponents, mdxOptions } from "./mdx";

export type NewsPostFrontmatter = {
  title: string;
  description?: string;
  date: string;
  excerpt?: string;
  category?: string;
} & Record<string, unknown>;

export interface NewsPost extends NewsPostFrontmatter {
  slug: string;
}

export interface NewsPostPage extends NewsPost {
  content: React.JSX.Element;
}

function newsDir(locale: string): string {
  return path.join(contentRoot, locale, "news");
}

export async function getNewsPosts(locale: string): Promise<NewsPost[]> {
  const dir = newsDir(locale);
  const files = await listMdxFiles(dir);

  const posts = await Promise.all(
    files.map(async (filePath) => {
      const source = await readMdxFile(filePath);
      const { frontmatter } = await evaluate<NewsPostFrontmatter>({
        source,
        options: { parseFrontmatter: true },
      });
      return {
        slug: slugFromPath(filePath, dir),
        title: frontmatter.title,
        description: frontmatter.description,
        date: frontmatter.date,
        excerpt: frontmatter.excerpt,
        category: frontmatter.category,
      };
    }),
  );

  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

export async function getNewsPost(locale: string, slug: string): Promise<NewsPostPage | null> {
  let filePath = path.join(newsDir(locale), `${slug}.mdx`);
  if (!(await fileExists(filePath))) {
    filePath = path.join(newsDir(defaultContentLocale), `${slug}.mdx`);
  }
  if (!(await fileExists(filePath))) {
    return null;
  }
  const source = await readMdxFile(filePath);

  const { frontmatter, content } = await evaluate<NewsPostFrontmatter>({
    source,
    components: mdxComponents,
    options: mdxOptions,
  });

  return {
    slug,
    title: frontmatter.title,
    description: frontmatter.description,
    date: frontmatter.date,
    excerpt: frontmatter.excerpt,
    category: frontmatter.category,
    content,
  };
}
