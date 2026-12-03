import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { ScholarshipServices } from "./scholarship.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedScholarships = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Scholarships retrieved successfully", await ScholarshipServices.getPublishedScholarships());
});

const getAllScholarships = catchAsync(async (req: Request, res: Response) => {
  const result = await ScholarshipServices.getAllScholarships(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Scholarships retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getScholarshipStats = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Scholarship stats retrieved successfully", await ScholarshipServices.getScholarshipStats());
});

const getSingleScholarship = catchAsync(async (req: Request, res: Response) => {
  const data = await ScholarshipServices.getSingleScholarship(req.params.id as string);
  ok(res, "Scholarship retrieved successfully", data);
});

const createScholarship = catchAsync(async (req: Request, res: Response) => {
  const data = await ScholarshipServices.createScholarship(req.body);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Scholarship created successfully", data });
});

const updateScholarship = catchAsync(async (req: Request, res: Response) => {
  const data = await ScholarshipServices.updateScholarship(req.params.id as string, req.body);
  ok(res, "Scholarship updated successfully", data);
});

const deleteScholarship = catchAsync(async (req: Request, res: Response) => {
  const data = await ScholarshipServices.deleteScholarship(req.params.id as string);
  ok(res, "Scholarship deleted successfully", data);
});

export const ScholarshipControllers = {
  getPublishedScholarships,
  getAllScholarships,
  getScholarshipStats,
  getSingleScholarship,
  createScholarship,
  updateScholarship,
  deleteScholarship,
};
