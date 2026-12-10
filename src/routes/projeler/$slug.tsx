import { createFileRoute, notFound } from "@tanstack/react-router";
import { getProjelerServerFn } from "@/lib/server/projeler";
import { ProjectDetailView, type RelatedPost } from "@/components/pages/ProjectDetailView";
import { getBlogPostsServerFn } from "@/lib/server/blog";
import { relatedPostSlugs } from "@/data/seoLinks";
import { absoluteImageUrl, metaDescription, seoTitle } from "@/lib/seo";

export const Route = createFileRoute("/projeler/$slug")({
  loader: async ({ params }) => {
    const projects = await getProjelerServerFn();
    const project = projects.find((item) => item.slug === params.slug);
    if (!project) throw notFound();
    let relatedPosts: RelatedPost[] = [];
    try {
      const posts = await getBlogPostsServerFn({ data: { includeDrafts: false } });
      relatedPosts = relatedPostSlugs(params.slug, posts).map((p) => ({ slug: p.slug, title: p.title }));
    } catch (err) {
      console.warn("[projeler] İlgili blog yazıları alınamadı:", err);
    }
    const otherProjects = projects.filter((item) => item.slug !== project.slug).reverse().slice(0, 4)
      .map(({ slug, title, category, heroImage }) => ({ slug, title, category, heroImage }));
    return { project, relatedPosts, otherProjects };
  },
  component: ProjectDetailPage,
  head: ({ loaderData, params }) => {
    const project = loaderData?.project;
    const title = seoTitle(project?.metaTitle ?? project?.title ?? "Proje Detayı");
    const description = metaDescription(project?.metaDesc ?? "");
    const url = `https://parlakmobilyadekorasyon.com/projeler/${params.slug}`;
    const image = absoluteImageUrl(project?.heroImage);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: image },
        { property: "og:url", content: url },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
});

function ProjectDetailPage() {
  const { project, relatedPosts, otherProjects } = Route.useLoaderData();
  return <ProjectDetailView project={project} otherProjects={otherProjects} relatedPosts={relatedPosts} />;
}
