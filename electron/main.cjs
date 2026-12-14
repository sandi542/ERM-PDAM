const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const {
  BACKUP_KEEP_DAYS,
  selectOldBackupFiles,
  validateSecondaryPath,
  getSecondaryBackupTarget,
  writeBackupAtomicAsync,
} = require('./backupUtils.cjs');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'MR Mandiri - Aplikasi Manajemen Risiko',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  win.loadFile(path.join(__dirname, '../dist/index.html'));
}

// ===== Penyimpanan data ke file: Documents/MR Mandiri/data.json =====
// ===== Konfigurasi komputer lokal: userData/config.json =====
const EMPTY_SECONDARY_BACKUP = {
  path: null,
  lastSuccessAt: null,
  lastError: null,
  lastErrorAt: null,
};

function dataPaths() {
  const dir = path.join(app.getPath('documents'), 'MR Mandiri');
  return { dir, file: path.join(dir, 'data.json'), backupDir: path.join(dir, 'backup') };
}

function configFilePath() {
  return path.join(app.getPath('userData'), 'config.json');
}

function loadConfig() {
  try {
    const raw = fs.readFileSync(configFilePath(), 'utf8');
    const parsed = JSON.parse(raw);
    const sb = parsed && typeof parsed.secondaryBackup === 'object' ? parsed.secondaryBackup : {};
    return {
      ...parsed,
      secondaryBackup: {
        path: typeof sb.path === 'string' && sb.path.trim() ? sb.path : null,
        lastSuccessAt: sb.lastSuccessAt || null,
        lastError: sb.lastError || null,
        lastErrorAt: sb.lastErrorAt || null,
      },
    };
  } catch {
    return { secondaryBackup: { ...EMPTY_SECONDARY_BACKUP } };
  }
}

function saveConfig(config) {
  const file = configFilePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(config, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

// Proses utama TIDAK PERNAH menyentuh folder kedua secara sinkron: folder jaringan yang offline
// bisa membekukan aplikasi ~20 detik. Status disimpan di memori per "path|tanggal".
const SECONDARY_RETRY_MS = 10 * 60 * 1000;
let secondaryAttempt = null; // { key, ok, at }
let secondaryBackupInFlight = false;

const secondaryKey = (cfg, dateStr) => `${cfg.secondaryBackup.path}|${dateStr}`;

function shouldRunBackgroundBackup(cfg, dateStr) {
  const key = secondaryKey(cfg, dateStr);
  if (!secondaryAttempt || secondaryAttempt.key !== key) {
    // Setelah aplikasi dibuka ulang: anggap selesai jika config mencatat sukses hari ini
    const last = cfg.secondaryBackup.lastSuccessAt;
    const okToday = last && new Date(last).toLocaleDateString('sv-SE') === dateStr;
    secondaryAttempt = okToday ? { key, ok: true, at: Date.parse(last) } : null;
  }
  if (!secondaryAttempt) return true;
  return !secondaryAttempt.ok && Date.now() - secondaryAttempt.at >= SECONDARY_RETRY_MS;
}

// content: isi backup (string/Buffer) yang sudah ada di memori. Sumber lokal dibaca SINKRON di
// proses utama sehingga tidak bisa bertumpuk dengan rename data.json (di Windows, file yang
// sedang dibaca/disalin async membuat rename gagal EPERM).
async function performSecondaryBackup(content, dateStr) {
  const cfg = loadConfig();
  const targetRoot = cfg.secondaryBackup.path;
  if (!targetRoot) {
    return { success: false, error: 'Folder backup kedua belum diatur.', config: cfg.secondaryBackup };
  }
  const key = secondaryKey(cfg, dateStr);
  const { dir, file } = getSecondaryBackupTarget(targetRoot, dateStr);

  try {
    // Pastikan root folder masih ada & valid (jika flashdisk dicabut / jaringan offline, gagal di sini)
    const stat = await fs.promises.stat(targetRoot);
    if (!stat.isDirectory()) {
      throw new Error('Path folder backup kedua bukan folder.');
    }
    await writeBackupAtomicAsync(content, dir, file, BACKUP_KEEP_DAYS);
    secondaryAttempt = { key, ok: true, at: Date.now() };
    const nextCfg = loadConfig();
    nextCfg.secondaryBackup = {
      ...nextCfg.secondaryBackup,
      lastSuccessAt: new Date().toISOString(),
      lastError: null,
      lastErrorAt: null,
    };
    saveConfig(nextCfg);
    return { success: true, file, config: nextCfg.secondaryBackup };
  } catch (err) {
    secondaryAttempt = { key, ok: false, at: Date.now() };
    const nextCfg = loadConfig();
    nextCfg.secondaryBackup = {
      ...nextCfg.secondaryBackup,
      lastError: err?.message || 'Gagal menyalin backup ke folder kedua.',
      lastErrorAt: new Date().toISOString(),
    };
    try {
      saveConfig(nextCfg);
    } catch {
      // abaikan jika config gagal ditulis
    }
    return { success: false, error: nextCfg.secondaryBackup.lastError, config: nextCfg.secondaryBackup };
  }
}

// Sekali per hari per folder (sukses), coba ulang paling cepat tiap 10 menit jika gagal.
// Tidak pernah memblokir atau menggagalkan penyimpanan utama.
function triggerSecondaryBackupBackground(getContent, dateStr) {
  const cfg = loadConfig();
  if (!cfg.secondaryBackup.path || secondaryBackupInFlight) return;
  if (!shouldRunBackgroundBackup(cfg, dateStr)) return;

  let content;
  try {
    content = getContent();
  } catch {
    return; // gagal membaca sumber lokal: coba lagi pada penyimpanan berikutnya
  }
  secondaryBackupInFlight = true;
  performSecondaryBackup(content, dateStr).finally(() => {
    secondaryBackupInFlight = false;
  });
}

function saveDataFile(json) {
  if (typeof json !== 'string' || json.length === 0) throw new Error('Data tidak valid.');
  JSON.parse(json); // jangan pernah menulis data rusak ke file
  const { file, backupDir } = dataPaths();
  fs.mkdirSync(backupDir, { recursive: true });

  // Backup harian: salinan pertama data hari ini sebelum ditimpa
  const today = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD waktu lokal
  const dailyBackup = path.join(backupDir, `data-${today}.json`);
  if (fs.existsSync(file) && !fs.existsSync(dailyBackup)) {
    fs.copyFileSync(file, dailyBackup);
    const oldFiles = selectOldBackupFiles(fs.readdirSync(backupDir), BACKUP_KEEP_DAYS);
    oldFiles.forEach((f) => fs.unlinkSync(path.join(backupDir, f)));
  }

  // Tulis ke file sementara lalu rename, agar file utama tidak rusak jika aplikasi mati saat menulis
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, json, 'utf8');
  fs.renameSync(tmp, file);

  // Folder kedua menerima backup harian (kondisi awal hari); jika belum ada, data yang baru disimpan
  triggerSecondaryBackupBackground(
    () => (fs.existsSync(dailyBackup) ? fs.readFileSync(dailyBackup) : json),
    today
  );
}

ipcMain.on('data-load', (event) => {
  try {
    event.returnValue = fs.readFileSync(dataPaths().file, 'utf8');
  } catch {
    event.returnValue = null; // belum ada file: renderer memakai localStorage / data bawaan
  }
});

ipcMain.handle('data-save', (_event, json) => {
  try {
    saveDataFile(json);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.on('data-save-sync', (event, json) => {
  try {
    saveDataFile(json);
    event.returnValue = true;
  } catch {
    event.returnValue = false;
  }
});

// ===== IPC Backup ke Folder Kedua (jaringan / OneDrive / flashdisk) =====
ipcMain.handle('secondary-backup-get', () => {
  return loadConfig().secondaryBackup;
});

ipcMain.handle('secondary-backup-set', (_event, rawPath) => {
  if (rawPath === null || rawPath === '') {
    const cfg = loadConfig();
    cfg.secondaryBackup = { ...EMPTY_SECONDARY_BACKUP };
    saveConfig(cfg);
    return { success: true, config: cfg.secondaryBackup };
  }

  const check = validateSecondaryPath(rawPath, dataPaths().dir);
  if (!check.valid) {
    return { success: false, error: check.error };
  }

  const cfg = loadConfig();
  cfg.secondaryBackup = {
    path: check.path,
    lastSuccessAt: null,
    lastError: null,
    lastErrorAt: null,
  };
  saveConfig(cfg);
  return { success: true, config: cfg.secondaryBackup };
});

ipcMain.handle('secondary-backup-choose', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(win || undefined, {
    title: 'Pilih Folder Backup Kedua',
    properties: ['openDirectory'],
  });
  if (canceled || !filePaths || filePaths.length === 0) {
    return { canceled: true };
  }

  const check = validateSecondaryPath(filePaths[0], dataPaths().dir);
  if (!check.valid) {
    return { success: false, error: check.error };
  }

  const cfg = loadConfig();
  cfg.secondaryBackup = {
    path: check.path,
    lastSuccessAt: null,
    lastError: null,
    lastErrorAt: null,
  };
  saveConfig(cfg);
  return { success: true, config: cfg.secondaryBackup };
});

ipcMain.handle('secondary-backup-now', async () => {
  const { file } = dataPaths();
  const today = new Date().toLocaleDateString('sv-SE');
  let content;
  try {
    content = fs.readFileSync(file); // lokal & sinkron: tidak bertumpuk dengan penyimpanan data.json
  } catch {
    return { success: false, error: 'File data.json belum tersedia.', config: loadConfig().secondaryBackup };
  }
  return performSecondaryBackup(content, today);
});

// Handler Simpan PDF Native (tanpa print preview browser)
ipcMain.handle('save-pdf', async (event, { landscape, fileName }) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return { success: false, error: 'Jendela tidak ditemukan.' };

  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Simpan Dokumen PDF',
    defaultPath: fileName || 'Laporan_MR.pdf',
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
  });

  if (canceled || !filePath) {
    return { success: false, canceled: true };
  }

  try {
    const pdfBuffer = await win.webContents.printToPDF({
      landscape: Boolean(landscape),
      pageSize: 'A4',
      printBackground: true,
      margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 },
    });
    fs.writeFileSync(filePath, pdfBuffer);
    return { success: true, filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});