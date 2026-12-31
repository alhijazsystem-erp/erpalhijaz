import crypto from 'crypto';

/**
 * Password Hashing Utility (Node.js built-in crypto.scrypt)
 * Format tersimpan: scrypt$<saltHex(32)>$<derivedKeyHex(128)>
 * Parameter scrypt standar OWASP: N=16384, r=8, p=1, keylen=64, salt=16 bytes.
 */

const SCRYPT_PREFIX = 'scrypt$';
const SALT_BYTES = 16;
const KEY_LENGTH = 64;
const SCRYPT_OPTIONS: crypto.ScryptOptions = {
  N: 16384,
  r: 8,
  p: 1,
};

const HASH_PATTERN = /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/i;

/**
 * Mengecek apakah string password sudah berformat hash scrypt.
 */
export function isPasswordHashed(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return false;
  return HASH_PATTERN.test(value.trim());
}

/**
 * Menghasilkan hash scrypt dengan random salt unik.
 * Idempoten: jika input sudah berupa hash scrypt yang valid, dikembalikan apa adanya.
 */
export function hashPassword(plainOrHash: string): string {
  const trimmed = String(plainOrHash || '').trim();
  if (!trimmed) return '';
  if (isPasswordHashed(trimmed)) return trimmed;

  const salt = crypto.randomBytes(SALT_BYTES).toString('hex');
  const derivedKey = crypto.scryptSync(trimmed, salt, KEY_LENGTH, SCRYPT_OPTIONS).toString('hex');
  return `${SCRYPT_PREFIX}${salt}$${derivedKey}`;
}

/**
 * Perbandingan konstan untuk string (menggunakan digest SHA-256 agar panjang buffer selalu sama).
 */
function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Memverifikasi password input terhadap password tersimpan (hash scrypt atau legacy plaintext).
 * Mengembalikan { valid, needsRehash } agar caller bisa otomatis memigrasikan legacy plaintext.
 */
export function verifyPassword(
  inputPassword: string,
  storedPassword?: string | null
): { valid: boolean; needsRehash: boolean } {
  const cleanInput = String(inputPassword || '').trim();
  const cleanStored = String(storedPassword || '').trim();

  if (!cleanInput || !cleanStored) {
    return { valid: false, needsRehash: false };
  }

  if (isPasswordHashed(cleanStored)) {
    const parts = cleanStored.split('$');
    if (parts.length !== 3) {
      return { valid: false, needsRehash: false };
    }
    const [, salt, storedHex] = parts;
    try {
      const derivedBuf = crypto.scryptSync(cleanInput, salt, KEY_LENGTH, SCRYPT_OPTIONS);
      const storedBuf = Buffer.from(storedHex, 'hex');
      if (derivedBuf.length !== storedBuf.length) {
        return { valid: false, needsRehash: false };
      }
      return {
        valid: crypto.timingSafeEqual(derivedBuf, storedBuf),
        needsRehash: false,
      };
    } catch {
      return { valid: false, needsRehash: false };
    }
  }

  // Fallback sementara untuk data legacy yang belum termigrasi
  const valid = safeEqualString(cleanInput, cleanStored);
  return { valid, needsRehash: valid };
}
