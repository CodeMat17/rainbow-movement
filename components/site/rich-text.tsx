import type { ReactNode } from "react"
import type { RichDoc, RichMark, RichNode } from "@/lib/cms-types"
import { safeHref } from "@/convex/lib/richtext"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/**
 * Renders a sanitised rich-text document with plain React elements. There is deliberately no
 * `dangerouslySetInnerHTML` here: React escapes all text, and only allow-listed node types are drawn.
 * Links are re-checked, and external ones open in a new tab without passing on the page.
 */
export function RichText({ doc, className }: { doc: RichDoc; className?: string }) {
  return <div className={cn(richTextClass, className)}>{doc.content.map(block)}</div>
}

/**
 * Typography for post bodies, shared by the public page and the admin editor so they match.
 * Kept as Tailwind classes (not global CSS) so the styles always ship with the component.
 */
export const richTextClass = cn(
  "leading-[1.85] wrap-anywhere",
  // Space between blocks: each paragraph, heading, list… is clearly separated.
  "[&>*+*]:mt-[1.25em]",
  "[&_p]:text-foreground/80",
  "[&_:is(h2,h3)]:font-display [&_:is(h2,h3)]:font-medium [&_:is(h2,h3)]:leading-[1.2] [&_:is(h2,h3)]:tracking-[-0.018em] [&_:is(h2,h3)]:text-foreground",
  "[&_h2]:text-[clamp(1.3rem,1.1rem+0.85vw,1.85rem)] [&>h2:not(:first-child)]:mt-[2.2em]",
  "[&_h3]:text-[clamp(1.12rem,1rem+0.45vw,1.4rem)] [&>h3:not(:first-child)]:mt-[1.8em]",
  "[&_strong]:font-semibold [&_strong]:text-foreground",
  "[&_a]:text-primary [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-3 [&_a:hover]:decoration-2",
  "[&_ul]:list-disc [&_ol]:list-decimal [&_:is(ul,ol)]:pl-[1.4em] [&_:is(ul,ol)]:text-foreground/80",
  "[&_li+li]:mt-[0.4em] [&_li>*+*]:mt-[0.4em] [&_li]:marker:text-muted-foreground",
  "[&_blockquote]:border-l-[3px] [&_blockquote]:border-gold [&_blockquote]:pl-[1.1em] [&_blockquote]:italic [&_blockquote>*+*]:mt-[0.8em]",
  "[&_hr]:my-[2.5em] [&_hr]:border-foreground/12",
  // Editor only: placeholder in the first empty paragraph.
  "[&_p.is-editor-empty:first-child]:before:pointer-events-none [&_p.is-editor-empty:first-child]:before:float-left [&_p.is-editor-empty:first-child]:before:h-0 [&_p.is-editor-empty:first-child]:before:text-muted-foreground [&_p.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]"
)

const isExternal = (href: string) => /^https?:\/\//i.test(href) && !href.startsWith(site.url)

function mark(m: RichMark, children: ReactNode, key: number): ReactNode {
  switch (m.type) {
    case "bold":
      return <strong key={key}>{children}</strong>
    case "italic":
      return <em key={key}>{children}</em>
    case "underline":
      return <u key={key}>{children}</u>
    case "strike":
      return <s key={key}>{children}</s>
    case "link": {
      const href = safeHref(m.attrs.href)
      if (!href) return children
      return isExternal(href) ? (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow ugc">
          {children}
        </a>
      ) : (
        <a key={key} href={href}>
          {children}
        </a>
      )
    }
    default:
      return children
  }
}

function inline(n: RichNode, i: number): ReactNode {
  if (n.type === "hardBreak") return <br key={i} />
  if (n.type !== "text" || !n.text) return null
  // Apply links outermost so a link wraps its bold/italic text.
  const marks = [...(n.marks ?? [])].sort((a, b) => (a.type === "link" ? 1 : 0) - (b.type === "link" ? 1 : 0))
  return <span key={i}>{marks.reduce<ReactNode>((acc, m, j) => mark(m, acc, j), n.text)}</span>
}

function block(n: RichNode, i: number): ReactNode {
  const kids = () => (n.content ?? []).map(block)
  switch (n.type) {
    case "paragraph":
      // A blank line in the editor is an empty paragraph: keep it a full line tall, as it looks while editing.
      return <p key={i}>{n.content?.length ? n.content.map(inline) : <br />}</p>
    case "heading":
      return n.attrs?.level === 3 ? <h3 key={i}>{(n.content ?? []).map(inline)}</h3> : <h2 key={i}>{(n.content ?? []).map(inline)}</h2>
    case "bulletList":
      return <ul key={i}>{kids()}</ul>
    case "orderedList":
      return (
        <ol key={i} start={n.attrs?.start}>
          {kids()}
        </ol>
      )
    case "listItem":
      return <li key={i}>{kids()}</li>
    case "blockquote":
      return <blockquote key={i}>{kids()}</blockquote>
    case "horizontalRule":
      return <hr key={i} />
    default:
      return null
  }
}
