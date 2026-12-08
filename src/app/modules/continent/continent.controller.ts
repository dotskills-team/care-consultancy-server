import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { ContinentServices } from "./continent.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getContinents = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Continents retrieved successfully", await ContinentServices.getContinents());
});

const getAdminContinents = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Continents retrieved successfully", await ContinentServices.getAdminContinents());
});

const createContinent = catchAsync(async (req: Request, res: Response) => {
  const data = await ContinentServices.createContinent(req.body);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Continent created successfully", data });
});

const updateContinent = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Continent updated successfully", await ContinentServices.updateContinent(req.params.id as string, req.body));
});

const deleteContinent = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Continent deleted successfully", await ContinentServices.deleteContinent(req.params.id as string));
});

export const ContinentControllers = {
  getContinents,
  getAdminContinents,
  createContinent,
  updateContinent,
  deleteContinent,
};
