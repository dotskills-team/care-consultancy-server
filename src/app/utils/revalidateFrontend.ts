/* eslint-disable no-console */
import { envVars } from "../config/env";

const TIMEOUT_MS = 3000;

// Must match the tags the public site puts on its fetches (frontend: app/api/revalidate)
export type CacheTag = "countries" | "universities" | "programs" | "services" | "resources" | "testimonials" | "team" | "scholarships" | "partners" | "campaigns";

// Asks the public site to drop its cached data after content changes. Best effort: the
// change is already saved, and the site also refreshes on a timer, so this never throws.
export const revalidateFrontend = async (tags: CacheTag[]) => {
  if (!envVars.REVALIDATE_SECRET) return;

  try {
    const url = `${envVars.FRONTEND_URL.replace(/\/+$/, "")}/api/revalidate`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-revalidate-secret": envVars.REVALIDATE_SECRET,
      },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.warn(`Frontend revalidation failed with status ${response.status}`);
    }
  } catch (error) {
    console.warn("Frontend revalidation failed:", error instanceof Error ? error.message : error);
  }
};
