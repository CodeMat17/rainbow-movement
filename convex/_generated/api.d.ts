/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as candidates from "../candidates.js";
import type * as dashboard from "../dashboard.js";
import type * as events from "../events.js";
import type * as http from "../http.js";
import type * as leaders from "../leaders.js";
import type * as lib_authz from "../lib/authz.js";
import type * as lib_cloudinary from "../lib/cloudinary.js";
import type * as lib_crypto from "../lib/crypto.js";
import type * as lib_richtext from "../lib/richtext.js";
import type * as lib_slug from "../lib/slug.js";
import type * as lib_validators from "../lib/validators.js";
import type * as media from "../media.js";
import type * as members from "../members.js";
import type * as posts from "../posts.js";
import type * as public_ from "../public.js";
import type * as security from "../security.js";
import type * as settings from "../settings.js";
import type * as staff from "../staff.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  candidates: typeof candidates;
  dashboard: typeof dashboard;
  events: typeof events;
  http: typeof http;
  leaders: typeof leaders;
  "lib/authz": typeof lib_authz;
  "lib/cloudinary": typeof lib_cloudinary;
  "lib/crypto": typeof lib_crypto;
  "lib/richtext": typeof lib_richtext;
  "lib/slug": typeof lib_slug;
  "lib/validators": typeof lib_validators;
  media: typeof media;
  members: typeof members;
  posts: typeof posts;
  public: typeof public_;
  security: typeof security;
  settings: typeof settings;
  staff: typeof staff;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
};
