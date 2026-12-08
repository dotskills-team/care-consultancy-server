import { Model, model, Schema } from "mongoose";
import { slugify } from "../../utils/slugify";
import { RESERVED_CONTINENT_SLUGS } from "./continent.constants";
import { IContinent } from "./continent.interface";

const continentSchema = new Schema<IContinent>(
  {
    name: { type: String, required: true, trim: true },
    // Generated from the name and never changed: countries store it, and it is in URLs
    slug: { type: String, required: true, immutable: true },
    emoji: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

// Unique among live records only, so a deleted continent's name and slug can be reused
const liveOnly = { unique: true, partialFilterExpression: { isDeleted: false } };
continentSchema.index({ slug: 1 }, liveOnly);
continentSchema.index({ name: 1 }, { ...liveOnly, collation: { locale: "en", strength: 2 } });

// Same as countries: new documents only, "-2", "-3" added on collisions
continentSchema.pre("validate", async function () {
  if (!this.isNew || !this.name) return;

  const base = slugify(this.name);
  if (!base) {
    this.invalidate("name", "Name must contain English letters or numbers");
    return;
  }

  const continents = this.constructor as Model<IContinent>;
  let slug = base;
  for (
    let n = 2;
    RESERVED_CONTINENT_SLUGS.includes(slug) || (await continents.exists({ slug, isDeleted: false }));
    n++
  ) {
    slug = `${base}-${n}`;
  }
  this.slug = slug;
});

export const Continent = model<IContinent>("Continent", continentSchema);
