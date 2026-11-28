import { cn } from "@/lib/utils"

/**
 * Scroll reveals without a JS animation library.
 *
 * Elements render visible in the HTML. A tiny inline script (see `RevealScript`)
 * marks <html data-js> before first paint, which arms the hidden state, then an
 * IntersectionObserver sets `data-in` as each element scrolls into view and CSS
 * transitions do the rest. If scripts never run, nothing is hidden.
 */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
  style,
  ...props
}: React.ComponentProps<"div"> & { delay?: number; y?: number }) {
  return (
    <div
      data-reveal=""
      className={className}
      style={{ "--reveal-delay": `${delay}s`, "--reveal-y": `${y}px`, ...style } as React.CSSProperties}
      {...props}
    >
      {children}
    </div>
  )
}

/** Reveals its direct children one after another (see `[data-stagger]` in globals.css). */
export function Stagger({ children, className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-stagger="" className={className} {...props}>
      {children}
    </div>
  )
}

export function StaggerItem({ children, className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn(className)} {...props}>
      {children}
    </div>
  )
}

const script = `(function(){var d=document.documentElement;if(!("IntersectionObserver" in window))return;d.setAttribute("data-js","");var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.setAttribute("data-in","");io.unobserve(e.target)}})},{rootMargin:"0px 0px -60px 0px"});var seen=new WeakSet();function scan(){document.querySelectorAll("[data-reveal]:not([data-in]),[data-stagger]:not([data-in])").forEach(function(el){if(!seen.has(el)){seen.add(el);io.observe(el)}})}function start(){scan();new MutationObserver(scan).observe(document.body,{childList:true,subtree:true})}if(document.body)start();else document.addEventListener("DOMContentLoaded",start)})();`

/** Inline, render-blocking-free reveal driver. Place once, at the top of <body>. */
export function RevealScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}
