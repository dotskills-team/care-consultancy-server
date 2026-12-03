import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { IntakeEventServices } from "./intakeEvent.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedIntakeEvents = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Intakes retrieved successfully", await IntakeEventServices.getPublishedIntakeEvents());
});

const getAllIntakeEvents = catchAsync(async (req: Request, res: Response) => {
  const result = await IntakeEventServices.getAllIntakeEvents(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Intakes retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getIntakeEventStats = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Intake stats retrieved successfully", await IntakeEventServices.getIntakeEventStats());
});

const getSingleIntakeEvent = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Intake retrieved successfully", await IntakeEventServices.getSingleIntakeEvent(req.params.id as string));
});

const createIntakeEvent = catchAsync(async (req: Request, res: Response) => {
  const data = await IntakeEventServices.createIntakeEvent(req.body);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Intake created successfully", data });
});

const updateIntakeEvent = catchAsync(async (req: Request, res: Response) => {
  const data = await IntakeEventServices.updateIntakeEvent(req.params.id as string, req.body);
  ok(res, "Intake updated successfully", data);
});

const deleteIntakeEvent = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Intake deleted successfully", await IntakeEventServices.deleteIntakeEvent(req.params.id as string));
});

export const IntakeEventControllers = {
  getPublishedIntakeEvents,
  getAllIntakeEvents,
  getIntakeEventStats,
  getSingleIntakeEvent,
  createIntakeEvent,
  updateIntakeEvent,
  deleteIntakeEvent,
};
