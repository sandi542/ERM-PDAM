const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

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
const BACKUP_KEEP_DAYS = 30;

function dataPaths() {
  const dir = path.join(app.getPath('documents'), 'MR Mandiri');
  return { dir, file: path.join(dir, 'data.json'), backupDir: path.join(dir, 'backup') };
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
    fs.readdirSync(backupDir)
      .filter((f) => /^data-\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .sort()
      .slice(0, -BACKUP_KEEP_DAYS)
      .forEach((f) => fs.unlinkSync(path.join(backupDir, f)));
  }

  // Tulis ke file sementara lalu rename, agar file utama tidak rusak jika aplikasi mati saat menulis
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, json, 'utf8');
  fs.renameSync(tmp, file);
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