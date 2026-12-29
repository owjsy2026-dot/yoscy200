// Browser-native Web Crypto PBKDF2-SHA256 hashing for the private vault password.
export const VAULT_ITERATIONS = 100_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.substring(i, i + 2), 16);
  }
  return bytes;
}

export function generateSaltHex(byteLength = 16): string {
  const salt = new Uint8Array(byteLength);
  crypto.getRandomValues(salt);
  return bytesToHex(salt);
}

export async function derivePasswordHash(
  password: string,
  saltHex: string,
  iterations: number = VAULT_ITERATIONS,
): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );

  const saltBytes = hexToBytes(saltHex);
  const saltBuffer = saltBytes.buffer.slice(
    saltBytes.byteOffset,
    saltBytes.byteOffset + saltBytes.byteLength,
  ) as ArrayBuffer;

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );

  return bytesToHex(new Uint8Array(derivedBits));
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createVaultHash(password: string): Promise<{
  passwordHash: string;
  salt: string;
  iterations: number;
}> {
  const salt = generateSaltHex(16);
  const passwordHash = await derivePasswordHash(password, salt, VAULT_ITERATIONS);
  return { passwordHash, salt, iterations: VAULT_ITERATIONS };
}

export async function verifyVaultPassword(
  password: string,
  expectedHash: string,
  saltHex: string,
  iterations: number,
): Promise<boolean> {
  const derived = await derivePasswordHash(password, saltHex, iterations);
  return timingSafeEqualHex(derived, expectedHash);
}
