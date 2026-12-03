import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { DashboardServices } from "./dashboard.service";

const getOverview = catchAsync(async (req: Request, res: Response) => {
  const data = await DashboardServices.getOverview(req.user);
  res.setHeader("Cache-Control", "no-store"); // differs per user and can name students
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message: "Dashboard retrieved successfully", data });
});

export const DashboardControllers = { getOverview };
