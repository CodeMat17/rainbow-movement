"use client"

import { useSettingsForm } from "@/components/admin/settings-form"
import { ListSkeleton, PageHeader, Panel, SaveBar, TextField } from "@/components/admin/ui"
import { Input } from "@/components/ui/input"
import type { Coordinator } from "@/lib/cms-types"
import { zones } from "@/lib/site"

const KEYS = ["patron", "zoneCoordinators", "lgaCoordinators"] as const

function upsert(list: Coordinator[], area: string, patch: Partial<Coordinator>) {
  const hit = list.find((c) => c.area === area)
  return hit ? list.map((c) => (c.area === area ? { ...c, ...patch } : c)) : [...list, { area, name: "", ...patch }]
}

export default function StructurePage() {
  const { value: v, set, dirty, saving, save, reset } = useSettingsForm(KEYS)

  return (
    <>
      <PageHeader title="Zones & LGAs" description="Name the Patron and the coordinators for each senatorial zone and local government. Empty fields show “TBA” on the site." />
      {!v ? (
        <ListSkeleton rows={5} />
      ) : (
        <div className="space-y-6">
          <Panel title="Patron">
            <TextField label="Patron's name" value={v.patron ?? ""} max={80} onChange={(x) => set("patron", x)} hint="Leave empty to show “To be unveiled”." />
          </Panel>
          {zones.map((z) => {
            const zone = v.zoneCoordinators.find((c) => c.area === z.name)
            return (
              <Panel key={z.id} title={z.name} description={`${z.lgas.length} local governments`}>
                <div className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField label="Zonal Coordinator" value={zone?.name ?? ""} max={80} onChange={(x) => set("zoneCoordinators", upsert(v.zoneCoordinators, z.name, { name: x }))} />
                    <TextField label="Phone (optional)" type="tel" value={zone?.phone ?? ""} max={24} onChange={(x) => set("zoneCoordinators", upsert(v.zoneCoordinators, z.name, { phone: x || undefined }))} />
                  </div>
                  <div className="overflow-hidden rounded-xl border">
                    <div className="grid grid-cols-[minmax(7rem,10rem)_1fr] bg-muted/50 px-4 py-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                      <span>LGA</span>
                      <span>Coordinator</span>
                    </div>
                    {z.lgas.map((lga) => {
                      const c = v.lgaCoordinators.find((x) => x.area === lga)
                      return (
                        <div key={lga} className="grid grid-cols-[minmax(7rem,10rem)_1fr] items-center gap-3 border-t px-4 py-2">
                          <span className="text-sm font-medium">{lga}</span>
                          <Input
                            aria-label={`${lga} coordinator`}
                            value={c?.name ?? ""}
                            maxLength={80}
                            placeholder="TBA"
                            onChange={(e) => set("lgaCoordinators", upsert(v.lgaCoordinators, lga, { name: e.target.value }))}
                            className="h-9 bg-background"
                          />
                        </div>
                      )
                    })}
                  </div>
                </div>
              </Panel>
            )
          })}
        </div>
      )}
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={reset} />
    </>
  )
}
