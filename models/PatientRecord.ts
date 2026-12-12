import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const surgerySchema = new Schema(
  {
    id: { type: String, required: true }, // UUID créé par l'app (clé stable)
    name: { type: String, required: true, maxlength: 120 },
    date: { type: String, required: true }, // AAAA-MM-JJ
    notes: { type: String, default: "", maxlength: 300 },
  },
  { _id: false }
);

/** Dossier médical : un seul par patient, rempli par le patient lui-même. */
const schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    firstName: { type: String, required: true, maxlength: 60 },
    lastName: { type: String, required: true, maxlength: 60 },
    birthDate: { type: String, required: true }, // AAAA-MM-JJ (l'âge est calculé, jamais stocké)
    sex: { type: String, enum: ["F", "M", ""], default: "" },
    phone: { type: String, default: "", maxlength: 30 },
    bloodGroup: { type: String, enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", ""], default: "" },
    heightCm: Number,
    weightKg: Number,
    // null = le patient n'a pas encore répondu à la question
    hasChronic: { type: Boolean, default: null },
    chronicDiseases: { type: [String], default: [] },
    otherChronic: { type: String, default: "", maxlength: 300 },
    allergies: { type: String, default: "", maxlength: 500 },
    currentMedications: { type: String, default: "", maxlength: 500 },
    hadSurgeries: { type: Boolean, default: null },
    surgeries: { type: [surgerySchema], default: [] },
    familyHistory: { type: String, default: "", maxlength: 500 },
    smoker: { type: String, enum: ["NO", "YES", "FORMER", ""], default: "" },
    emergencyName: { type: String, default: "", maxlength: 80 },
    emergencyPhone: { type: String, default: "", maxlength: 30 },
  },
  { timestamps: true }
);

export type PatientRecordDoc = InferSchemaType<typeof schema>;
export default (models.PatientRecord as Model<PatientRecordDoc>) ||
  model<PatientRecordDoc>("PatientRecord", schema);
