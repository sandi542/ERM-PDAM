import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import backupUtils from './backupUtils.cjs';

const {
  isSameOrSubpath,
  selectOldBackupFiles,
  validateSecondaryPath,
  getSecondaryBackupTarget,
  copyBackupAtomicAsync,
} = backupUtils;

const tempDirs = [];
function makeTmpDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-backup-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('selectOldBackupFiles', () => {
  it('mengembalikan array kosong jika jumlah file <= batas', () => {
    const files = ['data-2026-01-01.json', 'data-2026-01-02.json', 'catatan.txt'];
    expect(selectOldBackupFiles(files, 2)).toEqual([]);
  });

  it('memilih file backup terlama di luar batas 30 terbaru dan mengabaikan file lain', () => {
    const files = [
      'data-2026-01-03.json',
      'data-2026-01-01.json',
      'data-2026-01-04.json',
      'data-2026-01-02.json',
      'readme.txt',
      'data-2026-01-01.json.tmp',
    ];
    expect(selectOldBackupFiles(files, 2)).toEqual([
      'data-2026-01-01.json',
      'data-2026-01-02.json',
    ]);
  });
});

describe('isSameOrSubpath', () => {
  it('mendeteksi folder sama dan subfolder', () => {
    const base = path.resolve('C:/Users/Test/Documents/MR Mandiri');
    expect(isSameOrSubpath(base, base, 'win32')).toBe(true);
    expect(isSameOrSubpath(path.join(base, 'backup'), base, 'win32')).toBe(true);
    expect(isSameOrSubpath(base.toLowerCase(), base, 'win32')).toBe(true);
  });

  it('tidak salah menandai folder saudara yang berawalan nama mirip', () => {
    const base = path.resolve('C:/Users/Test/Documents/MR Mandiri');
    const sibling = path.resolve('C:/Users/Test/Documents/MR Mandiri Backup');
    expect(isSameOrSubpath(sibling, base, 'win32')).toBe(false);
  });
});

describe('validateSecondaryPath', () => {
  it('menolak path kosong atau relatif', () => {
    const primary = makeTmpDir();
    expect(validateSecondaryPath('', primary).valid).toBe(false);
    expect(validateSecondaryPath('backup/relatif', primary).valid).toBe(false);
  });

  it('menolak folder data utama atau subfoldernya', () => {
    const primary = makeTmpDir();
    const sub = path.join(primary, 'backup');
    fs.mkdirSync(sub, { recursive: true });

    expect(validateSecondaryPath(primary, primary).valid).toBe(false);
    expect(validateSecondaryPath(sub, primary).valid).toBe(false);
  });

  it('menolak folder yang tidak ada atau berupa file', () => {
    const root = makeTmpDir();
    const primary = path.join(root, 'primary');
    fs.mkdirSync(primary);

    expect(validateSecondaryPath(path.join(root, 'tidak-ada'), primary).valid).toBe(false);

    const filePath = path.join(root, 'bukan-folder.txt');
    fs.writeFileSync(filePath, 'x', 'utf8');
    expect(validateSecondaryPath(filePath, primary).valid).toBe(false);
  });

  it('menerima folder valid yang bisa ditulisi dan membersihkan file uji', () => {
    const root = makeTmpDir();
    const primary = path.join(root, 'primary');
    const secondary = path.join(root, 'secondary');
    fs.mkdirSync(primary);
    fs.mkdirSync(secondary);

    const res = validateSecondaryPath(secondary, primary);
    expect(res.valid).toBe(true);
    expect(res.path).toBe(path.resolve(secondary));
    expect(fs.readdirSync(secondary)).toEqual([]);
  });
});

describe('copyBackupAtomicAsync', () => {
  it('menyalin file ke subfolder MR Mandiri Backup dan memangkas file lama', async () => {
    const root = makeTmpDir();
    const src = path.join(root, 'data.json');
    fs.writeFileSync(src, '{"ok":true}', 'utf8');

    const { dir, file } = getSecondaryBackupTarget(root, '2026-01-05');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'data-2026-01-01.json'), '{}', 'utf8');
    fs.writeFileSync(path.join(dir, 'data-2026-01-02.json'), '{}', 'utf8');

    await copyBackupAtomicAsync(src, dir, file, 2);

    expect(fs.readFileSync(file, 'utf8')).toBe('{"ok":true}');
    expect(fs.readdirSync(dir).sort()).toEqual([
      'data-2026-01-02.json',
      'data-2026-01-05.json',
    ]);
  });
});
