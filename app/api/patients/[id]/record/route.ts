import { Types } from "mongoose";
import Appointment from "@/models/Appointment";
import PatientRecord from "@/models/PatientRecord";
import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import { fail, json, serverError } from "@/lib/http";
import { toRecordDTO } from "@/lib/patient-record";

/**
 * Médecin : lire le dossier d'un patient.
 * Accès limité aux médecins qui ont avec ce patient un rendez-vous en attente,
 * accepté ou terminé (le patient a choisi ce médecin ; un rendez-vous refusé
 * ou annulé ne donne aucun accès — données de santé, secret médical).
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser(req, ["DOCTOR"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) return fail(404, "Patient introuvable.");

    await connectDB();
    const hasRelation = await Appointment.exists({
      doctorId: auth.user.id,
      patientId: id,
      status: { $in: ["PENDING", "ACCEPTED", "DONE"] },
    });
    if (!hasRelation)
      return fail(403, "Vous n'avez pas accès au dossier de ce patient.");

    const record = await PatientRecord.findOne({ userId: id }).lean();
    if (!record) return fail(404, "Ce patient n'a pas encore rempli son dossier médical.");
    return json({ record: toRecordDTO(record as never) });
  } catch (e) {
    return serverError(e);
  }
}
