/**
 * Photo slots used across the site.
 * Drop images into /public/photos/ and set `src` (e.g. "/photos/hero.jpg").
 * Until a src is set, an on-brand placeholder is shown with the label below.
 */
export type Photo = { src?: string; alt: string; label: string }

export const photos = {
  hero: { alt: "Ndi Enugu gathered at a Rainbow Movement rally", label: "Hero · crowd / rally, landscape 2400×1500" },
  townHall: { alt: "A town hall meeting in Enugu", label: "Town hall · portrait 1200×1500" },
  field1: { alt: "Members mobilising in a ward", label: "Ward mobilisation" },
  field2: { alt: "Candidate interface session", label: "Candidate interface" },
  field3: { alt: "Enugu city skyline", label: "Enugu landmark" },
  crowd: { alt: "Supporters from different parties together", label: "Coalition · wide crowd shot" },
  cta: { alt: "Young voters holding their PVCs", label: "Voters with PVCs" },
  coordinator: { alt: "Pharm. Kelechukwu Okanya", label: "Portrait · State Coordinator, 4:5" },
  secretary: { alt: "Mr. Maduabuchi Eneh-Okorie", label: "Portrait · Secretary, 4:5" },
  about: { alt: "Enugu State landscape", label: "About hero · landscape" },
  candidates: { alt: "Candidates at a public forum", label: "Candidates hero · landscape" },
  structure: { alt: "Coordinators meeting", label: "Leadership hero · landscape" },
  news: { alt: "Press briefing", label: "News hero · landscape" },
} satisfies Record<string, Photo>

export type PhotoKey = keyof typeof photos
