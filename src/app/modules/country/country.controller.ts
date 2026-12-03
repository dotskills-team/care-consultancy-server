import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { CountryServices } from "./country.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedCountries = catchAsync(async (req: Request, res: Response) => {
  const data = await CountryServices.getPublishedCountries(req.query as Record<string, string>);
  ok(res, "Countries retrieved successfully", data);
});

const getPublishedCountryBySlug = catchAsync(async (req: Request, res: Response) => {
  const data = await CountryServices.getPublishedCountryBySlug(req.params.slug as string);
  ok(res, "Country retrieved successfully", data);
});

const getAllCountries = catchAsync(async (req: Request, res: Response) => {
  const result = await CountryServices.getAllCountries(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Countries retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getCountryStats = catchAsync(async (_req: Request, res: Response) => {
  const data = await CountryServices.getCountryStats();
  ok(res, "Country stats retrieved successfully", data);
});

const getSingleCountry = catchAsync(async (req: Request, res: Response) => {
  const data = await CountryServices.getSingleCountry(req.params.id as string);
  ok(res, "Country retrieved successfully", data);
});

const createCountry = catchAsync(async (req: Request, res: Response) => {
  const data = await CountryServices.createCountry(req.body, req.user.userId, req.file);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Country created successfully",
    data,
  });
});

const updateCountry = catchAsync(async (req: Request, res: Response) => {
  const data = await CountryServices.updateCountry(req.params.id as string, req.body, req.user.userId, req.file);
  ok(res, "Country updated successfully", data);
});

const deleteCountry = catchAsync(async (req: Request, res: Response) => {
  const data = await CountryServices.deleteCountry(req.params.id as string);
  ok(res, "Country deleted successfully", data);
});

export const CountryControllers = {
  getPublishedCountries,
  getPublishedCountryBySlug,
  getAllCountries,
  getCountryStats,
  getSingleCountry,
  createCountry,
  updateCountry,
  deleteCountry,
};
