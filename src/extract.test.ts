import { describe, expect, it } from "vitest";
import {
  extractCompanyIds,
  extractContacts,
  extractEmails,
  extractPhonesFR,
  isValidSiren,
  isValidSiret,
  luhn,
} from "./extract";

describe("extractEmails", () => {
  it("finds addresses, lowercases and removes duplicates", () => {
    const text = "Écrire à Contact@Exemple.fr ou contact@exemple.fr, copie compta@cabinet-exemple.fr.";
    expect(extractEmails(text)).toEqual(["contact@exemple.fr", "compta@cabinet-exemple.fr"]);
  });

  it("ignores text that only looks like an address", () => {
    expect(extractEmails("rendez-vous @ 14h, prix 12@")).toEqual([]);
  });
});

describe("extractPhonesFR", () => {
  it("normalises every usual spelling to E.164", () => {
    const text = "Tél. 01 99 00 12 34, mobile 06.39.98.12.34, +33 6 39 98 56 78, 0033 1 99 00 56 78";
    expect(extractPhonesFR(text)).toEqual([
      "+33199001234",
      "+33639981234",
      "+33639985678",
      "+33199005678",
    ]);
  });

  it("does not read a company identifier as a phone number", () => {
    expect(extractPhonesFR("SIRET 123 456 782 00010")).toEqual([]);
  });

  it("removes duplicates written differently", () => {
    expect(extractPhonesFR("0639981234 / 06 39 98 12 34")).toEqual(["+33639981234"]);
  });
});

describe("company identifiers", () => {
  it("validates the Luhn checksum", () => {
    expect(luhn("123456782")).toBe(true);
    expect(luhn("123456789")).toBe(false);
    expect(luhn("12a")).toBe(false);
  });

  it("validates SIREN and SIRET", () => {
    expect(isValidSiren("123456782")).toBe(true);
    expect(isValidSiren("123456789")).toBe(false);
    expect(isValidSiret("12345678200010")).toBe(true);
    expect(isValidSiret("12345678200011")).toBe(false);
  });

  it("applies the La Poste exception", () => {
    // Digits sum to 15, a multiple of 5, while the Luhn checksum fails.
    expect(luhn("35600000000001")).toBe(false);
    expect(isValidSiret("35600000000001")).toBe(true);
    expect(isValidSiret("35600000000002")).toBe(false);
  });

  it("extracts spaced and unspaced identifiers with their validity", () => {
    const text = "SIREN 123 456 782, SIRET 12345678200010, ancien numéro 123 456 789.";
    expect(extractCompanyIds(text)).toEqual([
      { kind: "SIREN", value: "123456782", valid: true },
      { kind: "SIRET", value: "12345678200010", valid: true },
      { kind: "SIREN", value: "123456789", valid: false },
    ]);
  });

  it("does not read a phone number as an identifier", () => {
    expect(extractCompanyIds("0639981234 ou 06 39 98 12 34")).toEqual([]);
  });
});

describe("extractContacts", () => {
  it("returns the three families at once", () => {
    const result = extractContacts("contact@exemple.fr, 01 99 00 12 34, SIREN 123456782");
    expect(result.emails).toHaveLength(1);
    expect(result.phones).toHaveLength(1);
    expect(result.companyIds).toHaveLength(1);
  });
});
