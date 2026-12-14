// Hash lama (non-kriptografis). Hanya dipakai untuk memverifikasi data lama & mengenali password bawaan.
export function hashPasswordLocal(plain) {
  const salted = `MR_MANDIRI_SALT::${String(plain || '')}`;
  let h1 = 0xdeadbeef ^ salted.length;
  let h2 = 0x41c6ce57 ^ salted.length;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

// PBKDF2-SHA256 (Web Crypto, offline). Format: pbkdf2$<iterasi>$<salt hex>$<hash hex>
const ITERATIONS = 600000;
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((x) => parseInt(x, 16)));

async function pbkdf2(plain, salt, iterations) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(plain || '')),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256
  );
  return toHex(bits);
}

export async function hashPassword(plain) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${await pbkdf2(plain, salt, ITERATIONS)}`;
}

export const isLegacyHash = (stored) => !String(stored || '').startsWith('pbkdf2$');

export async function verifyPassword(plain, stored) {
  if (isLegacyHash(stored)) return stored === hashPasswordLocal(plain);
  const [, iterations, salt, hash] = String(stored).split('$');
  if (!salt || !hash) return false;
  return (await pbkdf2(plain, fromHex(salt), Number(iterations))) === hash;
}
