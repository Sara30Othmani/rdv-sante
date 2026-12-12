/** Valeur posée à l'inscription tant que le médecin n'a pas renseigné sa spécialité. */
export const PLACEHOLDER_SPECIALTY = "À renseigner";

type Identity = { specialty?: string | null; licenseNumber?: string | null };

/**
 * Spécialité ET n° de licence renseignés → ils ne sont plus modifiables
 * (identité professionnelle : un changement passe par le support).
 */
export function isIdentityLocked(p: Identity): boolean {
  const specialty = (p.specialty ?? "").trim();
  const license = (p.licenseNumber ?? "").trim();
  return specialty !== "" && specialty !== PLACEHOLDER_SPECIALTY && license !== "";
}

/** La requête essaie-t-elle de changer la spécialité ou la licence ? */
export function identityChanged(p: Identity, specialty: string, licenseNumber: string): boolean {
  return (
    specialty.trim() !== (p.specialty ?? "").trim() ||
    licenseNumber.trim() !== (p.licenseNumber ?? "").trim()
  );
}
