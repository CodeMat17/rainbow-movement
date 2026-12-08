import { createClient, type GenericCtx } from "@convex-dev/better-auth"
import { convex } from "@convex-dev/better-auth/plugins"
import { betterAuth } from "better-auth/minimal"
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api"
import { twoFactor } from "better-auth/plugins/two-factor"
import { haveIBeenPwned } from "better-auth/plugins/haveibeenpwned"
import { components, internal } from "./_generated/api"
import type { DataModel } from "./_generated/dataModel"
import type { FunctionReference, FunctionArgs, FunctionReturnType } from "convex/server"
import authConfig from "./auth.config"

export const authComponent = createClient<DataModel>(components.betterAuth)

const MINUTE = 60
const HOUR = 60 * MINUTE

/* Hooks run inside Convex HTTP actions, which reach the database through run*. */
type RunCtx = {
  runQuery: <Q extends FunctionReference<"query", "internal">>(q: Q, args: FunctionArgs<Q>) => Promise<FunctionReturnType<Q>>
  runMutation: <M extends FunctionReference<"mutation", "internal">>(m: M, args: FunctionArgs<M>) => Promise<FunctionReturnType<M>>
}
function runner(ctx: GenericCtx<DataModel>): RunCtx | null {
  return "runMutation" in ctx && "runQuery" in ctx ? (ctx as unknown as RunCtx) : null
}

const normaliseEmail = (e: unknown) => (typeof e === "string" ? e.trim().toLowerCase() : "")

export const createAuth = (ctx: GenericCtx<DataModel>) => {
  // Falls back to localhost so the module can be analysed before env vars are set;
  // a wrong origin fails closed (cookies and origin checks won't match).
  const siteUrl = process.env.SITE_URL ?? "http://localhost:3000"
  const run = runner(ctx)
  const production = siteUrl.startsWith("https://")

  return betterAuth({
    appName: "Rainbow Movement CMS",
    baseURL: siteUrl,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [siteUrl],
    database: authComponent.adapter(ctx),

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      // No public sign-up. Logins are created server-side only, when a super admin adds a
      // member (staff:add), and the user-create hook below re-checks that.
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      autoSignIn: true,
      revokeSessionsOnPasswordReset: true,
    },

    session: {
      expiresIn: 7 * 24 * HOUR,
      updateAge: 24 * HOUR,
      // Sensitive actions (password change, 2FA changes) need a sign-in within the last 15 minutes.
      freshAge: 15 * MINUTE,
    },

    rateLimit: {
      enabled: true,
      storage: "database",
      window: MINUTE,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 5 * MINUTE, max: 10 },
        "/two-factor/verify-totp": { window: 5 * MINUTE, max: 10 },
        "/two-factor/verify-backup-code": { window: 5 * MINUTE, max: 5 },
        "/change-password": { window: HOUR, max: 10 },
      },
    },

    advanced: {
      useSecureCookies: production,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: production },
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-real-ip", "x-forwarded-for"] },
    },

    hooks: {
      before: createAuthMiddleware(async (c) => {
        // Belt and braces on top of disableSignUp: no sign-up route of any kind is served.
        if (c.path.startsWith("/sign-up")) throw new APIError("NOT_FOUND")
        if (!run) return
        if (c.path === "/sign-in/email") {
          const email = normaliseEmail(c.body?.email)
          const lockedFor = email ? await run.runQuery(internal.security.lockedFor, { email }) : 0
          if (lockedFor > 0) {
            throw new APIError("TOO_MANY_REQUESTS", {
              message: `Too many failed attempts. Try again in ${Math.ceil(lockedFor / 60000)} minute(s).`,
            })
          }
        }
      }),
      after: createAuthMiddleware(async (c) => {
        if (!run) return
        if (c.path === "/change-password") {
          const userId = c.context.session?.user.id
          if (userId && !isAPIError(c.context.returned)) await run.runMutation(internal.staff.passwordChanged, { userId })
          return
        }
        if (c.path !== "/sign-in/email") return
        const email = normaliseEmail(c.body?.email)
        if (!email) return
        const returned = c.context.returned
        if (isAPIError(returned)) {
          if (returned.statusCode === 401 || returned.statusCode === 403)
            await run.runMutation(internal.security.recordFailure, { email })
        } else {
          await run.runMutation(internal.security.clearFailures, { email })
        }
      }),
    },

    databaseHooks: {
      user: {
        create: {
          // Defence in depth: no login can exist unless a super admin is adding that member.
          before: async (user) => {
            if (!run) return false
            const ok = await run.runQuery(internal.staff.isPendingEmail, { email: normaliseEmail(user.email) })
            return ok ? { data: { ...user, email: normaliseEmail(user.email) } } : false
          },
        },
      },
      session: {
        create: {
          // Disabled or removed staff, or an expired temporary password, can't start a session.
          before: async (session) => {
            if (!run) return false
            const ok = await run.runMutation(internal.staff.authorizeSession, { userId: session.userId })
            return ok ? undefined : false
          },
        },
      },
    },

    plugins: [
      twoFactor({ issuer: "Rainbow Movement CMS" }),
      haveIBeenPwned({
        customPasswordCompromisedMessage:
          "This password has appeared in a known data breach. Please choose a different one.",
      }),
      convex({ authConfig }),
    ],
  })
}
