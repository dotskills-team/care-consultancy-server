import { Model, model, Schema } from "mongoose";
import { slugify } from "../../utils/slugify";
import { INTAKE_MONTHS, RESERVED_SLUGS, STUDY_LEVELS, UNIVERSITY_TYPES } from "./university.constants";
import { IUniversity } from "./university.interface";

const universitySchema = new Schema<IUniversity>(
  {
    name: { type: String, required: true, trim: true },
    // Generated from the name below and never changed, so published URLs keep working
    slug: { type: String, required: true, immutable: true },
    country: { type: Schema.Types.ObjectId, ref: "Country", required: true },
    city: { type: String, required: true, trim: true },
    type: { type: String, enum: UNIVERSITY_TYPES, required: true },
    intro: { type: String, trim: true, default: "" },
    website: { type: String, trim: true, default: "" },
    image: { type: String, trim: true, default: "" },
    levels: { type: [{ type: String, enum: STUDY_LEVELS }], default: [] },
    subjects: { type: [String], default: [] },
    ielts: { type: Number, default: null, min: 0, max: 9 },
    tuitionFee: { type: Number, default: null, min: 0 },
    feeNote: { type: String, trim: true, default: "" },
    intakes: { type: [{ type: String, enum: INTAKE_MONTHS }], default: [] },
    order: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

// Unique among live records only. Names may repeat in different countries; slugs may not.
const liveOnly = { unique: true, partialFilterExpression: { isDeleted: false } };
universitySchema.index({ slug: 1 }, liveOnly);
universitySchema.index({ name: 1, country: 1 }, { ...liveOnly, collation: { locale: "en", strength: 2 } });
universitySchema.index({ isDeleted: 1, isPublished: 1, country: 1, order: 1 });

// New documents only; any slug passed in is replaced. If the slug is reserved or used by
// a live university, a number is added: "name-2", "name-3", ...
universitySchema.pre("validate", async function () {
  if (!this.isNew || !this.name) return;

  const base = slugify(this.name);
  if (!base) {
    this.invalidate("name", "Name must contain English letters or numbers to make the page URL");
    return;
  }

  const universities = this.constructor as Model<IUniversity>;
  let slug = base;
  for (
    let n = 2;
    RESERVED_SLUGS.includes(slug) || (await universities.exists({ slug, isDeleted: false }));
    n++
  ) {
    slug = `${base}-${n}`;
  }
  this.slug = slug;
});

export const University = model<IUniversity>("University", universitySchema);
