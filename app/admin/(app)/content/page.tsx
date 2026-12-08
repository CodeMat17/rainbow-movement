"use client"

import { ItemsEditor, StringsEditor } from "@/components/admin/list-editor"
import { useSettingsForm } from "@/components/admin/settings-form"
import { ListSkeleton, PageHeader, Panel, SaveBar, TextField } from "@/components/admin/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const KEYS = [
  "tagline",
  "description",
  "aim",
  "mission",
  "vision",
  "problems",
  "steps",
  "requirements",
  "partners",
  "partyBadges",
  "standFor",
  "standAgainst",
  "elections",
] as const

/** "2027-01-16T08:30:00+01:00" ⇄ "2027-01-16T08:30" (West Africa Time, no DST). */
const toLocal = (iso: string) => iso.slice(0, 16)
const fromLocal = (local: string) => (local ? `${local}:00+01:00` : "")

export default function ContentPage() {
  const { value: v, set, dirty, saving, save, reset } = useSettingsForm(KEYS)

  return (
    <>
      <PageHeader title="Pages & copy" description="The words used across the website: mission, home page sections, membership requirements and election dates." />
      {!v ? (
        <ListSkeleton rows={5} />
      ) : (
        <Tabs defaultValue="identity" className="gap-6">
          <TabsList className="h-auto w-full flex-wrap justify-start">
            <TabsTrigger value="identity">Identity</TabsTrigger>
            <TabsTrigger value="mission">Aim, mission & vision</TabsTrigger>
            <TabsTrigger value="home">Home sections</TabsTrigger>
            <TabsTrigger value="membership">Membership</TabsTrigger>
            <TabsTrigger value="stand">Where we stand</TabsTrigger>
            <TabsTrigger value="elections">Election dates</TabsTrigger>
          </TabsList>

          <TabsContent value="identity" className="space-y-6">
            <Panel title="Site identity" description="Used in the footer, search results and link previews.">
              <div className="space-y-5">
                <TextField label="Tagline" value={v.tagline} max={160} onChange={(x) => set("tagline", x)} />
                <TextField label="Description" multiline rows={3} value={v.description} max={400} onChange={(x) => set("description", x)} />
              </div>
            </Panel>
          </TabsContent>

          <TabsContent value="mission" className="space-y-6">
            <Panel title="Statement" description="Shown on the home page and the About page.">
              <div className="space-y-5">
                <TextField label="Aim" multiline rows={3} value={v.aim} max={800} onChange={(x) => set("aim", x)} />
                <TextField label="Mission" multiline rows={3} value={v.mission} max={800} onChange={(x) => set("mission", x)} />
                <TextField label="Vision" multiline rows={2} value={v.vision} max={400} onChange={(x) => set("vision", x)} hint="Displayed as a large pull quote." />
              </div>
            </Panel>
          </TabsContent>

          <TabsContent value="home" className="space-y-6">
            <Panel title="Why now" description="The problems the movement exists to fix.">
              <ItemsEditor noun="Problem" value={v.problems} onChange={(x) => set("problems", x)} />
            </Panel>
            <Panel title="How we work" description="The steps from aspirant to adopted. Numbered automatically.">
              <ItemsEditor noun="Step" value={v.steps} onChange={(x) => set("steps", x)} />
            </Panel>
            <Panel title="One rainbow" description="Parties welcome, and the groups the movement works with.">
              <div className="grid gap-8 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-sm font-medium">Parties</p>
                  <StringsEditor noun="party" value={v.partyBadges} onChange={(x) => set("partyBadges", x)} max={16} maxLength={16} />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium">We work with</p>
                  <StringsEditor noun="partner" value={v.partners} onChange={(x) => set("partners", x)} maxLength={60} />
                </div>
              </div>
            </Panel>
          </TabsContent>

          <TabsContent value="membership" className="space-y-6">
            <Panel title="Membership requirements" description="Shown on the home page and as the checklist on the Join form.">
              <ItemsEditor noun="Requirement" value={v.requirements} onChange={(x) => set("requirements", x)} />
            </Panel>
          </TabsContent>

          <TabsContent value="stand" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Panel title="We stand for">
                <StringsEditor noun="point" value={v.standFor} onChange={(x) => set("standFor", x)} max={12} />
              </Panel>
              <Panel title="We stand against">
                <StringsEditor noun="point" value={v.standAgainst} onChange={(x) => set("standAgainst", x)} max={12} />
              </Panel>
            </div>
          </TabsContent>

          <TabsContent value="elections" className="space-y-6">
            <Panel title="Election countdown" description="The home page counts down to the next of these. Times are West Africa Time (WAT).">
              <div className="space-y-4">
                {v.elections.map((e, i) => (
                  <div key={e.id} className="grid gap-4 rounded-xl border bg-background p-4 sm:grid-cols-3">
                    <TextField label="Name" value={e.label} max={80} onChange={(x) => set("elections", v.elections.map((y, j) => (j === i ? { ...y, label: x } : y)))} />
                    <TextField label="Short name" value={e.short} max={30} onChange={(x) => set("elections", v.elections.map((y, j) => (j === i ? { ...y, short: x } : y)))} />
                    <TextField
                      label="Polls open"
                      type="datetime-local"
                      value={toLocal(e.date)}
                      onChange={(x) => set("elections", v.elections.map((y, j) => (j === i ? { ...y, date: fromLocal(x) } : y)))}
                    />
                  </div>
                ))}
              </div>
            </Panel>
          </TabsContent>
        </Tabs>
      )}
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={reset} />
    </>
  )
}
