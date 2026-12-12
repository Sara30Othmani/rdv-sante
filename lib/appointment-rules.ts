import type { AppointmentStatusCode } from "./appointments";

/**
 * Ce que le PATIENT peut faire selon l'état du rendez-vous :
 * - En attente : modifier et annuler
 * - Accepté    : annuler seulement (plus de modification)
 * - Refusé / Annulé / Terminé : rien
 */
export const patientCanEdit = (status: AppointmentStatusCode): boolean => status === "PENDING";

export const patientCanCancel = (status: AppointmentStatusCode): boolean =>
  status === "PENDING" || status === "ACCEPTED";
