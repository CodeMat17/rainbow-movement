"use client"

import { useTheme } from "next-themes"
import { MoonIcon, SunIcon } from "@/components/site/icons"
import { buttonClass } from "@/components/ui/button-variants"

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <button
      type="button"
      className={buttonClass({ variant: "ghost", size: "icon-lg", className: "relative rounded-full" })}
      aria-label="Toggle light and dark mode"
      title="Toggle theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <SunIcon className="size-[1.15rem] scale-100 rotate-0 transition-all duration-500 dark:scale-0 dark:-rotate-90" />
      <MoonIcon className="absolute size-[1.15rem] scale-0 rotate-90 transition-all duration-500 dark:scale-100 dark:rotate-0" />
    </button>
  )
}
