import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import {
  getBlogPostBySlugServerFn,
  getBlogPostsServerFn,
  getBlogRedirectServerFn,
} from "@/lib/server/blog";
import { BlogPostView } from "@/components/pages/BlogPostView";
import { absoluteImageUrl, metaDescription, seoTitle } from "@/lib/seo";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const post = await getBlogPostBySlugServerFn({ data: { slug: params.slug } });
    if (!post || post.status === "draft") {
      // Adresi değişmiş ya da başka yazıyla birleştirilmiş yazılar kalıcı yönlendirilir.
      const target = await getBlogRedirectServerFn({ data: { slug: params.slug } });
      if (target && target !== params.slug) {
        throw redirect({ to: "/blog/$slug", params: { slug: target }, statusCode: 301 });
      }
      throw notFound();
    }

    const allPosts = await getBlogPostsServerFn({ data: { includeDrafts: false } });
    const otherPosts = allPosts.filter((p) => p.slug !== post.slug).slice(0, 2);

    return { post, otherPosts };
  },
  component: BlogPostPage,
  head: ({ loaderData, params }) => {
    const post = loaderData?.post;
    const title = seoTitle(post?.metaTitle ?? post?.title ?? "Blog");
    const description = metaDescription(post?.metaDesc ?? "");
    const url = `https://parlakmobilyadekorasyon.com/blog/${params.slug}`;
    const image = absoluteImageUrl(post?.image);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: image },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
});

function BlogPostPage() {
  const { post, otherPosts } = Route.useLoaderData();
  return <BlogPostView post={post} otherPosts={otherPosts} />;
}
