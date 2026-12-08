/**
 * Rich text for news posts.
 *
 * Posts are stored as Tiptap/ProseMirror JSON — never as HTML — and every document passes through
 * `sanitizeRichDoc` on the server before it is saved and again before it is served. The sanitiser
 * rebuilds the tree from an allow-list: unknown nodes, marks and attributes are dropped, links are
 * restricted to safe protocols, and size/depth are capped. The public site renders the result with
 * plain React elements (no `dangerouslySetInnerHTML`), so stored content can never inject markup.
 *
 * Shared by Convex (authoritative) and the admin editor (preview, word count).
 */
import type { PostSection, RichDoc, RichMark, RichNode } from "../../lib/cms-types"

export const RICH_LIMITS = { json: 300_000, nodes: 6_000, depth: 12, text: 100_000, href: 2_000 } as const

// C0/C1 control characters except tab, plus bidi overrides used in spoofing.
const CONTROL = /[\u0000-\u0008\u000A-\u001F\u007F-\u009F‪-‮⁦-⁩]/g

const BLOCK = new Set(["paragraph", "heading", "bulletList", "orderedList", "blockquote", "horizontalRule"])
const INLINE = new Set(["text", "hardBreak"])
const CHILDREN: Record<string, Set<string>> = {
  doc: BLOCK,
  blockquote: BLOCK,
  listItem: BLOCK,
  bulletList: new Set(["listItem"]),
  orderedList: new Set(["listItem"]),
  paragraph: INLINE,
  heading: INLINE,
}
const SIMPLE_MARKS = new Set(["bold", "italic", "underline", "strike"])

export class RichTextError extends Error {}

/** Only http(s), mailto, tel and same-site paths/anchors. Returns undefined for anything else. */
export function safeHref(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined
  const href = raw.replace(CONTROL, "").trim()
  if (!href || href.length > RICH_LIMITS.href) return undefined
  if (href.startsWith("#")) return /^#[\w-]*$/.test(href) ? href : undefined
  if (href.startsWith("/")) return href.startsWith("//") || href.includes("\\") ? undefined : href
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(href)) return href
  if (/^tel:\+?[\d\s()-]{3,24}$/i.test(href)) return href
  try {
    const u = new URL(href)
    if ((u.protocol === "https:" || u.protocol === "http:") && u.hostname && !u.username && !u.password) return u.href
  } catch {}
  return undefined
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x)

function cleanMarks(raw: unknown): RichMark[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: RichMark[] = []
  const seen = new Set<string>()
  for (const m of raw.slice(0, 8)) {
    if (!isObj(m) || typeof m.type !== "string" || seen.has(m.type)) continue
    if (SIMPLE_MARKS.has(m.type)) {
      out.push({ type: m.type as "bold" })
      seen.add(m.type)
    } else if (m.type === "link") {
      const href = safeHref(isObj(m.attrs) ? m.attrs.href : undefined)
      if (href) {
        out.push({ type: "link", attrs: { href } })
        seen.add("link")
      }
    }
  }
  return out.length ? out : undefined
}

/**
 * Rebuilds a document from untrusted input, keeping only what the site knows how to render.
 * Throws `RichTextError` only when limits are exceeded; anything merely unknown is dropped.
 */
export function sanitizeRichDoc(input: unknown): RichDoc {
  let nodes = 0
  let chars = 0

  function walk(raw: unknown, parent: string, depth: number): RichNode | null {
    if (!isObj(raw) || typeof raw.type !== "string") return null
    if (!CHILDREN[parent]?.has(raw.type)) return null
    if (++nodes > RICH_LIMITS.nodes) throw new RichTextError("This post is too long. Please split it into several posts.")
    if (depth > RICH_LIMITS.depth) throw new RichTextError("Lists and quotes are nested too deeply.")
    const type = raw.type

    if (type === "text") {
      const text = typeof raw.text === "string" ? raw.text.replace(CONTROL, "") : ""
      if (!text) return null
      chars += text.length
      if (chars > RICH_LIMITS.text) throw new RichTextError(`Post body must be at most ${RICH_LIMITS.text.toLocaleString("en")} characters.`)
      const marks = cleanMarks(raw.marks)
      return marks ? { type, text, marks } : { type, text }
    }
    if (type === "hardBreak" || type === "horizontalRule") return { type }

    const content = (Array.isArray(raw.content) ? raw.content : [])
      .map((c) => walk(c, type, depth + 1))
      .filter((c): c is RichNode => c !== null)

    const attrs = isObj(raw.attrs) ? raw.attrs : {}
    switch (type) {
      case "heading": {
        const level = attrs.level === 3 ? 3 : 2
        return content.length ? { type, attrs: { level }, content } : null
      }
      case "orderedList": {
        const start = typeof attrs.start === "number" && Number.isInteger(attrs.start) && attrs.start > 1 && attrs.start < 10_000 ? attrs.start : 1
        return content.length ? (start === 1 ? { type, content } : { type, attrs: { start }, content }) : null
      }
      case "bulletList":
      case "blockquote":
        return content.length ? { type, content } : null
      case "listItem":
        return { type, content: content.length ? content : [{ type: "paragraph" }] }
      default: // paragraph
        return content.length ? { type, content } : { type }
    }
  }

  let parsed = input
  if (typeof input === "string") {
    if (input.length > RICH_LIMITS.json) throw new RichTextError("This post is too long. Please split it into several posts.")
    try {
      parsed = JSON.parse(input)
    } catch {
      throw new RichTextError("The post body could not be read. Please reload and try again.")
    }
  }
  const root = isObj(parsed) && parsed.type === "doc" && Array.isArray(parsed.content) ? parsed.content : []
  const content = root.map((c) => walk(c, "doc", 1)).filter((c): c is RichNode => c !== null)
  // Trim empty paragraphs at both ends.
  while (content.length && isEmptyBlock(content[0])) content.shift()
  while (content.length && isEmptyBlock(content[content.length - 1])) content.pop()
  return { type: "doc", content }
}

const isEmptyBlock = (n: RichNode) => n.type === "paragraph" && !n.content?.length

/** Plain text, blocks separated by blank lines. Used for word counts and empty checks. */
export function richPlainText(doc: RichDoc): string {
  const out: string[] = []
  const inline = (n: RichNode): string => (n.type === "text" ? (n.text ?? "") : n.type === "hardBreak" ? "\n" : (n.content ?? []).map(inline).join(""))
  const block = (n: RichNode) => {
    if (n.type === "paragraph" || n.type === "heading") out.push(inline(n))
    else n.content?.forEach(block)
  }
  doc.content.forEach(block)
  return out.filter((s) => s.trim()).join("\n\n")
}

export const wordCount = (doc: RichDoc) => {
  const t = richPlainText(doc).trim()
  return t ? t.split(/\s+/).length : 0
}

/** Converts the old "sections + paragraphs" body into a rich document. */
export function sectionsToRichDoc(body: PostSection[] | undefined): RichDoc {
  const content: RichNode[] = []
  for (const s of body ?? []) {
    if (s.heading) content.push({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: s.heading }] })
    for (const p of s.paragraphs) {
      const lines = p.split("\n")
      const inline: RichNode[] = []
      lines.forEach((line, i) => {
        if (i) inline.push({ type: "hardBreak" })
        if (line) inline.push({ type: "text", text: line })
      })
      content.push(inline.length ? { type: "paragraph", content: inline } : { type: "paragraph" })
    }
  }
  return { type: "doc", content }
}
