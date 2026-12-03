import express, { Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { router } from "./app/routes";
import { globalErrorHandler } from "./app/middlewares/globalErrorHandler";
import notFound from "./app/middlewares/notFound";
import { apiHeaders, uploadHeaders } from "./app/middlewares/securityHeaders";
import { envVars } from "./app/config/env";
import { UPLOAD_URL_PREFIX } from "./app/modules/media/media.constants";

const app = express();

app.set("trust proxy", 1);
app.use(
  cors({
    origin: [envVars.FRONTEND_URL, "http://localhost:3000", "https://care-academy-frontend.vercel.app"],
    credentials: true,
  }),
);

// Uploaded media is public. File names are random and never reused, so cache them hard.
// Mounted before apiHeaders because it needs its own set of security headers.
app.use(
  UPLOAD_URL_PREFIX,
  uploadHeaders,
  express.static(envVars.UPLOAD_DIR, {
    index: false,
    dotfiles: "ignore",
    immutable: true,
    maxAge: "1y",
    setHeaders: (res, filePath) => {
      // Only images and PDFs open in the browser; other documents download
      if (!/\.(webp|pdf)$/i.test(filePath)) {
        res.setHeader("Content-Disposition", "attachment");
      }
    },
  }),
);

app.use(apiHeaders);
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1", router);

app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({ message: "Care Consultancy server is running" });
});

app.use(globalErrorHandler);
app.use(notFound);

export default app;
