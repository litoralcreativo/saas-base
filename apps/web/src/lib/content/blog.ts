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

export type BlogPostFrontmatter = {
  title: string;
  description?: string;
  date: string;
  excerpt?: string;
} & Record<string, unknown>;

export interface BlogPost extends BlogPostFrontmatter {
  slug: string;
}

export interface BlogPostPage extends BlogPost {
  content: React.JSX.Element;
}

function blogDir(locale: string): string {
  return path.join(contentRoot, locale, "blog");
}

export async function getBlogPosts(locale: string): Promise<BlogPost[]> {
  const dir = blogDir(locale);
  const files = await listMdxFiles(dir);

  const posts = await Promise.all(
    files.map(async (filePath) => {
      const source = await readMdxFile(filePath);
      const { frontmatter } = await evaluate<BlogPostFrontmatter>({
        source,
        options: { parseFrontmatter: true },
      });
      return {
        slug: slugFromPath(filePath, dir),
        title: frontmatter.title,
        description: frontmatter.description,
        date: frontmatter.date,
        excerpt: frontmatter.excerpt,
      };
    }),
  );

  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

export async function getBlogPost(locale: string, slug: string): Promise<BlogPostPage | null> {
  let filePath = path.join(blogDir(locale), `${slug}.mdx`);
  if (!(await fileExists(filePath))) {
    filePath = path.join(blogDir(defaultContentLocale), `${slug}.mdx`);
  }
  if (!(await fileExists(filePath))) {
    return null;
  }
  const source = await readMdxFile(filePath);

  const { frontmatter, content } = await evaluate<BlogPostFrontmatter>({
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
    content,
  };
}
