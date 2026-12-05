// =====================================================================
//  HORAIRES DE PRIÈRE — c'est ici qu'on change les horaires.
//  ⚠️ Toute modification doit aussi être faite côté serveur, dans la
//  fonction SQL public.slot_start (voir supabase/schema.sql).
// =====================================================================

// Horaire normal : du lundi au vendredi, 22h00 → 01h00, 6 créneaux de 30 min
export const DEFAULT_SCHEDULE = { h: 22, mi: 0, len: 30, count: 6 };

// Périodes spéciales (dates incluses, lundi→vendredi seulement).
// Ajouter note: "..." pour afficher un bandeau d'information sous le titre (facultatif).
// Elles REMPLACENT l'horaire normal pendant ces jours-là.
export const SPECIAL_PERIODS = [
  { from: "2026-12-07", to: "2026-12-18", h: 12, mi: 30, len: 60, count: 1 },
];

const pad = (n) => String(n).padStart(2, "0");

export function scheduleFor(dateKey) {
  return SPECIAL_PERIODS.find((p) => dateKey >= p.from && dateKey <= p.to) || DEFAULT_SCHEDULE;
}

// Liste des créneaux d'un jour : [{ i, start (minutes depuis minuit), len }]
export function daySlots(dateKey) {
  const s = scheduleFor(dateKey);
  return Array.from({ length: s.count }, (_, i) => ({ i, start: s.h * 60 + s.mi + i * s.len, len: s.len }));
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
