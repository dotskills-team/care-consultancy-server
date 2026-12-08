import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { LeaderMessageServices } from "./leaderMessage.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedLeaderMessages = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Messages retrieved successfully", await LeaderMessageServices.getPublishedLeaderMessages());
});

const getAllLeaderMessages = catchAsync(async (req: Request, res: Response) => {
  const result = await LeaderMessageServices.getAllLeaderMessages(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Messages retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getLeaderMessageStats = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Message stats retrieved successfully", await LeaderMessageServices.getLeaderMessageStats());
});

const getSingleLeaderMessage = catchAsync(async (req: Request, res: Response) => {
  const data = await LeaderMessageServices.getSingleLeaderMessage(req.params.id as string);
  ok(res, "Message retrieved successfully", data);
});

const createLeaderMessage = catchAsync(async (req: Request, res: Response) => {
  const data = await LeaderMessageServices.createLeaderMessage(req.body, req.user.userId, req.file);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Message created successfully", data });
});

const updateLeaderMessage = catchAsync(async (req: Request, res: Response) => {
  const data = await LeaderMessageServices.updateLeaderMessage(req.params.id as string, req.body, req.user.userId, req.file);
  ok(res, "Message updated successfully", data);
});

const deleteLeaderMessage = catchAsync(async (req: Request, res: Response) => {
  const data = await LeaderMessageServices.deleteLeaderMessage(req.params.id as string);
  ok(res, "Message deleted successfully", data);
});

export const LeaderMessageControllers = {
  getPublishedLeaderMessages,
  getAllLeaderMessages,
  getLeaderMessageStats,
  getSingleLeaderMessage,
  createLeaderMessage,
  updateLeaderMessage,
  deleteLeaderMessage,
};
