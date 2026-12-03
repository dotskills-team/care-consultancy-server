import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { ChatServices } from "./chat.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getStatus = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Chat status retrieved successfully", { enabled: ChatServices.isEnabled() });
});

const sendMessage = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Reply created successfully", await ChatServices.reply(req.body.messages));
});

export const ChatControllers = { getStatus, sendMessage };
