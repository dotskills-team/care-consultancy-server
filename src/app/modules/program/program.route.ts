import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { ProgramControllers } from "./program.controller";
import {
  createProgramZodSchema,
  importProgramsZodSchema,
  updateProgramZodSchema,
} from "./program.validation";

const router = express.Router();

router.get("/admin", checkAuth("program:read"), ProgramControllers.getAllPrograms);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("program:read"), ProgramControllers.getProgramStats);
router.get("/admin/:id", checkAuth("program:read"), ProgramControllers.getSingleProgram);

// A CSV can both add and change records, so it needs both permissions. checkAuth passes with
// any one of its arguments, hence two calls.
router.post(
  "/import",
  checkAuth("program:create"),
  checkAuth("program:update"),
  validateRequest(importProgramsZodSchema),
  ProgramControllers.importPrograms,
);
router.post("/", checkAuth("program:create"), validateRequest(createProgramZodSchema), ProgramControllers.createProgram);
router.patch("/:id", checkAuth("program:update"), validateRequest(updateProgramZodSchema), ProgramControllers.updateProgram);
router.delete("/:id", checkAuth("program:delete"), ProgramControllers.deleteProgram);

// Public
router.get("/", ProgramControllers.getPublishedPrograms);

export const programRoutes = router;
