import { describe, expect, it } from "vitest";
import { identityChanged, isIdentityLocked } from "./doctor-profile";

describe("identité du médecin", () => {
  it("verrouillée quand spécialité et licence sont renseignées", () => {
    expect(isIdentityLocked({ specialty: "Cardiologie", licenseNumber: "TN-123" })).toBe(true);
  });

  it("pas verrouillée si l'un des deux manque", () => {
    expect(isIdentityLocked({ specialty: "Cardiologie", licenseNumber: "" })).toBe(false);
    expect(isIdentityLocked({ specialty: "Cardiologie" })).toBe(false);
    expect(isIdentityLocked({ specialty: "", licenseNumber: "TN-123" })).toBe(false);
  });

  it("la valeur par défaut « À renseigner » ne compte pas comme renseignée", () => {
    expect(isIdentityLocked({ specialty: "À renseigner", licenseNumber: "TN-123" })).toBe(false);
  });

  it("détecte un changement (espaces ignorés)", () => {
    const p = { specialty: "Cardiologie", licenseNumber: "TN-123" };
    expect(identityChanged(p, " Cardiologie ", "TN-123")).toBe(false);
    expect(identityChanged(p, "Dermatologie", "TN-123")).toBe(true);
    expect(identityChanged(p, "Cardiologie", "TN-999")).toBe(true);
  });
});
