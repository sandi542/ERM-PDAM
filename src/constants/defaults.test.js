import { describe, it, expect } from 'vitest';
import { DEFAULT_USERS, isDefaultPasswordHash } from './defaults';
import { hashPasswordLocal } from '../utils/auth';

describe('isDefaultPasswordHash', () => {
  it('menandai semua akun bawaan sebagai wajib ganti password', () => {
    expect(DEFAULT_USERS.every((u) => isDefaultPasswordHash(u.passwordHash))).toBe(true);
  });
  it('tidak menandai password lain', () => {
    expect(isDefaultPasswordHash(hashPasswordLocal('rahasiaBaru1'))).toBe(false);
  });
});
