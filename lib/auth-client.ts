"use client"

import { createAuthClient } from "better-auth/react"
import { twoFactorClient } from "better-auth/client/plugins"
import { convexClient } from "@convex-dev/better-auth/client/plugins"

export const authClient = createAuthClient({
  plugins: [
    convexClient(),
    twoFactorClient({
      // The login form reads `twoFactorRedirect` from the sign-in response and shows the code step itself.
      onTwoFactorRedirect() {},
    }),
  ],
})
