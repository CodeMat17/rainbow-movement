import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"
import { Photo } from "@/components/site/photo"
import { Reveal } from "@/components/motion/reveal"
import { FinalCta } from "@/components/sections/home-sections"
import { ShareButtons } from "@/components/sections/share-button"
import { posts } from "@/lib/content"
import { formatDate } from "@/lib/format"
import { absoluteUrl, jsonLd, ogImage, organizationId, pageMetadata } from "@/lib/seo"
import { site } from "@/lib/site"
import { Toaster } from "@/components/ui/sonner"

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const post = posts.find((p) => p.slug === slug)
  if (!post) return {}
  return pageMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/news/${post.slug}`,
    type: "article",
    publishedTime: post.date,
    section: post.category,
    keywords: [post.category, "Rainbow Movement news"],
  })
}

export default async function PostPage({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params
  const post = posts.find((p) => p.slug === slug)
  if (!post) notFound()

  const url = absoluteUrl(`/news/${post.slug}`)
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        "@id": `${url}#article`,
        headline: post.title,
        description: post.excerpt,
        datePublished: post.date,
        dateModified: post.date,
        articleSection: post.category,
        inLanguage: "en-NG",
        mainEntityOfPage: url,
        url,
        image: [absoluteUrl(ogImage.url)],
        author: { "@id": organizationId },
        publisher: { "@id": organizationId },
        isAccessibleForFree: true,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          { "@type": "ListItem", position: 2, name: "News & Events", item: absoluteUrl("/news") },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <Toaster position="top-center" richColors />
      <article className="container-x pt-36 pb-24 sm:pt-44 sm:pb-32">
        <Reveal className="mx-auto max-w-3xl space-y-8">
          <Link href="/news" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
            <ArrowLeftIcon className="size-4" /> All news
          </Link>
          <p className="type-kicker flex items-center gap-3 text-muted-foreground">
            <span className="text-accent-foreground">{post.category}</span>
            <span className="h-px w-6 bg-current opacity-40" />
            <time dateTime={post.date}>{formatDate(post.date)}</time>
          </p>
          <h1 className="text-[clamp(2.4rem,1.5rem+3.6vw,4.5rem)] leading-[1.04] tracking-[-0.035em]">{post.title}</h1>
          <p className="type-lede text-muted-foreground">{post.excerpt}</p>
          <ShareButtons title={post.title} path={`/news/${post.slug}`} />
        </Reveal>

        <Reveal delay={0.1} className="mx-auto mt-14 max-w-5xl sm:mt-20">
          <Photo id="field2" priority sizes="(min-width:1024px) 64rem, 100vw" className="aspect-[16/9] rounded-2xl" />
        </Reveal>

        <div className="mx-auto mt-16 max-w-3xl space-y-14 sm:mt-24">
          {post.body.map((section, i) => (
            <Reveal key={i} className="space-y-5">
              {section.heading && <h2 className="type-title">{section.heading}</h2>}
              {section.paragraphs.map((para, j) => (
                <p key={j} className="text-[1.125rem] leading-[1.85] text-foreground/80">
                  {para}
                </p>
              ))}
            </Reveal>
          ))}
          <div className="flex flex-col gap-5 border-t hairline pt-10 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-semibold">Share this with Ndi Enugu</p>
            <ShareButtons title={post.title} path={`/news/${post.slug}`} />
          </div>
        </div>
      </article>
      <FinalCta />
    </>
  )
}
