import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { DownloadServices } from "./download.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedDownloads = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Downloads retrieved successfully", await DownloadServices.getPublishedDownloads());
});

const getAllDownloads = catchAsync(async (req: Request, res: Response) => {
  const result = await DownloadServices.getAllDownloads(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Downloads retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getDownloadStats = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Download stats retrieved successfully", await DownloadServices.getDownloadStats());
});

const getSingleDownload = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Download retrieved successfully", await DownloadServices.getSingleDownload(req.params.id as string));
});

const createDownload = catchAsync(async (req: Request, res: Response) => {
  const data = await DownloadServices.createDownload(req.body, req.user.userId, req.file);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Download created successfully", data });
});

const updateDownload = catchAsync(async (req: Request, res: Response) => {
  const data = await DownloadServices.updateDownload(req.params.id as string, req.body, req.user.userId, req.file);
  ok(res, "Download updated successfully", data);
});

const deleteDownload = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Download deleted successfully", await DownloadServices.deleteDownload(req.params.id as string));
});

export const DownloadControllers = {
  getPublishedDownloads,
  getAllDownloads,
  getDownloadStats,
  getSingleDownload,
  createDownload,
  updateDownload,
  deleteDownload,
};
