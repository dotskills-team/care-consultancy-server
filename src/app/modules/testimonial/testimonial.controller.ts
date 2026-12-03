import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { TestimonialServices } from "./testimonial.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedTestimonials = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Testimonials retrieved successfully", await TestimonialServices.getPublishedTestimonials());
});

const getAllTestimonials = catchAsync(async (req: Request, res: Response) => {
  const result = await TestimonialServices.getAllTestimonials(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Testimonials retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getTestimonialStats = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Testimonial stats retrieved successfully", await TestimonialServices.getTestimonialStats());
});

const getSingleTestimonial = catchAsync(async (req: Request, res: Response) => {
  const data = await TestimonialServices.getSingleTestimonial(req.params.id as string);
  ok(res, "Testimonial retrieved successfully", data);
});

const createTestimonial = catchAsync(async (req: Request, res: Response) => {
  const data = await TestimonialServices.createTestimonial(req.body, req.user.userId, req.file);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Testimonial created successfully", data });
});

const updateTestimonial = catchAsync(async (req: Request, res: Response) => {
  const data = await TestimonialServices.updateTestimonial(req.params.id as string, req.body, req.user.userId, req.file);
  ok(res, "Testimonial updated successfully", data);
});

const deleteTestimonial = catchAsync(async (req: Request, res: Response) => {
  const data = await TestimonialServices.deleteTestimonial(req.params.id as string);
  ok(res, "Testimonial deleted successfully", data);
});

export const TestimonialControllers = {
  getPublishedTestimonials,
  getAllTestimonials,
  getTestimonialStats,
  getSingleTestimonial,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
};
