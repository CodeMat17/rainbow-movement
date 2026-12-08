import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"
import { Photo } from "@/components/site/photo"
import { RichText } from "@/components/site/rich-text"
import { Reveal } from "@/components/motion/reveal"
import { FinalCta } from "@/components/sections/home-sections"
import { ShareButtons } from "@/components/sections/share-button"
import { getPost, getSiteContent } from "@/lib/cms"
import { cldUrl } from "@/lib/cloudinary"
import { formatDate } from "@/lib/format"
import { absoluteUrl, jsonLd, ogImage, organizationId, pageMetadata } from "@/lib/seo"
import { site } from "@/lib/site"
import { Toaster } from "@/components/ui/sonner"

export async function generateStaticParams() {
  const { posts } = await getSiteContent()
  // New posts render on demand and are then cached.
  return posts.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return {}
  const meta = pageMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/news/${post.slug}`,
    type: "article",
    publishedTime: post.date,
    section: post.category,
    keywords: [post.category, "Rainbow Movement news"],
  })
  if (post.cover && cldUrl(post.cover)) {
    const image = {
      url: cldUrl(post.cover, { width: 1200, height: 630, crop: "fill", format: "jpg" }),
      width: 1200,
      height: 630,
      type: "image/jpeg",
      alt: post.cover.alt,
    }
    meta.openGraph = { ...meta.openGraph, images: [image] }
    meta.twitter = { ...meta.twitter, images: [image.url] }
  }
  return meta
}

export default async function PostPage({ params }: PageProps<"/news/[slug]">) {
  const { slug } = await params
  const post = await getPost(slug)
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
        image: [post.cover && cldUrl(post.cover) ? cldUrl(post.cover, { width: 1200, height: 630, crop: "fill", format: "jpg" }) : absoluteUrl(ogImage.url)],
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
          <Photo id="field2" image={post.cover} priority sizes="(min-width:1024px) 64rem, 100vw" className="aspect-[16/9] rounded-2xl" />
        </Reveal>

        <div className="mx-auto mt-16 max-w-3xl space-y-14 sm:mt-24">
          {post.content && (
            <Reveal>
              <RichText doc={post.content} className="text-[1.125rem]" />
            </Reveal>
          )}
          {!post.content && post.body?.map((section, i) => (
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
