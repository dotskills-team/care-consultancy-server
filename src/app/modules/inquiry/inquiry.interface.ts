import { Types } from "mongoose";
import { INQUIRY_STATUSES } from "./inquiry.constants";

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export interface IInquiryNote {
  _id?: Types.ObjectId;
  text: string;
  author: Types.ObjectId; // ref User
  createdAt: Date;
}

export interface IInquiry {
  // Sent by the student
  name: string;
  phone: string;
  email: string;
  countries: string[]; // names as shown on the form, kept even if a country is later removed
  level: string;
  subject: string;
  education: string;
  english: string;
  intake: string;
  message: string;
  source: string; // path of the page the form was on
  consentAt: Date;
  // Managed by staff
  status: InquiryStatus;
  assignedTo: Types.ObjectId | null; // ref User
  notes: IInquiryNote[]; // append only
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
