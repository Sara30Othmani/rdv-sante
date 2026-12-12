import { isISODate } from "./appointments";

/**
 * Règles du dossier médical du patient — pures (sans base de données) pour
 * être testées. Mêmes règles que `validateRecord` dans l'app Flutter ;
 * le serveur fait foi.
 */

export const CHRONIC_MAX = 30;
export const SURGERIES_MAX = 30;
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export type Surgery = { id: string; name: string; date: string; notes: string };

export type PatientRecordInput = {
  firstName: string;
  lastName: string;
  birthDate: string;
  sex: "F" | "M" | "";
  phone: string;
  bloodGroup: string;
  heightCm: number | null;
  weightKg: number | null;
  hasChronic: boolean | null;
  chronicDiseases: string[];
  otherChronic: string;
  allergies: string;
  currentMedications: string;
  hadSurgeries: boolean | null;
  surgeries: Surgery[];
  familyHistory: string;
  smoker: "NO" | "YES" | "FORMER" | "";
  emergencyName: string;
  emergencyPhone: string;
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const bool = (v: unknown): boolean | null => (typeof v === "boolean" ? v : null);
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;

/**
 * Ne garde que les champs connus, nettoyés et tronqués : protège contre
 * l'injection de champs (ex. `userId`) dans le corps de la requête.
 */
export function sanitizeRecord(body: unknown): PatientRecordInput {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  const chronic = Array.isArray(b.chronicDiseases)
    ? [...new Set(b.chronicDiseases.map((c) => str(c, 60)).filter(Boolean))].slice(0, CHRONIC_MAX)
    : [];

  const surgeries: Surgery[] = Array.isArray(b.surgeries)
    ? b.surgeries.slice(0, SURGERIES_MAX).map((raw, i) => {
        const s = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
        return {
          id: str(s.id, 64) || `s${i + 1}`,
          name: str(s.name, 120),
          date: str(s.date, 10),
          notes: str(s.notes, 300),
        };
      })
    : [];

  const hasChronic = bool(b.hasChronic);
  const hadSurgeries = bool(b.hadSurgeries);

  return {
    firstName: str(b.firstName, 60),
    lastName: str(b.lastName, 60),
    birthDate: str(b.birthDate, 10),
    sex: oneOf(b.sex, ["F", "M", ""] as const, ""),
    phone: str(b.phone, 30),
    bloodGroup: oneOf(b.bloodGroup, [...BLOOD_GROUPS, ""] as const, ""),
    heightCm: num(b.heightCm),
    weightKg: num(b.weightKg),
    hasChronic,
    // « Non » efface la liste : pas de données contradictoires
    chronicDiseases: hasChronic === false ? [] : chronic,
    otherChronic: hasChronic === false ? "" : str(b.otherChronic, 300),
    allergies: str(b.allergies, 500),
    currentMedications: str(b.currentMedications, 500),
    hadSurgeries,
    surgeries: hadSurgeries === false ? [] : surgeries,
    familyHistory: str(b.familyHistory, 500),
    smoker: oneOf(b.smoker, ["NO", "YES", "FORMER", ""] as const, ""),
    emergencyName: str(b.emergencyName, 80),
    emergencyPhone: str(b.emergencyPhone, 30),
  };
}

/** Liste des maladies chroniques : liste cochée + « autres » (séparées par , ; ou retour ligne). */
export function allChronic(r: Pick<PatientRecordInput, "chronicDiseases" | "otherChronic">): string[] {
  const others = r.otherChronic.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
  return [...new Set([...r.chronicDiseases, ...others])];
}

/** Âge en années à la date `now` (null si date invalide ou future). */
export function ageAt(birthDate: string, now = new Date()): number | null {
  if (!isISODate(birthDate)) return null;
  const [y, m, d] = birthDate.split("-").map(Number);
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age < 0 ? null : age;
}

/** Messages d'erreur en français ; liste vide = dossier valide. */
export function validateRecord(r: PatientRecordInput, now = new Date()): string[] {
  const errors: string[] = [];
  const today = now.toISOString().slice(0, 10);

  if (!r.firstName) errors.push("Le prénom est obligatoire.");
  if (!r.lastName) errors.push("Le nom est obligatoire.");

  const birthOk = isISODate(r.birthDate);
  if (!birthOk) errors.push("La date de naissance est obligatoire.");
  else if (r.birthDate > today) errors.push("La date de naissance ne peut pas être dans le futur.");
  else if ((ageAt(r.birthDate, now) ?? 0) > 120) errors.push("La date de naissance semble incorrecte.");

  if (r.heightCm !== null && (r.heightCm < 30 || r.heightCm > 250))
    errors.push("La taille doit être entre 30 et 250 cm.");
  if (r.weightKg !== null && (r.weightKg < 1 || r.weightKg > 400))
    errors.push("Le poids doit être entre 1 et 400 kg.");

  if (r.hasChronic === true && allChronic(r).length === 0)
    errors.push("Indiquez au moins une maladie chronique (ou répondez « Non »).");

  if (r.hadSurgeries === true) {
    if (r.surgeries.length === 0) errors.push("Ajoutez au moins une opération (ou répondez « Non »).");
    for (const s of r.surgeries) {
      const label = s.name ? `L'opération « ${s.name} »` : "Une opération";
      if (!s.name) errors.push("Chaque opération doit avoir un nom.");
      if (!isISODate(s.date)) errors.push(`${label} : la date est obligatoire.`);
      else if (s.date > today) errors.push(`${label} : la date ne peut pas être dans le futur.`);
      else if (birthOk && s.date < r.birthDate)
        errors.push(`${label} : la date est antérieure à la naissance.`);
    }
  }
  return errors;
}

type StoredRecord = PatientRecordInput & { updatedAt?: Date | string };

/** Format renvoyé aux clients (web et Flutter) : sans `_id`, `userId` ni `__v`. */
export function toRecordDTO(r: StoredRecord) {
  return {
    firstName: r.firstName,
    lastName: r.lastName,
    birthDate: r.birthDate,
    age: ageAt(r.birthDate),
    sex: r.sex ?? "",
    phone: r.phone ?? "",
    bloodGroup: r.bloodGroup ?? "",
    heightCm: r.heightCm ?? null,
    weightKg: r.weightKg ?? null,
    hasChronic: r.hasChronic ?? null,
    chronicDiseases: r.chronicDiseases ?? [],
    otherChronic: r.otherChronic ?? "",
    allergies: r.allergies ?? "",
    currentMedications: r.currentMedications ?? "",
    hadSurgeries: r.hadSurgeries ?? null,
    surgeries: (r.surgeries ?? []).map((s) => ({ id: s.id, name: s.name, date: s.date, notes: s.notes ?? "" })),
    familyHistory: r.familyHistory ?? "",
    smoker: r.smoker ?? "",
    emergencyName: r.emergencyName ?? "",
    emergencyPhone: r.emergencyPhone ?? "",
    updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : "",
  };
}
