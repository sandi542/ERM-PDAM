const fs = require('node:fs');
const path = require('node:path');

const BACKUP_KEEP_DAYS = 30;
const SECONDARY_SUBDIR = 'MR Mandiri Backup';
const BACKUP_FILE_REGEX = /^data-\d{4}-\d{2}-\d{2}\.json$/;

function normalizeForCompare(p, platform = process.platform) {
  const resolved = path.resolve(p);
  return platform === 'win32' ? resolved.toLowerCase() : resolved;
}

// Periksa apakah targetPath sama dengan baseDir atau berada di dalam baseDir
function isSameOrSubpath(targetPath, baseDir, platform = process.platform) {
  const normTarget = normalizeForCompare(targetPath, platform);
  const normBase = normalizeForCompare(baseDir, platform);
  const rel = path.relative(normBase, normTarget);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

// Pilih nama file backup lama yang harus dihapus agar hanya tersisa keepDays terbaru
function selectOldBackupFiles(fileNames, keepDays = BACKUP_KEEP_DAYS) {
  if (!Array.isArray(fileNames) || keepDays <= 0) return [];
  const matching = fileNames.filter((f) => BACKUP_FILE_REGEX.test(f)).sort();
  if (matching.length <= keepDays) return [];
  return matching.slice(0, matching.length - keepDays);
}

// Validasi folder tujuan backup kedua di proses utama (path dari renderer dianggap tidak tepercaya)
function validateSecondaryPath(rawPath, primaryDataDir, fsImpl = fs, platform = process.platform) {
  if (typeof rawPath !== 'string' || rawPath.trim().length === 0) {
    return { valid: false, error: 'Path folder backup tidak boleh kosong.' };
  }
  const trimmed = rawPath.trim();
  if (!path.isAbsolute(trimmed)) {
    return { valid: false, error: 'Path folder backup harus berupa path absolut.' };
  }

  const resolved = path.resolve(trimmed);
  if (isSameOrSubpath(resolved, primaryDataDir, platform)) {
    return {
      valid: false,
      error: 'Folder backup kedua tidak boleh di dalam folder data utama (Documents\\MR Mandiri).',
    };
  }

  let stat;
  try {
    stat = fsImpl.statSync(resolved);
  } catch {
    return { valid: false, error: 'Folder backup tidak ditemukan atau tidak dapat diakses.' };
  }
  if (!stat.isDirectory()) {
    return { valid: false, error: 'Path yang dipilih bukan sebuah folder.' };
  }

  // Uji izin tulis dengan membuat lalu menghapus file sementara kecil
  const probeFile = path.join(
    resolved,
    `.mr-mandiri-write-test-${Date.now()}-${Math.random().toString(16).slice(2, 8)}.tmp`
  );
  try {
    fsImpl.writeFileSync(probeFile, 'ok', 'utf8');
    fsImpl.unlinkSync(probeFile);
  } catch {
    try {
      if (fsImpl.existsSync(probeFile)) fsImpl.unlinkSync(probeFile);
    } catch {
      // abaikan error pembersihan
    }
    return { valid: false, error: 'Folder tidak memiliki izin tulis.' };
  }

  return { valid: true, path: resolved };
}

function getSecondaryBackupTarget(secondaryRoot, dateStr) {
  const dir = path.join(secondaryRoot, SECONDARY_SUBDIR);
  return { dir, file: path.join(dir, `data-${dateStr}.json`) };
}

// Tulis isi backup (dari memori, bukan copyFile dari data.json: di Windows copyFile mengunci
// sumbernya sehingga penyimpanan data.json gagal EPERM) secara atomik, lalu pangkas ke 30 terbaru
async function writeBackupAtomicAsync(
  content,
  targetDir,
  targetFile,
  keepDays = BACKUP_KEEP_DAYS,
  fsp = fs.promises
) {
  await fsp.mkdir(targetDir, { recursive: true });
  // Nama .tmp unik agar backup otomatis & "Backup sekarang" yang berjalan bersamaan tidak bentrok
  const tmp = `${targetFile}.${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}.tmp`;
  await fsp.writeFile(tmp, content);
  await fsp.rename(tmp, targetFile);

  const entries = await fsp.readdir(targetDir);
  const oldFiles = selectOldBackupFiles(entries, keepDays);
  for (const name of oldFiles) {
    await fsp.unlink(path.join(targetDir, name));
  }
}

module.exports = {
  BACKUP_KEEP_DAYS,
  SECONDARY_SUBDIR,
  isSameOrSubpath,
  selectOldBackupFiles,
  validateSecondaryPath,
  getSecondaryBackupTarget,
  writeBackupAtomicAsync,
};
