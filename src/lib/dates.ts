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
