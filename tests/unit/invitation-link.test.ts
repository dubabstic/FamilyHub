import { describe, expect, it } from "vitest";
import { extractInvitationToken } from "@/modules/households/invitation-link";

const token = "abcdefghijABCDEFGHIJ0123456789_-abcdefghijk";

describe("extractInvitationToken", () => {
  it("lit un lien complet", () => {
    expect(extractInvitationToken(`https://family-hub.example/invitation/${token}`)).toBe(token);
  });
  it("accepte espaces et paramètres en fin de lien", () => {
    expect(extractInvitationToken(`  https://x.app/invitation/${token}?utm=mail \n`)).toBe(token);
  });
  it("accepte le jeton seul", () => {
    expect(extractInvitationToken(token)).toBe(token);
  });
  it("refuse un texte quelconque ou un jeton tronqué", () => {
    expect(extractInvitationToken("bonjour")).toBeNull();
    expect(extractInvitationToken(`https://x.app/invitation/${token.slice(1)}`)).toBeNull();
    expect(extractInvitationToken(`https://x.app/autre/${token}`)).toBeNull();
  });
});
