import { describe, expect, it } from "vitest";
import { addDaysTo, firstOfMonth, mondayOf, monthDays, utcToZoned, zonedToUtc } from "@/lib/dates";

describe("fuseaux horaires et heure d'été", () => {
  it("14h30 à Paris en hiver = 13h30 UTC ; en été = 12h30 UTC", () => {
    expect(zonedToUtc("2026-12-20", "14:30", "Europe/Paris").toISOString()).toBe("2026-12-20T13:30:00.000Z");
    expect(zonedToUtc("2026-07-14", "14:30", "Europe/Paris").toISOString()).toBe("2026-07-14T12:30:00.000Z");
  });

  it("aller-retour stable autour du passage à l'heure d'été (29 mars 2026)", () => {
    for (const [day, time] of [
      ["2026-03-28", "10:00"],
      ["2026-03-29", "01:30"],
      ["2026-03-29", "10:00"],
      ["2026-10-25", "10:00"],
    ] as const) {
      expect(utcToZoned(zonedToUtc(day, time, "Europe/Brussels"), "Europe/Brussels")).toEqual({ day, time });
    }
  });

  it("minuit du foyer pour un événement « journée entière »", () => {
    expect(zonedToUtc("2026-12-24", null, "Europe/Paris").toISOString()).toBe("2026-12-23T23:00:00.000Z");
  });

  it("addDaysTo et mondayOf traversent mois et années", () => {
    expect(addDaysTo("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDaysTo("2026-03-01", -1)).toBe("2026-02-28");
    expect(mondayOf("2026-12-15")).toBe("2026-12-14");
    expect(mondayOf("2026-12-20")).toBe("2026-12-14");
    expect(mondayOf("2026-12-14")).toBe("2026-12-14");
  });
});

describe("vue Mois", () => {
  it("affiche des semaines complètes autour du mois", () => {
    const december = monthDays("2026-12-15");
    expect([december[0], december.at(-1), december.length]).toEqual(["2026-11-30", "2027-01-03", 35]);
    const february = monthDays("2027-02-10"); // commence un lundi, 28 jours
    expect([february[0], february.at(-1), february.length]).toEqual(["2027-02-01", "2027-02-28", 28]);
    expect(monthDays("2026-08-31")).toHaveLength(42);
  });

  it("change de mois sans se tromper le 31 ni en fin d'année", () => {
    expect(firstOfMonth("2026-12-31", 1)).toBe("2027-01-01");
    expect(firstOfMonth("2026-03-31", -1)).toBe("2026-02-01");
  });
});
