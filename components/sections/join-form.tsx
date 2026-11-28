"use client"

import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, MessageCircleIcon, ShieldCheckIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { requirements } from "@/lib/content"
import { leaders, parties, waLink, zones } from "@/lib/site"
import { cn } from "@/lib/utils"

const helpOptions = ["Mobilisation", "Media & publicity", "Legal", "Logistics", "Research", "Polling-unit agent"] as const

type FormState = {
  eligible: boolean[]
  fullName: string
  phone: string
  email: string
  lga: string | null
  ward: string
  pollingUnit: string
  party: string | null
  occupation: string
  help: string[]
  note: string
  recipient: string
  consent: boolean
}

const initial: FormState = {
  eligible: [false, false, false],
  fullName: "",
  phone: "",
  email: "",
  lga: null,
  ward: "",
  pollingUnit: "",
  party: null,
  occupation: "",
  help: [],
  note: "",
  recipient: leaders[0].whatsapp!,
  consent: false,
}

const stepsMeta = [
  { title: "Eligibility", description: "Confirm the three membership requirements." },
  { title: "About you", description: "How we can reach you." },
  { title: "Your area", description: "Where you vote and how you'll help." },
]

type Errors = Partial<Record<keyof FormState, string>>

function validate(step: number, s: FormState): Errors {
  const e: Errors = {}
  if (step === 0 && s.eligible.some((v) => !v)) e.eligible = "All three requirements must be met to join the movement."
  if (step === 1) {
    if (s.fullName.trim().length < 3) e.fullName = "Enter your full name."
    if (!/^(\+?234|0)[789][01]\d{8}$/.test(s.phone.replace(/[\s-]/g, ""))) e.phone = "Enter a valid Nigerian phone number."
    if (s.email && !/^\S+@\S+\.\S+$/.test(s.email)) e.email = "Enter a valid email or leave it blank."
    if (!s.party) e.party = "Select your party, or 'Not a party member'."
  }
  if (step === 2) {
    if (!s.lga) e.lga = "Select your LGA."
    if (s.ward.trim().length < 2) e.ward = "Enter your ward."
    if (!s.consent) e.consent = "Please confirm before submitting."
  }
  return e
}

function buildMessage(s: FormState) {
  const lines = [
    "*RAINBOW MOVEMENT – MEMBERSHIP REQUEST* 🌈",
    "",
    `*Name:* ${s.fullName.trim()}`,
    `*Phone:* ${s.phone.trim()}`,
    s.email ? `*Email:* ${s.email.trim()}` : null,
    `*Party:* ${s.party}`,
    s.occupation ? `*Occupation:* ${s.occupation.trim()}` : null,
    "",
    `*LGA:* ${s.lga}`,
    `*Ward:* ${s.ward.trim()}`,
    s.pollingUnit ? `*Polling unit:* ${s.pollingUnit.trim()}` : null,
    s.help.length > 0 ? `*Can help with:* ${s.help.join(", ")}` : null,
    s.note ? `*Note:* ${s.note.trim()}` : null,
    "",
    "✅ I have my PVC  ✅ I am from Enugu State  ✅ I have adopted Mr. Peter Obi",
  ]
  return lines.filter((l): l is string => typeof l === "string").join("\n")
}

const lgaItems = zones.flatMap((z) => z.lgas.map((l) => ({ value: l, label: l })))
const partyItems = parties.map((p) => ({ value: p, label: p }))

export function JoinForm() {
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [s, setS] = useState<FormState>(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [done, setDone] = useState(false)

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setS((prev) => ({ ...prev, [k]: v }))
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: undefined }))
  }

  const next = () => {
    const e = validate(step, s)
    setErrors(e)
    if (Object.keys(e).length) {
      toast.error(Object.values(e)[0])
      return
    }
    if (step < 2) {
      setDir(1)
      setStep(step + 1)
      return
    }
    window.open(waLink(s.recipient, buildMessage(s)), "_blank", "noopener,noreferrer")
    setDone(true)
  }

  const back = () => {
    setDir(-1)
    setStep((v) => Math.max(0, v - 1))
  }

  if (done) {
    return (
      <Card className="items-center gap-5 rounded-2xl p-8 text-center ring-foreground/8 sm:p-12">
        <span
          className="animate-pop bg-rainbow grid size-20 place-items-center rounded-full text-white shadow-xl"
        >
          <CheckIcon className="size-9" strokeWidth={3} />
        </span>
        <h2 className="text-3xl font-bold tracking-tight">Welcome to the rainbow, {s.fullName.split(" ")[0]}!</h2>
        <p className="max-w-md leading-relaxed text-muted-foreground">
          WhatsApp should have opened with your details. Tap <strong>Send</strong> there to complete your registration.
          The coordination team will reach out to you.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            className="h-12 rounded-full bg-[#25D366] px-6 font-bold text-[#062b16] hover:bg-[#1ebe5a]"
            nativeButton={false}
            render={<a href={waLink(s.recipient, buildMessage(s))} target="_blank" rel="noopener noreferrer" />}
          >
            <MessageCircleIcon data-icon="inline-start" />
            Open WhatsApp again
          </Button>
          <Button
            variant="outline"
            className="h-12 rounded-full px-6 font-bold"
            onClick={() => {
              setS(initial)
              setStep(0)
              setDone(false)
            }}
          >
            Register someone else
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl bg-card p-0 shadow-[0_50px_120px_-60px_rgb(0_0_0/0.55)] ring-foreground/10">
      {/* progress */}
      <div className="border-b hairline p-6 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="type-kicker text-muted-foreground">
              Step {step + 1} of 3
            </p>
            <h2 className="type-title mt-3">{stepsMeta[step].title}</h2>
          </div>
          <ol className="flex items-center gap-1.5" aria-label="Progress">
            {stepsMeta.map((m, i) => (
              <li key={m.title} aria-current={i === step ? "step" : undefined}>
                <span
                  className={cn(
                    "grid size-8 place-items-center rounded-full text-xs font-semibold transition-all duration-500",
                    i < step && "bg-primary text-primary-foreground",
                    i === step && "bg-gold text-gold-foreground",
                    i > step && "border hairline text-muted-foreground"
                  )}
                >
                  {i < step ? <CheckIcon className="size-4" /> : i + 1}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-8 h-px overflow-hidden bg-foreground/10">
          <div
            className="h-full bg-gold transition-[width] duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${((step + 1) / 3) * 100}%` }}
          />
        </div>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          next()
        }}
        className="p-6 sm:p-10"
      >
        <div key={step} className={cn((step > 0 || dir < 0) && "animate-slide-in")} style={{ "--dx": `${dir * 32}px` } as React.CSSProperties}>
            {step === 0 && (
              <FieldSet>
                <FieldLegend className="sr-only">Membership requirements</FieldLegend>
                <FieldDescription>{stepsMeta[0].description}</FieldDescription>
                <FieldGroup className="gap-3">
                  {requirements.map((r, i) => (
                    <FieldLabel
                      key={r.title}
                      htmlFor={`req-${i}`}
                      className="rounded-2xl! transition-colors has-data-checked:border-primary/50 has-data-checked:bg-secondary/60"
                    >
                      <Field orientation="horizontal" data-invalid={!!errors.eligible && !s.eligible[i]} className="p-4!">
                        <Checkbox
                          id={`req-${i}`}
                          checked={s.eligible[i]}
                          onCheckedChange={(c) =>
                            set(
                              "eligible",
                              s.eligible.map((v, j) => (j === i ? c : v))
                            )
                          }
                          className="size-5"
                          aria-labelledby={`req-${i}-label`}
                        />
                        <FieldContent>
                          <span id={`req-${i}-label`} className="font-semibold">
                            {r.title}
                          </span>
                          <FieldDescription>{r.body}</FieldDescription>
                        </FieldContent>
                      </Field>
                    </FieldLabel>
                  ))}
                </FieldGroup>
                {errors.eligible && <FieldError>{errors.eligible}</FieldError>}
              </FieldSet>
            )}

            {step === 1 && (
              <FieldGroup className="gap-7">
                <Field data-invalid={!!errors.fullName}>
                  <FieldLabel htmlFor="fullName">Full name</FieldLabel>
                  <Input
                    id="fullName"
                    autoComplete="name"
                    value={s.fullName}
                    onChange={(e) => set("fullName", e.target.value)}
                    aria-invalid={!!errors.fullName}
                    placeholder="e.g. Chidinma Okafor"
                    className="h-13 rounded-xl bg-background/60 px-4 text-base"
                  />
                  <FieldError>{errors.fullName}</FieldError>
                </Field>
                <div className="grid gap-7 sm:grid-cols-2">
                  <Field data-invalid={!!errors.phone}>
                    <FieldLabel htmlFor="phone">Phone (WhatsApp)</FieldLabel>
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={s.phone}
                      onChange={(e) => set("phone", e.target.value)}
                      aria-invalid={!!errors.phone}
                      placeholder="0803 000 0000"
                      className="h-13 rounded-xl bg-background/60 px-4 text-base"
                    />
                    <FieldError>{errors.phone}</FieldError>
                  </Field>
                  <Field data-invalid={!!errors.email}>
                    <FieldLabel htmlFor="email">
                      Email <span className="font-normal text-muted-foreground">(optional)</span>
                    </FieldLabel>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={s.email}
                      onChange={(e) => set("email", e.target.value)}
                      aria-invalid={!!errors.email}
                      placeholder="you@example.com"
                      className="h-13 rounded-xl bg-background/60 px-4 text-base"
                    />
                    <FieldError>{errors.email}</FieldError>
                  </Field>
                </div>
                <div className="grid gap-7 sm:grid-cols-2">
                  <Field data-invalid={!!errors.party}>
                    <FieldLabel htmlFor="party">Current party</FieldLabel>
                    <Select items={partyItems} value={s.party} onValueChange={(v) => set("party", v as string | null)}>
                      <SelectTrigger id="party" aria-invalid={!!errors.party} className="w-full rounded-xl bg-background/60 px-4 text-base data-[size=default]:h-13">
                        <SelectValue placeholder="Select party" />
                      </SelectTrigger>
                      <SelectContent>
                        {partyItems.map((p) => (
                          <SelectItem key={p.value} value={p.value}>
                            {p.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription>Every party is welcome.</FieldDescription>
                    <FieldError>{errors.party}</FieldError>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="occupation">
                      Occupation <span className="font-normal text-muted-foreground">(optional)</span>
                    </FieldLabel>
                    <Input
                      id="occupation"
                      value={s.occupation}
                      onChange={(e) => set("occupation", e.target.value)}
                      placeholder="e.g. Pharmacist"
                      className="h-13 rounded-xl bg-background/60 px-4 text-base"
                    />
                  </Field>
                </div>
              </FieldGroup>
            )}

            {step === 2 && (
              <FieldGroup className="gap-7">
                <div className="grid gap-7 sm:grid-cols-2">
                  <Field data-invalid={!!errors.lga}>
                    <FieldLabel htmlFor="lga">Local government</FieldLabel>
                    <Select items={lgaItems} value={s.lga} onValueChange={(v) => set("lga", v as string | null)}>
                      <SelectTrigger id="lga" aria-invalid={!!errors.lga} className="w-full rounded-xl bg-background/60 px-4 text-base data-[size=default]:h-13">
                        <SelectValue placeholder="Select your LGA" />
                      </SelectTrigger>
                      <SelectContent>
                        {zones.map((z) => (
                          <SelectGroup key={z.id}>
                            <SelectLabel>{z.name}</SelectLabel>
                            {z.lgas.map((l) => (
                              <SelectItem key={l} value={l}>
                                {l}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError>{errors.lga}</FieldError>
                  </Field>
                  <Field data-invalid={!!errors.ward}>
                    <FieldLabel htmlFor="ward">Ward</FieldLabel>
                    <Input
                      id="ward"
                      value={s.ward}
                      onChange={(e) => set("ward", e.target.value)}
                      aria-invalid={!!errors.ward}
                      placeholder="Your electoral ward"
                      className="h-13 rounded-xl bg-background/60 px-4 text-base"
                    />
                    <FieldError>{errors.ward}</FieldError>
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="pu">
                    Polling unit <span className="font-normal text-muted-foreground">(optional)</span>
                  </FieldLabel>
                  <Input
                    id="pu"
                    value={s.pollingUnit}
                    onChange={(e) => set("pollingUnit", e.target.value)}
                    placeholder="As written on your PVC"
                    className="h-13 rounded-xl bg-background/60 px-4 text-base"
                  />
                </Field>

                <FieldSet>
                  <FieldLegend variant="label">How would you like to help?</FieldLegend>
                  <div className="flex flex-wrap gap-2">
                    {helpOptions.map((h) => {
                      const on = s.help.includes(h)
                      return (
                        <Button
                          key={h}
                          type="button"
                          variant={on ? "default" : "outline"}
                          aria-pressed={on}
                          onClick={() => set("help", on ? s.help.filter((x) => x !== h) : [...s.help, h])}
                          className="h-10 rounded-full px-4 font-semibold"
                        >
                          {on && <CheckIcon data-icon="inline-start" />}
                          {h}
                        </Button>
                      )
                    })}
                  </div>
                </FieldSet>

                <Field>
                  <FieldLabel htmlFor="note">
                    Anything else? <span className="font-normal text-muted-foreground">(optional)</span>
                  </FieldLabel>
                  <Textarea
                    id="note"
                    value={s.note}
                    onChange={(e) => set("note", e.target.value)}
                    placeholder="Groups you lead, communities you can reach…"
                    className="min-h-28 rounded-xl bg-background/60 px-4 py-3 text-base"
                  />
                </Field>

                <FieldSet>
                  <FieldLegend variant="label">Send my registration to</FieldLegend>
                  <RadioGroup value={s.recipient} onValueChange={(v) => set("recipient", v as string)} className="grid gap-2 sm:grid-cols-2">
                    {leaders.map((l) => (
                      <FieldLabel
                        key={l.whatsapp}
                        htmlFor={`to-${l.whatsapp}`}
                        className="rounded-xl! has-data-checked:border-primary/50 has-data-checked:bg-secondary/60"
                      >
                        <Field orientation="horizontal" className="p-3.5!">
                          <RadioGroupItem id={`to-${l.whatsapp}`} value={l.whatsapp!} />
                          <FieldContent>
                            <span className="text-sm font-bold">{l.role}</span>
                            <FieldDescription className="text-xs">{l.name}</FieldDescription>
                          </FieldContent>
                        </Field>
                      </FieldLabel>
                    ))}
                  </RadioGroup>
                </FieldSet>

                <Field orientation="horizontal" data-invalid={!!errors.consent}>
                  <Checkbox
                    id="consent"
                    checked={s.consent}
                    onCheckedChange={(c) => set("consent", c)}
                    aria-invalid={!!errors.consent}
                    aria-labelledby="consent-label"
                  />
                  <FieldContent>
                    <FieldLabel id="consent-label" htmlFor="consent" className="font-normal">
                      I confirm these details are correct and agree to be contacted by the Rainbow Movement.
                    </FieldLabel>
                    <FieldError>{errors.consent}</FieldError>
                  </FieldContent>
                </Field>
              </FieldGroup>
            )}
        </div>

        <div className="mt-10 flex items-center justify-between gap-3 border-t hairline pt-6">
          {step > 0 ? (
            <Button type="button" variant="ghost" onClick={back} className="h-12 rounded-full px-4 font-bold">
              <ArrowLeftIcon data-icon="inline-start" /> Back
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheckIcon className="size-4" /> Sent only to the movement
            </span>
          )}
          <Button
            type="submit"
            className={cn(
              "h-13 rounded-full px-7 text-base font-bold",
              step === 2 && "bg-[#25D366] text-[#062b16] hover:bg-[#1ebe5a]"
            )}
          >
            {step < 2 ? (
              <>
                Continue <ArrowRightIcon data-icon="inline-end" />
              </>
            ) : (
              <>
                <MessageCircleIcon data-icon="inline-start" /> Submit via WhatsApp
              </>
            )}
          </Button>
        </div>
      </form>
    </Card>
  )
}
