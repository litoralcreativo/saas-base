import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { EvaluateOptions } from "next-mdx-remote-client/rsc";
import { MDXRemote } from "next-mdx-remote-client/rsc";
import remarkGfm from "remark-gfm";

const mdxComponents: MDXComponents = {
  a: ({ href, children }) => {
    if (href?.startsWith("http")) {
      return (
        <a href={href} target="_blank" rel="noreferrer">
          {children}
        </a>
      );
    }
    return <Link href={href ?? "/"}>{children}</Link>;
  },
};

export { mdxComponents };

export const mdxOptions: EvaluateOptions = {
  parseFrontmatter: true,
  mdxOptions: {
    remarkPlugins: [remarkGfm],
  },
};

export function MdxContent({ source }: { source: string }) {
  return <MDXRemote source={source} components={mdxComponents} options={mdxOptions} />;
}
