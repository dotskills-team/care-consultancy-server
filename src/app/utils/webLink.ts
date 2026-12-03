import { z } from "zod";

// "" (no link) or an http(s) address. Zod's url() alone also accepts "javascript:" and
// "data:" links, which must never end up in an href on the public site.
export const optionalWebLink = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .max(300)
    .url("Enter a full web address")
    .regex(/^https?:\/\//i, "The address must start with http:// or https://"),
]);
