import { describe, expect, it } from "vitest";
import { ageAt, allChronic, sanitizeRecord, toRecordDTO, validateRecord } from "./patient-record";

const NOW = new Date("2026-12-12T10:00:00Z");
const base = { firstName: "Sara", lastName: "Othmani", birthDate: "1995-06-15" };
const make = (extra: Record<string, unknown> = {}) => sanitizeRecord({ ...base, ...extra });

describe("sanitizeRecord", () => {
  it("ne garde que les champs connus (pas de userId injecté)", () => {
    const r = sanitizeRecord({ ...base, userId: "x", role: "DOCTOR", _id: "y" }) as Record<string, unknown>;
    expect(r.userId).toBeUndefined();
    expect(r.role).toBeUndefined();
    expect(r._id).toBeUndefined();
  });

  it("nettoie et tronque les textes", () => {
    const r = sanitizeRecord({ ...base, firstName: "  Sara  ", allergies: "x".repeat(900) });
    expect(r.firstName).toBe("Sara");
    expect(r.allergies).toHaveLength(500);
  });

  it("« Non » aux maladies / opérations efface les listes", () => {
    const r = make({
      hasChronic: false, chronicDiseases: ["Diabète"], otherChronic: "Lupus",
      hadSurgeries: false, surgeries: [{ name: "A", date: "2010-01-01" }],
    });
    expect(r.chronicDiseases).toEqual([]);
    expect(r.otherChronic).toBe("");
    expect(r.surgeries).toEqual([]);
  });

  it("rejette les valeurs hors liste (sexe, groupe sanguin)", () => {
    const r = make({ sex: "X", bloodGroup: "Z+", smoker: "MAYBE" });
    expect([r.sex, r.bloodGroup, r.smoker]).toEqual(["", "", ""]);
  });
});

describe("validateRecord", () => {
  it("accepte un dossier minimal", () => expect(validateRecord(make(), NOW)).toEqual([]));

  it("exige prénom, nom et date de naissance", () => {
    expect(validateRecord(sanitizeRecord({}), NOW)).toHaveLength(3);
  });

  it("refuse une naissance dans le futur", () => {
    expect(validateRecord(make({ birthDate: "2030-01-01" }), NOW)).toHaveLength(1);
  });

  it("maladies chroniques : « Oui » exige au moins une maladie", () => {
    expect(validateRecord(make({ hasChronic: true }), NOW)).toHaveLength(1);
    expect(validateRecord(make({ hasChronic: true, chronicDiseases: ["Asthme"] }), NOW)).toEqual([]);
    expect(validateRecord(make({ hasChronic: true, otherChronic: "Crohn" }), NOW)).toEqual([]);
  });

  it("opérations : nom et date obligatoires, date cohérente", () => {
    const ops = (surgeries: unknown[]) => make({ hadSurgeries: true, surgeries });
    expect(validateRecord(make({ hadSurgeries: true }), NOW)).toHaveLength(1);
    expect(validateRecord(ops([{ name: "Appendicite" }]), NOW)).toHaveLength(1); // pas de date
    expect(validateRecord(ops([{ name: "Appendicite", date: "2030-01-01" }]), NOW)).toHaveLength(1); // futur
    expect(validateRecord(ops([{ name: "Appendicite", date: "1990-01-01" }]), NOW)).toHaveLength(1); // avant naissance
    expect(validateRecord(ops([{ name: "Appendicite", date: "2010-03-02" }]), NOW)).toEqual([]);
  });

  it("taille et poids plausibles", () => {
    expect(validateRecord(make({ heightCm: 10 }), NOW)).toHaveLength(1);
    expect(validateRecord(make({ weightKg: 900 }), NOW)).toHaveLength(1);
    expect(validateRecord(make({ heightCm: 170, weightKg: 65 }), NOW)).toEqual([]);
  });
});

describe("outils", () => {
  it("calcule l'âge", () => {
    expect(ageAt("1995-06-15", NOW)).toBe(31);
    expect(ageAt("1995-12-13", NOW)).toBe(30); // anniversaire demain
    expect(ageAt("2030-01-01", NOW)).toBeNull();
    expect(ageAt("pas-une-date", NOW)).toBeNull();
  });

  it("fusionne maladies cochées et « autres » sans doublon", () => {
    expect(allChronic({ chronicDiseases: ["Asthme"], otherChronic: "Lupus; Asthme,\nCrohn" }))
      .toEqual(["Asthme", "Lupus", "Crohn"]);
  });

  it("le DTO n'expose ni _id ni userId", () => {
    const dto = toRecordDTO({ ...make(), updatedAt: new Date("2026-01-01") } as never) as Record<string, unknown>;
    expect(dto.userId).toBeUndefined();
    expect(dto._id).toBeUndefined();
    expect(dto.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });
});
