import { Model, model, Schema } from "mongoose";
import { slugify } from "../../utils/slugify";
import { RESERVED_SLUGS } from "./country.constants";
import { ICountry } from "./country.interface";

const countrySchema = new Schema<ICountry>(
  {
    name: { type: String, required: true, trim: true },
    // Generated from the name below and never changed, so published URLs keep working
    slug: { type: String, required: true, immutable: true },
    code: { type: String, required: true, trim: true, lowercase: true },
    // Slug of a live Continent (checked by the service); "" = not set yet
    continent: { type: String, trim: true, default: "" },
    intro: { type: String, required: true, trim: true },
    image: { type: String, trim: true, default: "" },
    tuition: { type: String, trim: true, default: "" },
    visa: { type: String, trim: true, default: "" },
    workRules: { type: String, trim: true, default: "" },
    intakes: { type: [String], default: [] },
    highlights: { type: [String], default: [] },
    order: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

// Unique among live records only, so a deleted country's name and slug can be reused
const liveOnly = { unique: true, partialFilterExpression: { isDeleted: false } };
countrySchema.index({ slug: 1 }, liveOnly);
countrySchema.index({ name: 1 }, { ...liveOnly, collation: { locale: "en", strength: 2 } });
countrySchema.index({ isDeleted: 1, isPublished: 1, order: 1 });

// New documents only; any slug passed in is replaced. If the slug is reserved or used by
// a live country, a number is added: "name-2", "name-3", ...
countrySchema.pre("validate", async function () {
  if (!this.isNew || !this.name) return;

  const base = slugify(this.name);
  if (!base) {
    this.invalidate("name", "Name must contain English letters or numbers to make the page URL");
    return;
  }

  const countries = this.constructor as Model<ICountry>;
  let slug = base;
  for (
    let n = 2;
    RESERVED_SLUGS.includes(slug) || (await countries.exists({ slug, isDeleted: false }));
    n++
  ) {
    slug = `${base}-${n}`;
  }
  this.slug = slug;
});

export const Country = model<ICountry>("Country", countrySchema);
