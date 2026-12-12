import { describe, expect, it } from "vitest";
import { patientCanCancel, patientCanEdit } from "./appointment-rules";
import { isMeetUrl, isMode } from "./appointments";

describe("droits du patient selon le statut", () => {
  it("en attente : modifier et annuler", () => {
    expect(patientCanEdit("PENDING")).toBe(true);
    expect(patientCanCancel("PENDING")).toBe(true);
  });
  it("accepté : annuler seulement", () => {
    expect(patientCanEdit("ACCEPTED")).toBe(false);
    expect(patientCanCancel("ACCEPTED")).toBe(true);
  });
  it("refusé, annulé, terminé : rien", () => {
    for (const s of ["REFUSED", "CANCELLED", "DONE"] as const) {
      expect(patientCanEdit(s)).toBe(false);
      expect(patientCanCancel(s)).toBe(false);
    }
  });
});

describe("visioconférence", () => {
  it("types de rendez-vous", () => {
    expect(isMode("ON_SITE")).toBe(true);
    expect(isMode("VIDEO")).toBe(true);
    expect(isMode("PHONE")).toBe(false);
  });
  it("liens Google Meet valides", () => {
    expect(isMeetUrl("https://meet.google.com/abc-defg-hij")).toBe(true);
    expect(isMeetUrl("https://meet.google.com/abc-defg-hij?authuser=0")).toBe(true);
    expect(isMeetUrl("https://meet.google.com/lookup/abc123")).toBe(true);
  });
  it("refuse les autres liens", () => {
    expect(isMeetUrl("http://meet.google.com/abc-defg-hij")).toBe(false);
    expect(isMeetUrl("https://evil.com/meet.google.com/abc-defg-hij")).toBe(false);
    expect(isMeetUrl("https://meet.google.com.evil.com/abc-defg-hij")).toBe(false);
    expect(isMeetUrl("https://zoom.us/j/123")).toBe(false);
    expect(isMeetUrl("")).toBe(false);
  });
});
