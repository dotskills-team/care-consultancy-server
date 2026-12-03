import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { DashboardControllers } from "./dashboard.controller";

const router = express.Router();

// Any signed-in user: every admin lands on the dashboard, and the service returns only
// what the user's role may read
router.get("/overview", checkAuth(), DashboardControllers.getOverview);

export const dashboardRoutes = router;
