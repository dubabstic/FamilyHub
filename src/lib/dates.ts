import { TZDate } from "@date-fns/tz";
import { differenceInMonths, format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

/** Affiche une date dans le fuseau du foyer, ex. « 22 décembre 2026 ». */
export function formatDate(date: Date, timezone: string): string {
  return format(new TZDate(date, timezone), "d MMMM yyyy", { locale: fr });
}

/**
 * Âge d'un enfant à partir de sa date de naissance (AAAA-MM-JJ), adapté aux 0-6 ans :
 * « 3 semaines », « 5 mois », « 2 ans et 3 mois ».
 */
export function formatAge(birthDate: string, today: Date = new Date()): string {
  const birth = parseISO(birthDate);
  if (Number.isNaN(birth.getTime()) || birth > today) return "";
  const months = differenceInMonths(today, birth);
  if (months < 1) {
    const weeks = Math.floor((today.getTime() - birth.getTime()) / (7 * 24 * 60 * 60 * 1000));
    return weeks <= 1 ? "moins de 2 semaines" : `${weeks} semaines`;
  }
  if (months < 24) return `${months} mois`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest === 0 ? `${years} ans` : `${years} ans et ${rest} mois`;
}

/** Date du jour (AAAA-MM-JJ) dans le fuseau du foyer. */
export function todayIn(timezone: string, now: Date = new Date()): string {
  return format(new TZDate(now, timezone), "yyyy-MM-dd");
}

/** Affiche une date AAAA-MM-JJ, ex. « 3 mars 2024 ». */
export function formatDay(day: string): string {
  return format(parseISO(day), "d MMMM yyyy", { locale: fr });
}

/** Convertit un jour (AAAA-MM-JJ) et une heure (HH:MM) exprimés dans le fuseau du foyer en instant UTC. */
export function zonedToUtc(day: string, time: string | null, timezone: string): Date {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const [h, mi] = time ? (time.split(":").map(Number) as [number, number]) : [0, 0];
  return new Date(new TZDate(y, m - 1, d, h, mi, 0, timezone).getTime());
}

/** Jour (AAAA-MM-JJ) et heure (HH:MM) d'un instant, dans le fuseau du foyer. */
export function utcToZoned(date: Date, timezone: string): { day: string; time: string } {
  const zoned = new TZDate(date, timezone);
  return { day: format(zoned, "yyyy-MM-dd"), time: format(zoned, "HH:mm") };
}

/** Ajoute des jours à une date AAAA-MM-JJ. */
export function addDaysTo(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Libellé d'un jour, ex. « samedi 20 décembre ». */
export function formatWeekday(day: string): string {
  return format(parseISO(day), "EEEE d MMMM", { locale: fr });
}

/** Lundi de la semaine contenant ce jour (AAAA-MM-JJ). */
export function mondayOf(day: string): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = dimanche
  return addDaysTo(day, weekday === 0 ? -6 : 1 - weekday);
}

/** Jour abrégé, ex. « lun. 17 ». */
export function formatShortDay(day: string): string {
  return format(parseISO(day), "EEE d", { locale: fr });
}

/** Mois abrégé, ex. « déc. ». */
export function formatShortMonth(day: string): string {
  return format(parseISO(day), "MMM", { locale: fr });
}

/** Échéance lisible : « Aujourd'hui », « Demain », « Hier », sinon « ven. 19 déc. ». */
export function formatRelativeDay(day: string, today: string): string {
  if (day === today) return "Aujourd'hui";
  if (day === addDaysTo(today, 1)) return "Demain";
  if (day === addDaysTo(today, -1)) return "Hier";
  return format(parseISO(day), "EEE d MMM", { locale: fr });
}

/** Mois et année, ex. « décembre 2026 ». */
export function formatMonth(day: string): string {
  return format(parseISO(day), "MMMM yyyy", { locale: fr });
}

/** Premier jour du mois situé `months` mois avant ou après celui de ce jour. */
export function firstOfMonth(day: string, months = 0): string {
  const [y, m] = day.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1 + months, 1)).toISOString().slice(0, 10);
}

/** Jours affichés pour un mois : semaines complètes, du lundi au dimanche. */
export function monthDays(day: string): string[] {
  const from = mondayOf(firstOfMonth(day));
  const next = firstOfMonth(day, 1);
  const days: string[] = [];
  for (let d = from; d < next || days.length % 7 !== 0; d = addDaysTo(d, 1)) days.push(d);
  return days;
}
