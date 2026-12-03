// Security response headers, set by helmet.
import helmet from "helmet";

// For the API and everything else: helmet's defaults
export const apiHeaders = helmet();

// For /uploads. The website and the admin panel run on another origin, so the browser must
// be allowed to load these files from there (the default, "same-origin", would break every
// uploaded image). No Content-Security-Policy: its defaults can stop the browser's PDF
// viewer, and only images and PDFs open inline (see app.ts).
export const uploadHeaders = helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
});
