import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword, isLegacyHash, hashPasswordLocal } from './auth';

describe('hash password PBKDF2', () => {
  it('memverifikasi password benar dan menolak yang salah', async () => {
    const stored = await hashPassword('RahasiaBaru9');
    expect(stored).toMatch(/^pbkdf2\$600000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(isLegacyHash(stored)).toBe(false);
    expect(await verifyPassword('RahasiaBaru9', stored)).toBe(true);
    expect(await verifyPassword('rahasiabaru9', stored)).toBe(false);
  });

  it('memakai salt acak sehingga hash berbeda untuk password sama', async () => {
    expect(await hashPassword('sama')).not.toBe(await hashPassword('sama'));
  });

  it('tetap bisa memverifikasi hash lama', async () => {
    const legacy = hashPasswordLocal('lama123');
    expect(isLegacyHash(legacy)).toBe(true);
    expect(await verifyPassword('lama123', legacy)).toBe(true);
    expect(await verifyPassword('salah', legacy)).toBe(false);
  });

  it('menolak hash rusak', async () => {
    expect(await verifyPassword('x', 'pbkdf2$600000$')).toBe(false);
  });
});
