import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { ServiceControllers } from "./service.controller";
import { createServiceZodSchema, updateServiceZodSchema } from "./service.validation";

const router = express.Router();

router.get("/admin", checkAuth("service:read"), ServiceControllers.getAllServices);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("service:read"), ServiceControllers.getServiceStats);
router.get("/admin/:id", checkAuth("service:read"), ServiceControllers.getSingleService);

router.post("/", checkAuth("service:create"), validateRequest(createServiceZodSchema), ServiceControllers.createService);
router.patch("/:id", checkAuth("service:update"), validateRequest(updateServiceZodSchema), ServiceControllers.updateService);
router.delete("/:id", checkAuth("service:delete"), ServiceControllers.deleteService);

// Public
router.get("/", ServiceControllers.getPublishedServices);

export const serviceRoutes = router;
