// Entry point for Vercel only; local and VPS runs use server.ts. Vercel needs an exported
// request handler and must not see app.listen() or process.exit().
// The reference makes Vercel's per-file compiler load the req.user type.
/// <reference path="./app/interfaces/index.d.ts" />
import { IncomingMessage, ServerResponse } from "http";
import mongoose from "mongoose";
import app from "./app";
import { envVars } from "./app/config/env";

// Reused while the function instance stays warm
let connection: Promise<typeof mongoose> | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    connection ??= mongoose.connect(envVars.DB_URL);
    await connection;
  } catch (error) {
    connection = null; // try again on the next request
    console.error("MongoDB connection failed:", error);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ success: false, message: "Database connection failed" }));
    return;
  }
  app(req, res);
}
