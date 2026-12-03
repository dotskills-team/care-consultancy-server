import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { InquiryServices } from "./inquiry.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const submitInquiry = catchAsync(async (req: Request, res: Response) => {
  await InquiryServices.submitInquiry(req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Your inquiry has been received",
    data: null,
  });
});

const getAllInquiries = catchAsync(async (req: Request, res: Response) => {
  const result = await InquiryServices.getAllInquiries(req.query, req.user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Inquiries retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getInquiryStats = catchAsync(async (req: Request, res: Response) => {
  const data = await InquiryServices.getInquiryStats(req.user.userId);
  ok(res, "Inquiry stats retrieved successfully", data);
});

const getDashboard = catchAsync(async (req: Request, res: Response) => {
  const data = await InquiryServices.getDashboard(req.query);
  ok(res, "Inquiry dashboard retrieved successfully", data);
});

const exportInquiries = catchAsync(async (req: Request, res: Response) => {
  const data = await InquiryServices.exportInquiries(req.query, req.user.userId);
  res.setHeader("Cache-Control", "no-store"); // personal data
  ok(res, "Inquiries exported successfully", data);
});

const getAssignees = catchAsync(async (_req: Request, res: Response) => {
  const data = await InquiryServices.getAssignees();
  ok(res, "Counsellors retrieved successfully", data);
});

const getSingleInquiry = catchAsync(async (req: Request, res: Response) => {
  const data = await InquiryServices.getSingleInquiry(req.params.id as string);
  ok(res, "Inquiry retrieved successfully", data);
});

const updateStatus = catchAsync(async (req: Request, res: Response) => {
  const data = await InquiryServices.updateStatus(req.params.id as string, req.body.status);
  ok(res, "Inquiry updated successfully", data);
});

const assignInquiry = catchAsync(async (req: Request, res: Response) => {
  const data = await InquiryServices.assignInquiry(req.params.id as string, req.body.assignedTo);
  ok(res, "Inquiry assigned successfully", data);
});

const addNote = catchAsync(async (req: Request, res: Response) => {
  const data = await InquiryServices.addNote(req.params.id as string, req.body.text, req.user.userId);
  ok(res, "Note added successfully", data);
});

const deleteInquiry = catchAsync(async (req: Request, res: Response) => {
  await InquiryServices.deleteInquiry(req.params.id as string);
  ok(res, "Inquiry deleted successfully", null);
});

export const InquiryControllers = {
  submitInquiry,
  getAllInquiries,
  getInquiryStats,
  getDashboard,
  exportInquiries,
  getAssignees,
  getSingleInquiry,
  updateStatus,
  assignInquiry,
  addNote,
  deleteInquiry,
};
