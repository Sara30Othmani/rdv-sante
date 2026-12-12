import PatientRecord from "@/models/PatientRecord";
import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import { fail, json, serverError } from "@/lib/http";
import { sanitizeRecord, toRecordDTO, validateRecord } from "@/lib/patient-record";

/** Patient : lire son propre dossier médical (404 s'il n'est pas encore rempli). */
export async function GET(req: Request) {
  const auth = await requireUser(req, ["PATIENT"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    // L'identité vient du jeton : un patient ne peut lire que SON dossier.
    const record = await PatientRecord.findOne({ userId: auth.user.id }).lean();
    if (!record) return fail(404, "Dossier médical non renseigné.");
    return json({ record: toRecordDTO(record as never) });
  } catch (e) {
    return serverError(e);
  }
}

/** Patient : créer ou remplacer son dossier médical. */
export async function PUT(req: Request) {
  const auth = await requireUser(req, ["PATIENT"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return fail(400, "Requête invalide.");

    const data = sanitizeRecord(body);
    const errors = validateRecord(data);
    if (errors.length > 0) return fail(400, errors.join("\n"));

    await connectDB();
    const record = await PatientRecord.findOneAndUpdate(
      { userId: auth.user.id },
      { $set: { ...data, userId: auth.user.id } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ).lean();

    return json({ record: toRecordDTO(record as never) });
  } catch (e) {
    return serverError(e);
  }
}
