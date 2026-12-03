import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { FaqServices } from "./faq.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedFaqs = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "FAQs retrieved successfully", await FaqServices.getPublishedFaqs());
});

const getAllFaqs = catchAsync(async (req: Request, res: Response) => {
  const result = await FaqServices.getAllFaqs(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "FAQs retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getFaqStats = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "FAQ stats retrieved successfully", await FaqServices.getFaqStats());
});

const getSingleFaq = catchAsync(async (req: Request, res: Response) => {
  ok(res, "FAQ retrieved successfully", await FaqServices.getSingleFaq(req.params.id as string));
});

const createFaq = catchAsync(async (req: Request, res: Response) => {
  const data = await FaqServices.createFaq(req.body);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "FAQ created successfully", data });
});

const updateFaq = catchAsync(async (req: Request, res: Response) => {
  ok(res, "FAQ updated successfully", await FaqServices.updateFaq(req.params.id as string, req.body));
});

const deleteFaq = catchAsync(async (req: Request, res: Response) => {
  ok(res, "FAQ deleted successfully", await FaqServices.deleteFaq(req.params.id as string));
});

export const FaqControllers = {
  getPublishedFaqs,
  getAllFaqs,
  getFaqStats,
  getSingleFaq,
  createFaq,
  updateFaq,
  deleteFaq,
};
