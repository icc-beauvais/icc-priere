// =====================================================================
//  HORAIRES DE PRIÈRE — c'est ici qu'on change les horaires.
//  ⚠️ Toute modification doit aussi être faite côté serveur, dans la
//  fonction SQL public.slot_start (voir supabase/schema.sql).
// =====================================================================

// Horaire normal : du lundi au dimanche, 22h00 → 05h30, 7 créneaux de 60 min et un dernier de 30 min
// h, mi = heure de début · len = durée d'un créneau (min) · count = nombre de créneaux
// lastLen = durée du dernier créneau, s'il est différent des autres (facultatif)
export const DEFAULT_SCHEDULE = { h: 22, mi: 0, len: 60, count: 8, lastLen: 30 };

// Périodes spéciales (dates incluses).
// Ajouter note: "..." pour afficher un bandeau d'information sous le titre (facultatif).
// Elles REMPLACENT l'horaire normal pendant ces jours-là.
export const SPECIAL_PERIODS = [
  // Période passée : à garder pour que l'Espace responsable affiche les bonnes heures dans « Passés »
  { from: "2026-12-07", to: "2026-12-18", h: 12, mi: 30, len: 60, count: 1 },
];

// Jours ouverts à la réservation (dates incluses). Seuls ces jours sont affichés.
// Une fois la dernière date passée, l'affichage normal reprend (les 10 prochains jours).
// Mettre null pour revenir tout de suite à l'affichage normal.
export const OPEN_PERIOD = { from: "2027-01-04", to: "2027-01-10" };
export function isOpenDay(dateKey, todayKey) {
  return !OPEN_PERIOD || todayKey > OPEN_PERIOD.to || (dateKey >= OPEN_PERIOD.from && dateKey <= OPEN_PERIOD.to);
}

const pad = (n) => String(n).padStart(2, "0");

export function scheduleFor(dateKey) {
  return SPECIAL_PERIODS.find((p) => dateKey >= p.from && dateKey <= p.to) || DEFAULT_SCHEDULE;
}

// Liste des créneaux d'un jour : [{ i, start (minutes depuis minuit), len }]
export function daySlots(dateKey) {
  const s = scheduleFor(dateKey);
  return Array.from({ length: s.count }, (_, i) => ({ i, start: s.h * 60 + s.mi + i * s.len, len: i === s.count - 1 ? s.lastLen || s.len : s.len }));
}

export function slotLabel(dateKey, i) {
  const s = daySlots(dateKey)[i];
  if (!s) return "";
  const f = (x) => `${pad(Math.floor(x / 60) % 24)}h${pad(x % 60)}`;
  return `${f(s.start)} – ${f(s.start + s.len)}`;
}

// Notes des périodes spéciales encore à venir ou en cours
export function activeNotes(todayKey) {
  return SPECIAL_PERIODS.filter((p) => p.note && todayKey <= p.to).map((p) => p.note);
}
