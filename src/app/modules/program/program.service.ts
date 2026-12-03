import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { programSearchableFields, PUBLIC_PROGRAM_PROJECTION } from "./program.constants";
import { IProgram } from "./program.interface";
import { Program } from "./program.model";

// Checked here for a readable message; the partial unique index is the real guarantee
const assertNameAvailable = async (name: string, kind: IProgram["kind"], excludeId?: string) => {
  const sameName = await Program.findOne({
    name,
    kind,
    isDeleted: false,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).collation({ locale: "en", strength: 2 });
  if (sameName) {
    const label = kind === "level" ? "study level" : "subject category";
    throw new AppError(httpStatus.CONFLICT, `A ${label} with this name already exists`);
  }
};

// Each kind uses only some of the fields; the others are kept empty
export const forKind = (payload: Partial<IProgram>, kind: IProgram["kind"]): Partial<IProgram> =>
  kind === "level" ? { ...payload, icon: "" } : { ...payload, description: "", subjects: [] };

// ---- Public: published, non-deleted records only ----

const getPublishedPrograms = async () =>
  // A short list that the page splits by kind, so it is not paginated
  Program.find({ isDeleted: false, isPublished: true })
    .select(PUBLIC_PROGRAM_PROJECTION)
    .sort({ kind: 1, order: 1, name: 1 });

// ---- Admin ----

const getAllPrograms = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(Program.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(programSearchableFields)
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getProgramStats = async () => {
  const live = { isDeleted: false };
  const [total, published, levels, subjectCategories, missingDetails] = await Promise.all([
    Program.countDocuments(live),
    Program.countDocuments({ ...live, isPublished: true }),
    Program.countDocuments({ ...live, kind: "level" }),
    Program.countDocuments({ ...live, kind: "subject" }),
    // A card on the website would look unfinished ($in null also matches a missing field)
    Program.countDocuments({
      ...live,
      $or: [
        { kind: "level", description: { $in: ["", null] } },
        { kind: "level", "subjects.0": { $exists: false } },
        { kind: "subject", icon: { $in: ["", null] } },
      ],
    }),
  ]);
  return { total, published, draft: total - published, levels, subjectCategories, missingDetails };
};

const getSingleProgram = async (id: string) => {
  const program = await Program.findOne({ _id: id, isDeleted: false });
  if (!program) throw new AppError(httpStatus.NOT_FOUND, "Program not found");
  return program;
};

const createProgram = async (payload: Partial<IProgram>) => {
  const kind = payload.kind as IProgram["kind"];
  await assertNameAvailable(payload.name as string, kind);

  // Without a position, the new record goes to the end of its section
  let order = payload.order;
  if (order === undefined) {
    const last = await Program.findOne({ kind, isDeleted: false }).sort({ order: -1 }).select("order");
    order = (last?.order ?? 0) + 1;
  }

  const program = await Program.create({ ...forKind(payload, kind), order });
  await revalidateFrontend(["programs"]);
  return program;
};

const updateProgram = async (id: string, payload: Partial<IProgram>) => {
  const existing = await getSingleProgram(id);
  if (payload.name) await assertNameAvailable(payload.name, existing.kind, id);

  const program = await Program.findOneAndUpdate(
    { _id: id, isDeleted: false },
    forKind(payload, existing.kind),
    { new: true, runValidators: true },
  );
  if (!program) throw new AppError(httpStatus.NOT_FOUND, "Program not found");
  await revalidateFrontend(["programs"]);
  return program;
};

const deleteProgram = async (id: string) => {
  const program = await Program.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!program) throw new AppError(httpStatus.NOT_FOUND, "Program not found");
  await revalidateFrontend(["programs"]);
  return program;
};

export const ProgramServices = {
  getPublishedPrograms,
  getAllPrograms,
  getProgramStats,
  getSingleProgram,
  createProgram,
  updateProgram,
  deleteProgram,
};
