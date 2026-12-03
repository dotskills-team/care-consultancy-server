import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { MediaServices } from "./media.service";

const uploadMedia = catchAsync(async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  const data = await MediaServices.uploadMedia(files, req.body, req.user.userId);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Files uploaded successfully",
    data,
  });
});

const getAllMedia = catchAsync(async (req: Request, res: Response) => {
  const result = await MediaServices.getAllMedia(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Media retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getMediaStats = catchAsync(async (_req: Request, res: Response) => {
  const data = await MediaServices.getMediaStats();
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message: "Media stats retrieved successfully", data });
});

const getSingleMedia = catchAsync(async (req: Request, res: Response) => {
  const data = await MediaServices.getSingleMedia(req.params.id as string);
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message: "Media retrieved successfully", data });
});

const updateMedia = catchAsync(async (req: Request, res: Response) => {
  const data = await MediaServices.updateMedia(req.params.id as string, req.body);
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message: "Media updated successfully", data });
});

const deleteMedia = catchAsync(async (req: Request, res: Response) => {
  const data = await MediaServices.deleteMedia(req.params.id as string);
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message: "Media deleted successfully", data });
});

export const MediaControllers = {
  uploadMedia,
  getAllMedia,
  getMediaStats,
  getSingleMedia,
  updateMedia,
  deleteMedia,
};
