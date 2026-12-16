import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { decryptDocument, encryptDocument } from "@/modules/child-documents/crypto";
import { checkDocumentFile, detectType, stripJpegMetadata, stripPngMetadata } from "@/modules/child-documents/file-check";
import { makeUnlockToken, verifyUnlockToken } from "@/modules/child-documents/unlock";

vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));

const household = randomUUID();
const doc = randomUUID();

/** Petit JPEG factice : SOI, APP0 (JFIF), APP1 (EXIF avec « GPS »), COM, SOS + données, EOI. */
function fakeJpeg() {
  const seg = (marker: number, body: string) => {
    const data = Buffer.from(body, "latin1");
    const head = Buffer.from([0xff, marker, 0, 0]);
    head.writeUInt16BE(data.length + 2, 2);
    return Buffer.concat([head, data]);
  };
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    seg(0xe0, "JFIF\0..."),
    seg(0xe1, "Exif\0\0GPS 50.85N 4.35E iPhone"),
    seg(0xfe, "commentaire prive"),
    seg(0xda, "\0\x01"),
    Buffer.from("pixels-pixels", "latin1"),
    Buffer.from([0xff, 0xd9]),
  ]);
}

function fakePng() {
  const chunk = (type: string, body: string) => {
    const data = Buffer.from(body, "latin1");
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    return Buffer.concat([len, Buffer.from(type, "latin1"), data, Buffer.alloc(4)]);
  };
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", "0123456789abc"),
    chunk("tEXt", "Author\0Simon GPS"),
    chunk("eXIf", "GPS"),
    chunk("IDAT", "pixels"),
    chunk("IEND", ""),
  ]);
}

describe("chiffrement des documents", () => {
  it("chiffre puis déchiffre à l'identique, sans laisser le contenu lisible", () => {
    const plain = Buffer.from("Carte ISI+ de Léa — numéro 12.34.56-789.01");
    const stored = encryptDocument(plain, household, doc);
    expect(stored.content.includes(Buffer.from("ISI+"))).toBe(false);
    expect(decryptDocument(stored, household, doc).equals(plain)).toBe(true);
  });

  it("deux envois du même fichier donnent deux chiffrés différents", () => {
    const plain = Buffer.from("même fichier");
    expect(encryptDocument(plain, household, doc).content.equals(encryptDocument(plain, household, doc).content)).toBe(false);
  });

  it("refuse un fichier modifié, ou recopié vers un autre foyer ou un autre document", () => {
    const stored = encryptDocument(Buffer.from("secret"), household, doc);
    const tampered = Buffer.from(stored.content);
    tampered[0] = tampered[0]! ^ 1;
    expect(() => decryptDocument({ ...stored, content: tampered }, household, doc)).toThrow();
    expect(() => decryptDocument(stored, randomUUID(), doc)).toThrow();
    expect(() => decryptDocument(stored, household, randomUUID())).toThrow();
  });
});

describe("contrôle des fichiers", () => {
  it("reconnaît le vrai type d'après le contenu", () => {
    expect(detectType(fakeJpeg())).toBe("image/jpeg");
    expect(detectType(fakePng())).toBe("image/png");
    expect(detectType(Buffer.from("%PDF-1.7\n..."))).toBe("application/pdf");
    expect(detectType(Buffer.from("MZ\x90\0 programme windows"))).toBeNull();
    expect(detectType(Buffer.from("<html><script>"))).toBeNull();
  });

  it("retire EXIF (GPS, téléphone) et commentaires d'un JPEG, garde l'image", () => {
    const cleaned = stripJpegMetadata(fakeJpeg())!;
    expect(cleaned.includes(Buffer.from("GPS"))).toBe(false);
    expect(cleaned.includes(Buffer.from("commentaire"))).toBe(false);
    expect(cleaned.includes(Buffer.from("JFIF"))).toBe(true);
    expect(cleaned.includes(Buffer.from("pixels-pixels"))).toBe(true);
  });

  it("retire les blocs texte et EXIF d'un PNG", () => {
    const cleaned = stripPngMetadata(fakePng())!;
    expect(cleaned.includes(Buffer.from("GPS"))).toBe(false);
    expect(cleaned.includes(Buffer.from("IDAT"))).toBe(true);
    expect(cleaned.includes(Buffer.from("IEND"))).toBe(true);
  });

  it("refuse les fichiers vides, trop lourds, d'un autre format ou abîmés", () => {
    expect(checkDocumentFile(Buffer.alloc(0)).ok).toBe(false);
    expect(checkDocumentFile(Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(11 * 1024 * 1024)])).ok).toBe(false);
    expect(checkDocumentFile(Buffer.from("GIF89a")).ok).toBe(false);
    expect(checkDocumentFile(Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff])).ok).toBe(false);
    const ok = checkDocumentFile(fakeJpeg());
    expect(ok.ok && ok.mimeType).toBe("image/jpeg");
  });
});

describe("coffre (mot de passe redemandé)", () => {
  const session = "session-1";
  const user = "user-1";
  const now = 1_800_000_000_000;

  it("ouvre le coffre pour la même session, pendant 10 minutes", () => {
    const token = makeUnlockToken(session, user, now + 10 * 60_000);
    expect(verifyUnlockToken(token, session, user, now)).toBe(true);
    expect(verifyUnlockToken(token, session, user, now + 10 * 60_000 + 1)).toBe(false);
  });

  it("ne sert à rien sur une autre session, pour un autre utilisateur, ou falsifié", () => {
    const token = makeUnlockToken(session, user, now + 60_000);
    expect(verifyUnlockToken(token, "autre-session", user, now)).toBe(false);
    expect(verifyUnlockToken(token, session, "autre-user", now)).toBe(false);
    expect(verifyUnlockToken(token.replace(/.$/, "x"), session, user, now)).toBe(false);
    expect(verifyUnlockToken(`${now + 999_999_999}.${token.split(".")[1]}`, session, user, now)).toBe(false);
    expect(verifyUnlockToken(undefined, session, user, now)).toBe(false);
  });
});
