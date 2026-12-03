import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { ProgramImportServices } from "./program.import";
import { ProgramServices } from "./program.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedPrograms = catchAsync(async (_req: Request, res: Response) => {
  const data = await ProgramServices.getPublishedPrograms();
  ok(res, "Programs retrieved successfully", data);
});

const getAllPrograms = catchAsync(async (req: Request, res: Response) => {
  const result = await ProgramServices.getAllPrograms(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Programs retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getProgramStats = catchAsync(async (_req: Request, res: Response) => {
  const data = await ProgramServices.getProgramStats();
  ok(res, "Program stats retrieved successfully", data);
});

const getSingleProgram = catchAsync(async (req: Request, res: Response) => {
  const data = await ProgramServices.getSingleProgram(req.params.id as string);
  ok(res, "Program retrieved successfully", data);
});

const createProgram = catchAsync(async (req: Request, res: Response) => {
  const data = await ProgramServices.createProgram(req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Program created successfully",
    data,
  });
});

const updateProgram = catchAsync(async (req: Request, res: Response) => {
  const data = await ProgramServices.updateProgram(req.params.id as string, req.body);
  ok(res, "Program updated successfully", data);
});

const deleteProgram = catchAsync(async (req: Request, res: Response) => {
  const data = await ProgramServices.deleteProgram(req.params.id as string);
  ok(res, "Program deleted successfully", data);
});

const importPrograms = catchAsync(async (req: Request, res: Response) => {
  const data = await ProgramImportServices.importPrograms(req.body.csv, req.body.dryRun);
  ok(res, data.imported ? "Programs imported successfully" : "CSV checked; nothing was saved", data);
});

export const ProgramControllers = {
  importPrograms,
  getPublishedPrograms,
  getAllPrograms,
  getProgramStats,
  getSingleProgram,
  createProgram,
  updateProgram,
  deleteProgram,
};
