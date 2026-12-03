import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { TeamMemberServices } from "./teamMember.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedTeamMembers = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Team members retrieved successfully", await TeamMemberServices.getPublishedTeamMembers());
});

const getAllTeamMembers = catchAsync(async (req: Request, res: Response) => {
  const result = await TeamMemberServices.getAllTeamMembers(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Team members retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getTeamMemberStats = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Team stats retrieved successfully", await TeamMemberServices.getTeamMemberStats());
});

const getSingleTeamMember = catchAsync(async (req: Request, res: Response) => {
  const data = await TeamMemberServices.getSingleTeamMember(req.params.id as string);
  ok(res, "Team member retrieved successfully", data);
});

const createTeamMember = catchAsync(async (req: Request, res: Response) => {
  const data = await TeamMemberServices.createTeamMember(req.body, req.user.userId, req.file);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Team member created successfully", data });
});

const updateTeamMember = catchAsync(async (req: Request, res: Response) => {
  const data = await TeamMemberServices.updateTeamMember(req.params.id as string, req.body, req.user.userId, req.file);
  ok(res, "Team member updated successfully", data);
});

const deleteTeamMember = catchAsync(async (req: Request, res: Response) => {
  const data = await TeamMemberServices.deleteTeamMember(req.params.id as string);
  ok(res, "Team member deleted successfully", data);
});

export const TeamMemberControllers = {
  getPublishedTeamMembers,
  getAllTeamMembers,
  getTeamMemberStats,
  getSingleTeamMember,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
};
