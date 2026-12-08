"use client"

import { useState } from "react"
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { CharacterCount, Placeholder } from "@tiptap/extensions"
import {
  BoldIcon,
  Heading2Icon,
  Heading3Icon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  MinusIcon,
  QuoteIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  StrikethroughIcon,
  UnderlineIcon,
  Undo2Icon,
  UnlinkIcon,
  type LucideIcon,
} from "lucide-react"
import { RICH_LIMITS, RichTextError, safeHref, sanitizeRichDoc } from "@/convex/lib/richtext"
import type { RichDoc } from "@/lib/cms-types"
import { richTextClass } from "@/components/site/rich-text"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

/** Adds https:// to bare domains ("example.com") so they validate as web links. */
function normaliseHref(raw: string) {
  const s = raw.trim()
  if (!s || /^(https?:|mailto:|tel:|\/|#)/i.test(s)) return s
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return `mailto:${s}`
  return `https://${s}`
}

/**
 * Rich-text editor for news posts. Only the formatting the public site can render is enabled
 * (headings, bold/italic/underline/strike, lists, quotes, rules, links) — anything else pasted in
 * (scripts, images, styles, iframes) is discarded by the editor's schema. The server sanitises again.
 */
export function RichTextEditor({
  value,
  onChange,
  label = "Post body",
}: {
  value: RichDoc
  onChange: (doc: RichDoc) => void
  label?: string
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: {
          openOnClick: false,
          autolink: true,
          linkOnPaste: true,
          defaultProtocol: "https",
          protocols: ["mailto", "tel"],
          isAllowedUri: (url) => Boolean(safeHref(normaliseHref(url))),
          HTMLAttributes: { rel: "noopener noreferrer nofollow", target: null },
        },
      }),
      Placeholder.configure({ placeholder: "Write the story…" }),
      CharacterCount.configure({ limit: RICH_LIMITS.text }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: cn(richTextClass, "min-h-80 px-4 py-4 text-[1.02rem] outline-none sm:px-6"),
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
      },
    },
    onUpdate: ({ editor }) => {
      const raw = editor.getJSON()
      try {
        onChange(sanitizeRichDoc(raw))
      } catch (e) {
        // Over a limit: keep the raw doc so nothing is lost; the server will explain on save.
        if (e instanceof RichTextError) onChange(raw as RichDoc)
        else throw e
      }
    },
  })

  return (
    <div className="overflow-hidden rounded-xl border bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
      {editor ? <Toolbar editor={editor} /> : <div className="h-11 border-b bg-muted/40" />}
      {editor ? <EditorContent editor={editor} /> : <div className="min-h-80" />}
    </div>
  )
}

function Toolbar({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      href: (e.getAttributes("link").href as string | undefined) ?? "",
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  })
  const chain = () => editor.chain().focus()

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b bg-muted/60 px-1.5 py-1.5 backdrop-blur"
    >
      <Tool icon={Undo2Icon} label="Undo" disabled={!s.canUndo} onClick={() => chain().undo().run()} />
      <Tool icon={Redo2Icon} label="Redo" disabled={!s.canRedo} onClick={() => chain().redo().run()} />
      <Sep />
      <Tool icon={Heading2Icon} label="Heading" active={s.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()} />
      <Tool icon={Heading3Icon} label="Subheading" active={s.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()} />
      <Sep />
      <Tool icon={BoldIcon} label="Bold (Ctrl+B)" active={s.bold} onClick={() => chain().toggleBold().run()} />
      <Tool icon={ItalicIcon} label="Italic (Ctrl+I)" active={s.italic} onClick={() => chain().toggleItalic().run()} />
      <Tool icon={UnderlineIcon} label="Underline (Ctrl+U)" active={s.underline} onClick={() => chain().toggleUnderline().run()} />
      <Tool icon={StrikethroughIcon} label="Strikethrough" active={s.strike} onClick={() => chain().toggleStrike().run()} />
      <Sep />
      <Tool icon={ListIcon} label="Bulleted list" active={s.bullet} onClick={() => chain().toggleBulletList().run()} />
      <Tool icon={ListOrderedIcon} label="Numbered list" active={s.ordered} onClick={() => chain().toggleOrderedList().run()} />
      <Tool icon={QuoteIcon} label="Quote" active={s.quote} onClick={() => chain().toggleBlockquote().run()} />
      <Tool icon={MinusIcon} label="Divider" onClick={() => chain().setHorizontalRule().run()} />
      <Sep />
      <LinkTool editor={editor} active={s.link} href={s.href} />
      {s.link && <Tool icon={UnlinkIcon} label="Remove link" onClick={() => chain().extendMarkRange("link").unsetLink().run()} />}
      <Tool icon={RemoveFormattingIcon} label="Clear formatting" onClick={() => chain().unsetAllMarks().clearNodes().run()} />
    </div>
  )
}

function Tool({ icon: Icon, label, active, disabled, onClick }: { icon: LucideIcon; label: string; active?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} // keep the editor selection
      onClick={onClick}
      className={cn(active && "bg-background text-primary shadow-xs hover:bg-background")}
    >
      <Icon />
    </Button>
  )
}

const Sep = () => <span aria-hidden className="mx-1 h-5 w-px bg-border" />

function LinkTool({ editor, active, href }: { editor: Editor; active: boolean; href: string }) {
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState("")
  const [error, setError] = useState<string | null>(null)

  function apply() {
    const clean = safeHref(normaliseHref(url))
    if (!url.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run()
      setOpen(false)
      return
    }
    if (!clean) {
      setError("Use a web address (https://…), an email, a phone number (tel:…) or a site path (/join).")
      return
    }
    const chain = editor.chain().focus().extendMarkRange("link")
    if (editor.state.selection.empty && !active) {
      chain.insertContent({ type: "text", text: url.trim(), marks: [{ type: "link", attrs: { href: clean } }] }).run()
    } else {
      chain.setLink({ href: clean }).run()
    }
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) {
          setUrl(href)
          setError(null)
        }
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Link"
            title="Link"
            aria-pressed={active}
            className={cn(active && "bg-background text-primary shadow-xs hover:bg-background")}
          />
        }
      >
        <LinkIcon />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-2 p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            apply()
          }}
          className="space-y-2"
        >
          <label className="block text-sm font-medium" htmlFor="rte-link">
            Link address
          </label>
          <Input
            id="rte-link"
            autoFocus
            placeholder="https://example.com"
            value={url}
            maxLength={RICH_LIMITS.href}
            aria-invalid={!!error}
            onChange={(e) => {
              setUrl(e.target.value)
              setError(null)
            }}
            className="h-9"
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              {url.trim() ? "Apply" : "Remove link"}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}
