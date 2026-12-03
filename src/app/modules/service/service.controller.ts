import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { ServiceServices } from "./service.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedServices = catchAsync(async (_req: Request, res: Response) => {
  const data = await ServiceServices.getPublishedServices();
  ok(res, "Services retrieved successfully", data);
});

const getAllServices = catchAsync(async (req: Request, res: Response) => {
  const result = await ServiceServices.getAllServices(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Services retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getServiceStats = catchAsync(async (_req: Request, res: Response) => {
  const data = await ServiceServices.getServiceStats();
  ok(res, "Service stats retrieved successfully", data);
});

const getSingleService = catchAsync(async (req: Request, res: Response) => {
  const data = await ServiceServices.getSingleService(req.params.id as string);
  ok(res, "Service retrieved successfully", data);
});

const createService = catchAsync(async (req: Request, res: Response) => {
  const data = await ServiceServices.createService(req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Service created successfully",
    data,
  });
});

const updateService = catchAsync(async (req: Request, res: Response) => {
  const data = await ServiceServices.updateService(req.params.id as string, req.body);
  ok(res, "Service updated successfully", data);
});

const deleteService = catchAsync(async (req: Request, res: Response) => {
  const data = await ServiceServices.deleteService(req.params.id as string);
  ok(res, "Service deleted successfully", data);
});

export const ServiceControllers = {
  getPublishedServices,
  getAllServices,
  getServiceStats,
  getSingleService,
  createService,
  updateService,
  deleteService,
};
