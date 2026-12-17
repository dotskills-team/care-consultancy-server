import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { CampaignServices } from "./campaign.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getActiveCampaign = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Campaign retrieved successfully", await CampaignServices.getActiveCampaign());
});

const getAllCampaigns = catchAsync(async (req: Request, res: Response) => {
  const result = await CampaignServices.getAllCampaigns(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Campaigns retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getCampaignStats = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Campaign stats retrieved successfully", await CampaignServices.getCampaignStats());
});

const getSingleCampaign = catchAsync(async (req: Request, res: Response) => {
  const data = await CampaignServices.getSingleCampaign(req.params.id as string);
  ok(res, "Campaign retrieved successfully", data);
});

const createCampaign = catchAsync(async (req: Request, res: Response) => {
  const data = await CampaignServices.createCampaign(req.body, req.user.userId, req.file);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Campaign created successfully", data });
});

const updateCampaign = catchAsync(async (req: Request, res: Response) => {
  const data = await CampaignServices.updateCampaign(req.params.id as string, req.body, req.user.userId, req.file);
  ok(res, "Campaign updated successfully", data);
});

const deleteCampaign = catchAsync(async (req: Request, res: Response) => {
  const data = await CampaignServices.deleteCampaign(req.params.id as string);
  ok(res, "Campaign deleted successfully", data);
});

export const CampaignControllers = {
  getActiveCampaign,
  getAllCampaigns,
  getCampaignStats,
  getSingleCampaign,
  createCampaign,
  updateCampaign,
  deleteCampaign,
};
