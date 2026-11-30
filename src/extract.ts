/**
 * Contact extraction, the same kind of logic the browser agent runs on the
 * pages it reads: emails, French phone numbers and company identifiers.
 * Everything here is pure and runs in the browser for the demo.
 */

export type CompanyId = {
  kind: "SIREN" | "SIRET";
  value: string;
  valid: boolean;
};

export type Contacts = {
  emails: string[];
  phones: string[];
  companyIds: CompanyId[];
};

const unique = <T,>(items: T[]): T[] => Array.from(new Set(items));

export function extractEmails(text: string): string[] {
  const matches = text.match(/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi) ?? [];
  return unique(matches.map((email) => email.toLowerCase()));
}

/** French numbers in any usual spelling, returned as E.164 (+33XXXXXXXXX). */
export function extractPhonesFR(text: string): string[] {
  const pattern = /(?<![\d+])(?:\+33|0033|0)[\s.-]?[1-9](?:[\s.-]?\d{2}){4}(?!\d)/g;
  const matches = text.match(pattern) ?? [];
  return unique(
    matches.map((raw) => {
      const digits = raw.replace(/\D/g, "");
      const national = digits.startsWith("0033")
        ? digits.slice(4)
        : digits.startsWith("33")
          ? digits.slice(2)
          : digits.slice(1);
      return `+33${national}`;
    }),
  );
}

/** Luhn checksum, used by both SIREN (9 digits) and SIRET (14 digits). */
export function luhn(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

export function isValidSiren(siren: string): boolean {
  return siren.length === 9 && luhn(siren);
}

export function isValidSiret(siret: string): boolean {
  if (siret.length !== 14 || !/^\d+$/.test(siret)) return false;
  // La Poste is the one documented exception: its establishments are valid
  // when the sum of the digits is a multiple of 5.
  if (siret.startsWith("356000000")) {
    const sum = siret.split("").reduce((total, digit) => total + Number(digit), 0);
    return sum % 5 === 0;
  }
  return luhn(siret);
}

export function extractCompanyIds(text: string): CompanyId[] {
  const pattern = /(?<![\d+])\d{3}[  ]?\d{3}[  ]?\d{3}(?:[  ]?\d{5})?(?!\d)/g;
  const seen = new Set<string>();
  const ids: CompanyId[] = [];
  for (const raw of text.match(pattern) ?? []) {
    const value = raw.replace(/\D/g, "");
    if (seen.has(value)) continue;
    seen.add(value);
    ids.push(
      value.length === 14
        ? { kind: "SIRET", value, valid: isValidSiret(value) }
        : { kind: "SIREN", value, valid: isValidSiren(value) },
    );
  }
  return ids;
}

export function extractContacts(text: string): Contacts {
  return {
    emails: extractEmails(text),
    phones: extractPhonesFR(text),
    companyIds: extractCompanyIds(text),
  };
}
