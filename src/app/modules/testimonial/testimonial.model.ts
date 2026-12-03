import { model, Schema } from "mongoose";
import { ITestimonial } from "./testimonial.interface";

const testimonialSchema = new Schema<ITestimonial>(
  {
    // Not unique: two students can share a name
    name: { type: String, required: true, trim: true },
    course: { type: String, required: true, trim: true },
    quote: { type: String, required: true, trim: true },
    image: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

testimonialSchema.index({ isDeleted: 1, isPublished: 1, order: 1 });

export const Testimonial = model<ITestimonial>("Testimonial", testimonialSchema);
