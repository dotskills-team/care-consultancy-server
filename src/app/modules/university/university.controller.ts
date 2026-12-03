import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { UniversityImportServices } from "./university.import";
import { UniversityServices } from "./university.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedUniversities = catchAsync(async (req: Request, res: Response) => {
  const result = await UniversityServices.getPublishedUniversities(req.query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Universities retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getFilterOptions = catchAsync(async (_req: Request, res: Response) => {
  const data = await UniversityServices.getFilterOptions();
  ok(res, "Filter options retrieved successfully", data);
});

const getPublishedUniversityBySlug = catchAsync(async (req: Request, res: Response) => {
  const data = await UniversityServices.getPublishedUniversityBySlug(req.params.slug as string);
  ok(res, "University retrieved successfully", data);
});

const getAllUniversities = catchAsync(async (req: Request, res: Response) => {
  const result = await UniversityServices.getAllUniversities(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Universities retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getUniversityStats = catchAsync(async (_req: Request, res: Response) => {
  const data = await UniversityServices.getUniversityStats();
  ok(res, "University stats retrieved successfully", data);
});

const getSingleUniversity = catchAsync(async (req: Request, res: Response) => {
  const data = await UniversityServices.getSingleUniversity(req.params.id as string);
  ok(res, "University retrieved successfully", data);
});

const createUniversity = catchAsync(async (req: Request, res: Response) => {
  const data = await UniversityServices.createUniversity(req.body, req.user.userId, req.file);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "University created successfully",
    data,
  });
});

const updateUniversity = catchAsync(async (req: Request, res: Response) => {
  const data = await UniversityServices.updateUniversity(
    req.params.id as string,
    req.body,
    req.user.userId,
    req.file,
  );
  ok(res, "University updated successfully", data);
});

const deleteUniversity = catchAsync(async (req: Request, res: Response) => {
  const data = await UniversityServices.deleteUniversity(req.params.id as string);
  ok(res, "University deleted successfully", data);
});

const importUniversities = catchAsync(async (req: Request, res: Response) => {
  const data = await UniversityImportServices.importUniversities(req.body.csv, req.body.dryRun);
  ok(res, data.imported ? "Universities imported successfully" : "CSV checked; nothing was saved", data);
});

export const UniversityControllers = {
  importUniversities,
  getPublishedUniversities,
  getFilterOptions,
  getPublishedUniversityBySlug,
  getAllUniversities,
  getUniversityStats,
  getSingleUniversity,
  createUniversity,
  updateUniversity,
  deleteUniversity,
};
