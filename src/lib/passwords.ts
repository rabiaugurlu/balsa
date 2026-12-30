import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// One of the settings OWASP lists for scrypt. Slow on purpose: about a tenth of a second for us, years for someone who guesses.
const COST = { N: 2 ** 14, r: 8, p: 5 };

/** Runs beside other work. The usual `scryptSync` would make every other visitor wait. */
const slowHash = (password: string, salt: string) =>
  new Promise<Buffer>((done, fail) => scrypt(password, salt, 32, COST, (error, key) => (error ? fail(error) : done(key))));

/** Makes a slow, salted hash. Someone who steals the table still has to guess each password one by one. */
export async function hashPassword(password: string, salt = randomBytes(16).toString("base64url")): Promise<string> {
  return `${salt}.${(await slowHash(password, salt)).toString("base64url")}`;
}

const NOBODY = `nobody-has-this.${Buffer.alloc(32).toString("base64url")}`;

/** Does the same slow work for a known and an unknown email, so the wait gives nothing away. */
export async function passwordFits(password: string, hash = NOBODY): Promise<boolean> {
  const [salt = "", expected = ""] = hash.split(".");
  return timingSafeEqual(await slowHash(password, salt), Buffer.from(expected, "base64url"));
}
