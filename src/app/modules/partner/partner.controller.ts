import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { PartnerServices } from "./partner.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedPartners = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Partners retrieved successfully", await PartnerServices.getPublishedPartners());
});

const getAllPartners = catchAsync(async (req: Request, res: Response) => {
  const result = await PartnerServices.getAllPartners(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Partners retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getPartnerStats = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Partner stats retrieved successfully", await PartnerServices.getPartnerStats());
});

const getSinglePartner = catchAsync(async (req: Request, res: Response) => {
  const data = await PartnerServices.getSinglePartner(req.params.id as string);
  ok(res, "Partner retrieved successfully", data);
});

const createPartner = catchAsync(async (req: Request, res: Response) => {
  const data = await PartnerServices.createPartner(req.body, req.user.userId, req.file);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Partner created successfully", data });
});

const updatePartner = catchAsync(async (req: Request, res: Response) => {
  const data = await PartnerServices.updatePartner(req.params.id as string, req.body, req.user.userId, req.file);
  ok(res, "Partner updated successfully", data);
});

const deletePartner = catchAsync(async (req: Request, res: Response) => {
  const data = await PartnerServices.deletePartner(req.params.id as string);
  ok(res, "Partner deleted successfully", data);
});

export const PartnerControllers = {
  getPublishedPartners,
  getAllPartners,
  getPartnerStats,
  getSinglePartner,
  createPartner,
  updatePartner,
  deletePartner,
};
