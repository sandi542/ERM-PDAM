// Tes E2E smoke Electron untuk MR Mandiri (tanpa dependensi eksternal)
// Jalankan lewat: npm run test:e2e

const electron = require('electron');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Dijalankan dengan node (npm run test:e2e), require('electron') mengembalikan path binary:
// jalankan Electron sebagai proses anak, lalu hapus folder sementara setelah Electron keluar
// (Chromium mengunci cache userData selama masih berjalan). Juga menangani ELECTRON_RUN_AS_NODE.
if (typeof electron === 'string') {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-mandiri-e2e-'));
  const env = { ...process.env, MR_E2E_TMP: tmpDir };
  delete env.ELECTRON_RUN_AS_NODE;
  const res = spawnSync(electron, [__filename, ...process.argv.slice(2)], {
    stdio: 'inherit',
    env,
  });
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } catch {
    // abaikan jika OS belum melepas lock
  }
  process.exit(res.status ?? 1);
}

const { app, BrowserWindow, dialog } = electron;
const assert = require('node:assert/strict');

const distIndex = path.join(__dirname, '../dist/index.html');
if (!fs.existsSync(distIndex)) {
  console.error('dist/index.html belum ada. Jalankan "npm run build" terlebih dahulu.');
  process.exit(1);
}

// Arahkan documents & userData ke folder sementara agar data pengguna asli tidak tersentuh
const ownedTmp = !process.env.MR_E2E_TMP;
const tmpDir = process.env.MR_E2E_TMP || fs.mkdtempSync(path.join(os.tmpdir(), 'mr-mandiri-e2e-'));
const tmpDocuments = path.join(tmpDir, 'documents');
const tmpUserData = path.join(tmpDir, 'userData');
fs.mkdirSync(tmpDocuments, { recursive: true });
fs.mkdirSync(tmpUserData, { recursive: true });

app.setPath('documents', tmpDocuments);
app.setPath('userData', tmpUserData);

const dataFilePath = path.join(tmpDocuments, 'MR Mandiri', 'data.json');

// Muat proses utama Electron setelah path diarahkan ke folder sementara
require('../electron/main.cjs');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(fn, { timeout = 15000, interval = 120, label = 'kondisi' } = {}) {
  const start = Date.now();
  let lastError = null;
  while (Date.now() - start < timeout) {
    try {
      const result = await fn();
      if (result) return result;
    } catch (err) {
      lastError = err;
    }
    await sleep(interval);
  }
  const detail = lastError ? ` (${lastError.message})` : '';
  throw new Error(`Timeout menunggu ${label}${detail}`);
}

function readDataJson() {
  if (!fs.existsSync(dataFilePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
  } catch {
    return null;
  }
}

async function runTests(win) {
  const consoleErrors = [];
  win.webContents.on('console-message', (event) => {
    // Electron 45+: event.level berupa 'info' | 'warning' | 'error' | 'debug'
    if (event.level === 'error') {
      consoleErrors.push(`${event.message} (${event.sourceId}:${event.lineNumber})`);
    }
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    consoleErrors.push(`Renderer crash: ${details.reason}`);
  });

  // Bungkus setiap ekspresi/blok dalam IIFE agar deklarasi const/let antar-langkah tidak bentrok
  const evalJS = (code) => win.webContents.executeJavaScript(`(() => {\n${code}\n})()`, true);

  // Pasang helper DOM kecil di renderer untuk mengisi input React & submit form
  await evalJS(`
    window.__e2e = {
      setValue(el, value) {
        if (!el) throw new Error('Elemen input tidak ditemukan');
        const proto = el.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      },
      findButtonByText(text) {
        return Array.from(document.querySelectorAll('button')).find(
          (b) => b.textContent && b.textContent.trim().includes(text)
        );
      },
      hasText(text) {
        return Boolean(document.body && document.body.innerText.includes(text));
      },
    };
    return true;
  `);

  // ========================================================================
  // SKENARIO 1: Login admin/admin123 -> muncul modal Wajib Ganti Password
  // ========================================================================
  await waitFor(() => evalJS(`return window.__e2e.hasText('Masuk ke Aplikasi');`), {
    label: 'halaman login',
  });

  await evalJS(`
    const form = document.querySelector('form');
    const userInput = form.querySelector('input[type="text"]');
    const passInput = form.querySelector('input[type="password"]');
    window.__e2e.setValue(userInput, 'admin');
    window.__e2e.setValue(passInput, 'admin123');
    form.requestSubmit();
    return true;
  `);

  await waitFor(() => evalJS(`return window.__e2e.hasText('Wajib Ganti Password Bawaan');`), {
    label: 'modal Wajib Ganti Password Bawaan',
  });
  console.log('✓ 1. Login admin/admin123 memunculkan jendela Wajib Ganti Password Bawaan');

  // ========================================================================
  // SKENARIO 2: Tolak password bawaan lain (review123, 9 karakter agar lolos cek panjang); terima password baru >= 8
  // ========================================================================
  await evalJS(`
    const form = document.querySelector('form');
    const inputs = form.querySelectorAll('input[type="password"]');
    window.__e2e.setValue(inputs[0], 'admin123');
    window.__e2e.setValue(inputs[1], 'review123');
    window.__e2e.setValue(inputs[2], 'review123');
    form.requestSubmit();
    return true;
  `);

  await waitFor(
    () => evalJS(`return window.__e2e.hasText('tidak boleh sama dengan password bawaan');`),
    { label: 'pesan penolakan password bawaan review123' }
  );

  // Tunggu lewat debounce autosave (250ms), lalu pastikan admin belum berganti ke PBKDF2
  await sleep(600);
  const dataAfterRejected = readDataJson();
  const adminRejected = dataAfterRejected?.users?.find((u) => u.username === 'admin');
  assert.ok(
    !adminRejected?.passwordHash?.startsWith('pbkdf2$'),
    'Password bawaan review123 seharusnya ditolak'
  );

  const newAdminPass = 'AdminBaru#2026';
  await evalJS(`
    const form = document.querySelector('form');
    const inputs = form.querySelectorAll('input[type="password"]');
    window.__e2e.setValue(inputs[0], 'admin123');
    window.__e2e.setValue(inputs[1], ${JSON.stringify(newAdminPass)});
    window.__e2e.setValue(inputs[2], ${JSON.stringify(newAdminPass)});
    form.requestSubmit();
    return true;
  `);

  await waitFor(() => evalJS(`return !window.__e2e.hasText('Wajib Ganti Password Bawaan');`), {
    label: 'penutupan modal setelah ganti password baru',
  });

  const dataAfterPwd = await waitFor(
    () => {
      const d = readDataJson();
      const adm = d?.users?.find((u) => u.username === 'admin');
      return adm?.passwordHash?.startsWith('pbkdf2$') ? d : null;
    },
    { label: 'data.json menyimpan hash pbkdf2$ untuk admin' }
  );
  assert.ok(dataAfterPwd, 'Hash PBKDF2 admin harus tersimpan di data.json');
  console.log('✓ 2. Password bawaan ditolak; ganti password baru tersimpan sebagai pbkdf2$ di data.json');

  // ========================================================================
  // SKENARIO 3: Login password salah ditolak; login password baru berhasil
  // ========================================================================
  await evalJS(`
    const logoutBtn = document.querySelector('aside button[title="Keluar"]');
    if (!logoutBtn) throw new Error('Tombol Keluar tidak ditemukan');
    logoutBtn.click();
    return true;
  `);

  await waitFor(() => evalJS(`return window.__e2e.hasText('Masuk ke Aplikasi');`), {
    label: 'kembali ke halaman login setelah logout',
  });

  // Coba login dengan password salah
  await evalJS(`
    const form = document.querySelector('form');
    const userInput = form.querySelector('input[type="text"]');
    const passInput = form.querySelector('input[type="password"]');
    window.__e2e.setValue(userInput, 'admin');
    window.__e2e.setValue(passInput, 'PasswordSalah99');
    form.requestSubmit();
    return true;
  `);

  await waitFor(() => evalJS(`return window.__e2e.hasText('Username atau password tidak sesuai');`), {
    label: 'pesan error login password salah',
  });

  // Login dengan password baru
  await evalJS(`
    const form = document.querySelector('form');
    const userInput = form.querySelector('input[type="text"]');
    const passInput = form.querySelector('input[type="password"]');
    window.__e2e.setValue(userInput, 'admin');
    window.__e2e.setValue(passInput, ${JSON.stringify(newAdminPass)});
    form.requestSubmit();
    return true;
  `);

  await waitFor(
    () =>
      evalJS(
        `return Boolean(document.querySelector('aside')) && !window.__e2e.hasText('Wajib Ganti Password Bawaan');`
      ),
    { label: 'masuk dasbor dengan password baru' }
  );
  console.log('✓ 3. Login password salah ditolak; login password baru berhasil');

  // ========================================================================
  // SKENARIO 4: Klik semua 6 menu sidebar tanpa error di console
  // ========================================================================
  const menus = [
    { label: 'Dasbor', expectText: 'Peta Risiko' },
    { label: 'Risk Register', expectText: 'Input Massal (Bulk)' },
    { label: 'Monitoring', expectText: 'Panduan Monitoring' },
    { label: 'Profil & Konteks', expectText: 'Identitas Entitas' },
    { label: 'Checklist MR', expectText: 'Skor Kesiapan Infrastruktur' },
    { label: 'Pengaturan', expectText: 'Matriks & Level Risiko' },
  ];

  for (const menu of menus) {
    await evalJS(`
      const aside = document.querySelector('aside');
      const btn = Array.from(aside.querySelectorAll('button')).find(
        (b) => b.textContent && b.textContent.trim().startsWith(${JSON.stringify(menu.label)})
      );
      if (!btn) throw new Error('Menu sidebar tidak ditemukan: ' + ${JSON.stringify(menu.label)});
      btn.click();
      return true;
    `);
    await waitFor(() => evalJS(`return window.__e2e.hasText(${JSON.stringify(menu.expectText)});`), {
      label: `konten menu ${menu.label}`,
    });
  }
  assert.equal(
    consoleErrors.length,
    0,
    `Ditemukan console error saat navigasi menu: ${consoleErrors.join('; ')}`
  );
  console.log('✓ 4. Semua 6 menu sidebar berhasil dibuka tanpa console error');

  // ========================================================================
  // SKENARIO 5: Tambah satu risiko -> tersimpan di data.json
  // ========================================================================
  const riskStatement = 'Risiko E2E kebocoran pipa utama uji otomatis';

  await evalJS(`
    const btn = window.__e2e.findButtonByText('Tambah Risiko');
    if (!btn) throw new Error('Tombol Tambah Risiko tidak ditemukan');
    btn.click();
    return true;
  `);

  await waitFor(() => evalJS(`return window.__e2e.hasText('Tambah Risiko Baru');`), {
    label: 'modal Tambah Risiko Baru',
  });

  await evalJS(`
    const form = document.querySelector('.fixed form');
    const stmt = form.querySelector('textarea[required]');
    window.__e2e.setValue(stmt, ${JSON.stringify(riskStatement)});
    form.requestSubmit();
    return true;
  `);

  await waitFor(() => evalJS(`return !window.__e2e.hasText('Tambah Risiko Baru');`), {
    label: 'modal Tambah Risiko tertutup',
  });

  const savedRisk = await waitFor(
    () => {
      const d = readDataJson();
      const ws = d?.workspaces?.find((w) => w.id === d.activeWorkspaceId);
      return ws?.risks?.find((r) => r.statement === riskStatement) || null;
    },
    { label: 'risiko baru tersimpan di data.json' }
  );
  assert.ok(savedRisk, 'Risiko baru harus ada di data.json');
  console.log(`✓ 5. Risiko baru (${savedRisk.code}) berhasil ditambahkan & tersimpan di data.json`);

  // ========================================================================
  // SKENARIO 6: Tambah akun password 7 karakter ditolak, 8 karakter diterima
  // ========================================================================
  await evalJS(`
    const aside = document.querySelector('aside');
    const btn = Array.from(aside.querySelectorAll('button')).find(
      (b) => b.textContent && b.textContent.trim().startsWith('Pengaturan')
    );
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return window.__e2e.hasText('Manajemen Pengguna');`), {
    label: 'tab Pengaturan',
  });

  await evalJS(`
    const btn = window.__e2e.findButtonByText('Manajemen Pengguna');
    if (!btn) throw new Error('Sub-tab Manajemen Pengguna tidak ditemukan');
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return window.__e2e.hasText('Tambah Akun Pengguna');`), {
    label: 'sub-tab Manajemen Pengguna',
  });

  // Coba tambah akun dengan password 7 karakter (harus ditolak)
  await evalJS(`
    const form = document.querySelector('main form');
    const nameInput = form.querySelector('input[placeholder*="Budi"]');
    const userInput = form.querySelector('input[placeholder*="unit_keu"]');
    const passInput = form.querySelector('input[type="password"]');
    window.__e2e.setValue(nameInput, 'Operator Uji 7');
    window.__e2e.setValue(userInput, 'uji_pendek');
    window.__e2e.setValue(passInput, '1234567');
    form.requestSubmit();
    return true;
  `);

  // Tunggu lebih lama dari debounce autosave (250ms) dan pastikan tidak tersimpan
  await sleep(600);
  const dataAfterShort = readDataJson();
  assert.equal(
    dataAfterShort?.users?.some((u) => u.username === 'uji_pendek'),
    false,
    'Akun dengan password 7 karakter seharusnya ditolak'
  );

  // Tambah akun dengan password 8 karakter (harus diterima)
  await evalJS(`
    const form = document.querySelector('main form');
    const nameInput = form.querySelector('input[placeholder*="Budi"]');
    const userInput = form.querySelector('input[placeholder*="unit_keu"]');
    const passInput = form.querySelector('input[type="password"]');
    window.__e2e.setValue(nameInput, 'Operator Uji 8');
    window.__e2e.setValue(userInput, 'uji_valid');
    window.__e2e.setValue(passInput, 'Aman1234');
    form.requestSubmit();
    return true;
  `);

  const createdUser = await waitFor(
    () => {
      const d = readDataJson();
      return d?.users?.find((u) => u.username === 'uji_valid') || null;
    },
    { label: 'akun uji_valid tersimpan di data.json' }
  );
  assert.ok(
    createdUser.passwordHash.startsWith('pbkdf2$'),
    'Password akun baru harus memakai hash pbkdf2$'
  );
  console.log('✓ 6. Tambah akun password 7 karakter ditolak; 8 karakter diterima & tersimpan');

  // ========================================================================
  // SKENARIO 7: Audit trail mencatat risiko baru & menggabungkan ketikan Catatan Reviu
  // ========================================================================
  const auditOf = (riskId) => {
    const d = readDataJson();
    const ws = d?.workspaces?.find((w) => w.id === d.activeWorkspaceId);
    return (ws?.auditLog || []).filter((e) => e.riskId === riskId);
  };
  assert.ok(
    auditOf(savedRisk.id).some((e) => e.action === 'tambah' && e.user === 'admin'),
    'Penambahan risiko harus tercatat di auditLog atas nama admin'
  );

  // Monitoring hanya menampilkan risiko yang punya RTP: pakai risiko contoh rsk-1
  const monRisk = (() => {
    const d = readDataJson();
    return d.workspaces.find((w) => w.id === d.activeWorkspaceId).risks.find((r) => r.id === 'rsk-1');
  })();
  assert.ok(monRisk, 'Risiko contoh rsk-1 harus ada');

  await evalJS(`
    const btn = Array.from(document.querySelectorAll('aside button')).find(
      (b) => b.textContent && b.textContent.trim().startsWith('Monitoring')
    );
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return window.__e2e.hasText(${JSON.stringify(monRisk.code)});`), {
    label: 'baris risiko di Monitoring',
  });
  // Simulasikan mengetik huruf demi huruf
  for (const text of ['C', 'Ca', 'Cat', 'Catatan E2E']) {
    await evalJS(`
      const row = Array.from(document.querySelectorAll('tr')).find((tr) =>
        tr.innerText.includes(${JSON.stringify(monRisk.code)})
      );
      const area = row && row.querySelector('textarea[placeholder^="Catatan evaluasi"]');
      window.__e2e.setValue(area, ${JSON.stringify(text)});
      return true;
    `);
    await sleep(80);
  }
  const reviewEntries = await waitFor(
    () => {
      const entries = auditOf(monRisk.id).filter((e) =>
        e.changes.some((c) => c.field === 'reviewNotes')
      );
      return entries.length > 0 && entries[entries.length - 1].changes[0].to === 'Catatan E2E'
        ? entries
        : null;
    },
    { label: 'perubahan Catatan Reviu tercatat di auditLog' }
  );
  assert.equal(reviewEntries.length, 1, 'Ketikan beruntun harus digabung menjadi satu entri');
  assert.equal(
    reviewEntries[0].changes[0].from,
    monRisk.reviewNotes,
    'Entri gabungan harus menyimpan nilai Catatan Reviu sebelum diketik'
  );

  await evalJS(`
    document.querySelector('button[title="Riwayat Perubahan Risiko"]').click();
    return true;
  `);
  await waitFor(
    () =>
      evalJS(`
        const dlg = document.querySelector('[role="dialog"]');
        return Boolean(dlg && dlg.innerText.includes(${JSON.stringify(savedRisk.code)}) && dlg.innerText.includes('Catatan E2E'));
      `),
    { label: 'modal Riwayat Perubahan menampilkan entri' }
  );
  console.log('✓ 7. Audit trail mencatat risiko baru, menggabungkan ketikan, dan tampil di modal Riwayat');

  // Tutup modal Riwayat Perubahan sebelum lanjut ke Skenario 8
  await evalJS(`
    const dlg = document.querySelector('[role="dialog"]');
    const closeBtn = dlg && Array.from(dlg.querySelectorAll('button')).find(
      (b) => b.textContent && b.textContent.trim() === 'Tutup'
    );
    if (closeBtn) closeBtn.click();
    return true;
  `);

  // ========================================================================
  // SKENARIO 8: Backup ke folder kedua (validasi path, Backup sekarang, offline error)
  // ========================================================================
  const primaryDir = path.join(tmpDocuments, 'MR Mandiri');
  const invalidNonExist = path.join(tmpDir, 'folder-tidak-ada');
  const invalidInsidePrimary = path.join(primaryDir, 'backup');

  const rejectRelative = await evalJS(
    `return window.electronAPI.setSecondaryBackupPath('backup/relatif');`
  );
  assert.equal(rejectRelative.success, false, 'Path relatif harus ditolak');

  const rejectMissing = await evalJS(
    `return window.electronAPI.setSecondaryBackupPath(${JSON.stringify(invalidNonExist)});`
  );
  assert.equal(rejectMissing.success, false, 'Path tidak ada harus ditolak');

  const rejectPrimary = await evalJS(
    `return window.electronAPI.setSecondaryBackupPath(${JSON.stringify(invalidInsidePrimary)});`
  );
  assert.equal(rejectPrimary.success, false, 'Path di dalam Documents\\MR Mandiri harus ditolak');

  // Atur folder kedua yang valid lewat IPC
  const tmpSecondary = path.join(tmpDir, 'secondary-backup');
  fs.mkdirSync(tmpSecondary, { recursive: true });
  const setOk = await evalJS(
    `return window.electronAPI.setSecondaryBackupPath(${JSON.stringify(tmpSecondary)});`
  );
  assert.equal(setOk.success, true, 'Folder kedua valid harus diterima');

  // Buka Pengaturan -> Bobot Checklist & Data -> klik "Backup sekarang"
  await evalJS(`
    const btn = Array.from(document.querySelectorAll('aside button')).find(
      (b) => b.textContent && b.textContent.trim().startsWith('Pengaturan')
    );
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return window.__e2e.hasText('Bobot Checklist & Data');`), {
    label: 'tab Pengaturan untuk backup kedua',
  });
  await evalJS(`
    const btn = window.__e2e.findButtonByText('Bobot Checklist & Data');
    if (!btn) throw new Error('Sub-tab Bobot Checklist & Data tidak ditemukan');
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return window.__e2e.hasText('Backup ke Folder Kedua');`), {
    label: 'kartu Backup ke Folder Kedua',
  });

  await evalJS(`
    const btn = window.__e2e.findButtonByText('Backup sekarang');
    if (!btn) throw new Error('Tombol Backup sekarang tidak ditemukan');
    btn.click();
    return true;
  `);

  const today = new Date().toLocaleDateString('sv-SE');
  const secondaryFile = path.join(tmpSecondary, 'MR Mandiri Backup', `data-${today}.json`);
  await waitFor(() => fs.existsSync(secondaryFile), {
    label: 'file backup harian di folder kedua',
  });

  assert.equal(
    fs.readFileSync(secondaryFile, 'utf8'),
    fs.readFileSync(dataFilePath, 'utf8'),
    'Isi file backup kedua harus sama persis dengan data.json'
  );
  const cfgAfterSuccess = await evalJS(`return window.electronAPI.getSecondaryBackupConfig();`);
  assert.ok(cfgAfterSuccess.lastSuccessAt, 'lastSuccessAt harus tercatat');
  assert.equal(cfgAfterSuccess.lastError, null, 'lastError harus null saat berhasil');

  // Simulasikan folder kedua tidak ada (flashdisk dicabut / jaringan offline), lalu ubah data
  const tmpOffline = path.join(tmpDir, 'offline-drive');
  fs.mkdirSync(tmpOffline, { recursive: true });
  const setOffline = await evalJS(
    `return window.electronAPI.setSecondaryBackupPath(${JSON.stringify(tmpOffline)});`
  );
  assert.equal(setOffline.success, true, 'Folder offline sementara harus diterima sebelum dihapus');
  fs.rmSync(tmpOffline, { recursive: true, force: true });

  // Ubah data di Profil & Konteks agar memicu autosave data.json
  await evalJS(`
    const btn = Array.from(document.querySelectorAll('aside button')).find(
      (b) => b.textContent && b.textContent.trim().startsWith('Profil & Konteks')
    );
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return window.__e2e.hasText('Identitas Entitas');`), {
    label: 'halaman Profil & Konteks',
  });

  const updatedPic = 'Direktur Uji Backup Offline';
  await evalJS(`
    const inputs = document.querySelectorAll('main input[type="text"]');
    const picInput = inputs[2];
    window.__e2e.setValue(picInput, ${JSON.stringify(updatedPic)});
    return true;
  `);

  // Pastikan data.json utama tetap tersimpan meskipun folder kedua offline
  await waitFor(
    () => {
      const d = readDataJson();
      const ws = d?.workspaces?.find((w) => w.id === d.activeWorkspaceId);
      return ws?.profile?.picName === updatedPic;
    },
    { label: 'data.json tetap tersimpan saat folder kedua tidak ada' }
  );

  // Pastikan status di config.json mencatat error backup kedua
  const cfgAfterError = await waitFor(
    async () => {
      const c = await evalJS(`return window.electronAPI.getSecondaryBackupConfig();`);
      return c && c.lastError && c.lastErrorAt ? c : null;
    },
    { label: 'status error backup kedua tercatat di config.json' }
  );
  assert.ok(cfgAfterError.lastError, 'lastError harus terisi saat folder kedua tidak ada');
  console.log('✓ 8. Backup folder kedua: validasi path, Backup sekarang, dan penanganan folder offline lulus');

  // ========================================================================
  // SKENARIO 9: Folder jaringan tak terjangkau tidak membekukan penyimpanan utama
  // (akses sinkron ke UNC offline bisa memblokir proses utama ±20 detik)
  // ========================================================================
  if (process.platform === 'win32') {
    const configPath = path.join(tmpUserData, 'config.json');
    const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    cfg.secondaryBackup = {
      path: '\\\\10.255.255.1\\mr-mandiri-tidak-ada',
      lastSuccessAt: null,
      lastError: null,
      lastErrorAt: null,
    };
    fs.writeFileSync(configPath, JSON.stringify(cfg), 'utf8');

    for (const [i, pic] of ['PIC Uji Jaringan 1', 'PIC Uji Jaringan 2', 'PIC Uji Jaringan 3'].entries()) {
      const started = Date.now();
      await evalJS(`
        const inputs = document.querySelectorAll('main input[type="text"]');
        window.__e2e.setValue(inputs[2], ${JSON.stringify(pic)});
        return true;
      `);
      await waitFor(
        () => {
          const d = readDataJson();
          const ws = d?.workspaces?.find((w) => w.id === d.activeWorkspaceId);
          return ws?.profile?.picName === pic;
        },
        { timeout: 3000, label: `penyimpanan ke-${i + 1} saat folder jaringan tak terjangkau (maks 3 dtk)` }
      );
      assert.ok(Date.now() - started < 3000, 'Penyimpanan utama tidak boleh tertahan backup kedua');
    }
    console.log('✓ 9. Folder jaringan tak terjangkau tidak memperlambat penyimpanan data.json');
  } else {
    console.log('- 9. Dilewati (khusus Windows/UNC)');
  }

  // ========================================================================
  // SKENARIO 10: Ekspor Riwayat Perubahan Risiko (audit trail) ke Excel (.xlsx)
  // ========================================================================
  const auditExportPath = path.join(tmpDir, 'riwayat-audit.xlsx');
  let downloadState = null;
  let suggestedFilename = '';

  win.webContents.session.once('will-download', (_event, item) => {
    suggestedFilename = item.getFilename();
    item.setSavePath(auditExportPath);
    item.once('done', (_e, state) => {
      downloadState = state;
    });
  });

  await evalJS(`
    const btn = document.querySelector('button[title="Riwayat Perubahan Risiko"]');
    if (!btn) throw new Error('Tombol Riwayat Perubahan Risiko tidak ditemukan');
    btn.click();
    return true;
  `);

  await waitFor(
    () =>
      evalJS(`
        const dlg = document.querySelector('[role="dialog"]');
        return Boolean(dlg && dlg.innerText.includes('Ekspor Excel'));
      `),
    { label: 'modal Riwayat Perubahan dengan tombol Ekspor Excel' }
  );

  await evalJS(`
    const dlg = document.querySelector('[role="dialog"]');
    const btn = Array.from(dlg.querySelectorAll('button')).find(
      (b) => b.textContent && b.textContent.includes('Ekspor Excel')
    );
    if (!btn) throw new Error('Tombol Ekspor Excel di modal Riwayat tidak ditemukan');
    btn.click();
    return true;
  `);

  await waitFor(() => downloadState === 'completed' && fs.existsSync(auditExportPath), {
    label: 'unduhan file Excel riwayat audit selesai',
  });
  assert.match(
    suggestedFilename,
    /^Riwayat_Perubahan_Risiko_.+_\d{4}-\d{2}-\d{2}\.xlsx$/,
    `Nama file ekspor tidak sesuai pola: ${suggestedFilename}`
  );

  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(auditExportPath);
  const ws = wb.getWorksheet('Riwayat_Perubahan') || wb.worksheets[0];
  assert.ok(ws, 'Worksheet Riwayat_Perubahan harus ada di file .xlsx');

  const headerRow = ws.getRow(4);
  const headers = [];
  for (let c = 1; c <= 9; c++) headers.push(headerRow.getCell(c).value);
  assert.deepEqual(headers, [
    'No',
    'Waktu',
    'Pengguna',
    'Aksi',
    'Kode Risiko',
    'Pernyataan Risiko',
    'Field',
    'Nilai Sebelum',
    'Nilai Sesudah',
  ]);

  const exportedRows = [];
  for (let r = 5; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    exportedRows.push({
      no: row.getCell(1).value,
      time: row.getCell(2).value,
      user: row.getCell(3).value,
      action: row.getCell(4).value,
      riskCode: row.getCell(5).value,
      statement: row.getCell(6).value,
      field: row.getCell(7).value,
      from: row.getCell(8).value,
      to: row.getCell(9).value,
    });
  }

  assert.ok(
    exportedRows.some((r) => r.riskCode === savedRisk.code && r.action === 'Tambah'),
    'File Excel harus memuat baris penambahan risiko dari skenario 5'
  );
  assert.ok(
    exportedRows.some(
      (r) =>
        r.riskCode === monRisk.code &&
        r.field === 'Catatan Reviu' &&
        r.to === 'Catatan E2E'
    ),
    'File Excel harus memuat baris perubahan Catatan Reviu dari skenario 7'
  );
  // Sel Waktu harus menampilkan jam lokal (ExcelJS membaca serial Excel sebagai UTC)
  const reviewRow = exportedRows.find(
    (r) => r.riskCode === monRisk.code && r.field === 'Catatan Reviu' && r.to === 'Catatan E2E'
  );
  const reviewEntry = auditOf(monRisk.id)
    .filter((e) => e.changes.some((c) => c.field === 'reviewNotes'))
    .pop();
  const at = new Date(reviewEntry.at);
  const expectedLocal = new Date(at.getTime() - at.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  assert.equal(
    reviewRow.time.toISOString().slice(0, 16),
    expectedLocal,
    'Kolom Waktu di Excel harus jam lokal, bukan UTC'
  );
  console.log('✓ 10. Ekspor Riwayat Perubahan Risiko ke Excel (.xlsx) valid, lengkap, dan jam lokal benar');

  // Helper tangkap unduhan file ke folder sementara
  const captureDownload = async (savePath, triggerFn) => {
    let state = null;
    let filename = '';
    win.webContents.session.once('will-download', (_event, item) => {
      filename = item.getFilename();
      item.setSavePath(savePath);
      item.once('done', (_e, s) => {
        state = s;
      });
    });
    await triggerFn();
    await waitFor(() => state === 'completed' && fs.existsSync(savePath), {
      label: `unduhan ${path.basename(savePath)} selesai`,
    });
    return { savePath, filename };
  };

  // Tutup modal Riwayat Perubahan dari skenario 10
  await evalJS(`
    const dlg = document.querySelector('[role="dialog"]');
    const closeBtn = dlg && dlg.querySelector('button[aria-label="Tutup"]');
    if (closeBtn) closeBtn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return !document.querySelector('[role="dialog"]');`), {
    label: 'modal Riwayat Perubahan tertutup',
  });

  // ========================================================================
  // SKENARIO 11: Simpan PDF
  // ========================================================================
  await evalJS(`
    const header = document.querySelector('header');
    const btn = Array.from(header.querySelectorAll('button')).find(
      (b) => b.textContent && b.textContent.trim().includes('Cetak PDF')
    );
    if (!btn) throw new Error('Tombol Cetak PDF di header tidak ditemukan');
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return window.__e2e.hasText('Ekspor & Cetak PDF');`), {
    label: 'modal Ekspor & Cetak PDF',
  });

  await evalJS(`
    const btn = window.__e2e.findButtonByText('Pratinjau & Cetak PDF');
    if (!btn) throw new Error('Tombol Pratinjau & Cetak PDF tidak ditemukan');
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return window.__e2e.hasText('Kembali ke Aplikasi');`), {
    label: 'halaman Pratinjau Cetak PDF',
  });

  const pdfPath = path.join(tmpDir, 'risk-register-e2e.pdf');
  const origShowSaveDialog = dialog.showSaveDialog;
  dialog.showSaveDialog = async () => ({ canceled: false, filePath: pdfPath });
  try {
    await evalJS(`
      const btn = window.__e2e.findButtonByText('Simpan PDF');
      if (!btn) throw new Error('Tombol Simpan PDF tidak ditemukan');
      btn.click();
      return true;
    `);
    await waitFor(() => fs.existsSync(pdfPath) && fs.statSync(pdfPath).size > 0, {
      label: 'file PDF selesai disimpan',
    });
  } finally {
    dialog.showSaveDialog = origShowSaveDialog;
  }

  const pdfBytes = fs.readFileSync(pdfPath);
  assert.equal(pdfBytes.subarray(0, 4).toString('ascii'), '%PDF', 'File PDF harus diawali %PDF');
  assert.ok(
    pdfBytes.length > 10 * 1024,
    `Ukuran file PDF terlalu kecil (${pdfBytes.length} byte, minimal > 10 KB)`
  );

  await evalJS(`
    const btn = window.__e2e.findButtonByText('Kembali ke Aplikasi');
    if (!btn) throw new Error('Tombol Kembali ke Aplikasi tidak ditemukan');
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return Boolean(document.querySelector('aside'));`), {
    label: 'kembali ke aplikasi dari pratinjau PDF',
  });
  console.log(`✓ 11. Simpan PDF berhasil (%PDF, ${Math.round(pdfBytes.length / 1024)} KB)`);

  // ========================================================================
  // SKENARIO 12: Ekspor Excel 4 sheet (Kertas Kerja MR)
  // ========================================================================
  const excel4Path = path.join(tmpDir, 'kertas-kerja-4sheet.xlsx');
  await captureDownload(excel4Path, () =>
    evalJS(`
      const header = document.querySelector('header');
      const btn = Array.from(header.querySelectorAll('button')).find(
        (b) => b.textContent && b.textContent.trim().includes('Ekspor Excel')
      );
      if (!btn) throw new Error('Tombol Ekspor Excel di header tidak ditemukan');
      btn.click();
      return true;
    `)
  );

  const wb4 = new ExcelJS.Workbook();
  await wb4.xlsx.readFile(excel4Path);
  const sheetNames = wb4.worksheets.map((s) => s.name);
  for (const expectedName of [
    'Checklist_Infrastruktur',
    'Risk_Register',
    'Kejadian_Risiko',
    'Parameter_Matriks',
  ]) {
    assert.ok(sheetNames.includes(expectedName), `Sheet ${expectedName} harus ada di Excel 4 sheet`);
  }

  const currentDataForExcel = readDataJson();
  const activeWsForExcel = currentDataForExcel.workspaces.find(
    (w) => w.id === currentDataForExcel.activeWorkspaceId
  );
  const wsRisk = wb4.getWorksheet('Risk_Register');
  const riskCodesInExcel = [];
  for (let r = 5; r <= wsRisk.rowCount; r++) {
    const code = wsRisk.getRow(r).getCell(1).value;
    if (code) riskCodesInExcel.push(String(code));
  }
  assert.equal(
    riskCodesInExcel.length,
    activeWsForExcel.risks.length,
    'Jumlah baris data Risk_Register harus sama dengan jumlah risiko di data.json'
  );
  assert.ok(
    riskCodesInExcel.includes(savedRisk.code),
    `Kode risiko ${savedRisk.code} dari skenario 5 harus ada di sheet Risk_Register`
  );
  console.log(`✓ 12. Ekspor Excel 4 sheet valid (${riskCodesInExcel.length} baris risiko)`);

  // ========================================================================
  // SKENARIO 13: Backup & Restore JSON (termasuk uji file tidak valid)
  // ========================================================================
  // 13a. Backup JSON
  const backupPath = path.join(tmpDir, 'backup-e2e.json');
  await captureDownload(backupPath, () =>
    evalJS(`
      const btn = document.querySelector('header button[title="Backup JSON"]');
      if (!btn) throw new Error('Tombol Backup JSON tidak ditemukan');
      btn.click();
      return true;
    `)
  );

  const backupJsonStr = fs.readFileSync(backupPath, 'utf8');
  const backupObj = JSON.parse(backupJsonStr);
  for (const key of ['profile', 'settings', 'checklists', 'risks', 'auditLog', 'users']) {
    assert.ok(key in backupObj, `Backup JSON harus memiliki field "${key}"`);
  }
  assert.ok(Array.isArray(backupObj.risks) && backupObj.risks.some((r) => r.id === savedRisk.id));
  assert.ok(Array.isArray(backupObj.auditLog) && backupObj.auditLog.length > 0);
  const picBeforeRestore = backupObj.profile.picName;
  const auditIdsBeforeRestore = backupObj.auditLog.map((e) => e.id);

  // 13b. Ubah data: hapus 1 risiko (savedRisk) lewat UI + ubah nama PIC di Profil
  await evalJS(`
    const btn = Array.from(document.querySelectorAll('aside button')).find(
      (b) => b.textContent && b.textContent.trim().startsWith('Risk Register')
    );
    if (!btn) throw new Error('Menu Risk Register tidak ditemukan');
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return window.__e2e.hasText(${JSON.stringify(savedRisk.code)});`), {
    label: 'baris risiko di Risk Register sebelum dihapus',
  });

  await evalJS(`
    const row = Array.from(document.querySelectorAll('tr')).find((tr) =>
      tr.innerText.includes(${JSON.stringify(savedRisk.code)})
    );
    const delBtn = row && row.querySelector('button[title="Hapus risiko"]');
    if (!delBtn) throw new Error('Tombol Hapus risiko tidak ditemukan');
    delBtn.click();
    return true;
  `);
  await waitFor(
    () => evalJS(`return window.__e2e.hasText(${JSON.stringify(`Hapus Risiko ${savedRisk.code}?`)});`),
    { label: 'dialog konfirmasi hapus risiko' }
  );
  await evalJS(`
    const btn = window.__e2e.findButtonByText('Hapus Risiko');
    if (!btn) throw new Error('Tombol konfirmasi Hapus Risiko tidak ditemukan');
    btn.click();
    return true;
  `);

  await evalJS(`
    const btn = Array.from(document.querySelectorAll('aside button')).find(
      (b) => b.textContent && b.textContent.trim().startsWith('Profil & Konteks')
    );
    btn.click();
    return true;
  `);
  await waitFor(() => evalJS(`return window.__e2e.hasText('Identitas Entitas');`), {
    label: 'halaman Profil untuk ubah PIC sebelum restore',
  });

  const tempPic = 'PIC Sementara Sebelum Restore';
  await evalJS(`
    const inputs = document.querySelectorAll('main input[type="text"]');
    window.__e2e.setValue(inputs[2], ${JSON.stringify(tempPic)});
    return true;
  `);

  await waitFor(
    () => {
      const d = readDataJson();
      const ws = d?.workspaces?.find((w) => w.id === d.activeWorkspaceId);
      return (
        ws &&
        ws.profile.picName === tempPic &&
        !ws.risks.some((r) => r.id === savedRisk.id)
      );
    },
    { label: 'penghapusan risiko & perubahan PIC tersimpan di data.json' }
  );

  // Helper kirim file ke <input type="file" accept=".json"> lewat DataTransfer
  const dispatchRestoreFile = (content, fileName = 'backup.json') =>
    evalJS(`
      const input = document.querySelector('input[type="file"][accept=".json"]');
      if (!input) throw new Error('Input file restore JSON tidak ditemukan');
      const dt = new DataTransfer();
      dt.items.add(new File([${JSON.stringify(content)}], ${JSON.stringify(fileName)}, { type: 'application/json' }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    `);

  // 13c. Restore dari file backup (a)
  await dispatchRestoreFile(backupJsonStr, 'backup-e2e.json');

  const dataAfterRestore = await waitFor(
    () => {
      const d = readDataJson();
      const ws = d?.workspaces?.find((w) => w.id === d.activeWorkspaceId);
      return ws &&
        ws.profile.picName === picBeforeRestore &&
        ws.risks.some((r) => r.id === savedRisk.id)
        ? d
        : null;
    },
    { label: 'data.json kembali sesuai backup setelah restore' }
  );

  // Admin tetap login (tidak terlempar ke halaman login)
  const stillLoggedIn = await evalJS(
    `return Boolean(document.querySelector('aside')) && !window.__e2e.hasText('Masuk ke Aplikasi');`
  );
  assert.equal(stillLoggedIn, true, 'Admin harus tetap login setelah restore JSON');

  // Riwayat dari backup ada, dan entri baru akibat restore tercatat di atasnya
  const restoredWs = dataAfterRestore.workspaces.find(
    (w) => w.id === dataAfterRestore.activeWorkspaceId
  );
  const restoredAuditIds = (restoredWs.auditLog || []).map((e) => e.id);
  for (const oldId of auditIdsBeforeRestore) {
    assert.ok(restoredAuditIds.includes(oldId), `Entri audit backup ${oldId} harus tetap ada`);
  }
  assert.ok(
    restoredWs.auditLog.length > auditIdsBeforeRestore.length,
    'Entri baru akibat restore harus tercatat di atas riwayat backup'
  );
  const newestAudit = restoredWs.auditLog[restoredWs.auditLog.length - 1];
  assert.equal(
    newestAudit.riskId,
    savedRisk.id,
    'Entri audit terbaru pasca restore harus mencatat risiko yang dipulihkan'
  );

  // 13d. Restore file bukan JSON valid & JSON tanpa field "risks"
  const rawBeforeInvalid = fs.readFileSync(dataFilePath, 'utf8');

  await dispatchRestoreFile('{ bukan json valid', 'rusak.json');
  await waitFor(() => evalJS(`return window.__e2e.hasText('Gagal membaca file JSON');`), {
    label: 'pesan error untuk file bukan JSON valid',
  });
  await sleep(450);
  assert.equal(
    fs.readFileSync(dataFilePath, 'utf8'),
    rawBeforeInvalid,
    'data.json tidak boleh berubah saat restore file bukan JSON valid'
  );

  const missingRisksJson = JSON.stringify({
    profile: backupObj.profile,
    checklists: backupObj.checklists,
  });
  await dispatchRestoreFile(missingRisksJson, 'tanpa-risks.json');
  await waitFor(
    () => evalJS(`return window.__e2e.hasText('Format file backup JSON tidak valid');`),
    { label: 'pesan error untuk JSON tanpa field risks' }
  );
  await sleep(450);
  assert.equal(
    fs.readFileSync(dataFilePath, 'utf8'),
    rawBeforeInvalid,
    'data.json tidak boleh berubah saat restore JSON tanpa field risks'
  );
  console.log('✓ 13. Backup & Restore JSON lulus (termasuk audit restore & penolakan file tidak valid)');

  assert.equal(
    consoleErrors.length,
    0,
    `Ditemukan console error selama pengujian: ${consoleErrors.join('; ')}`
  );
}

app.whenReady().then(async () => {
  let exitCode = 0;
  try {
    const win = await waitFor(() => BrowserWindow.getAllWindows()[0], {
      label: 'jendela utama Electron',
    });

    if (win.webContents.isLoading()) {
      await new Promise((resolve, reject) => {
        win.webContents.once('did-finish-load', resolve);
        win.webContents.once('did-fail-load', (_e, code, desc) =>
          reject(new Error(`Gagal memuat halaman: ${code} ${desc}`))
        );
      });
    }

    await runTests(win);
    console.log('\nSemua skenario E2E lulus.');
  } catch (err) {
    console.error('\n✗ Tes E2E gagal:', err);
    exitCode = 1;
  } finally {
    for (const w of BrowserWindow.getAllWindows()) {
      w.destroy();
    }
    if (ownedTmp) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      } catch {
        // Pada Windows, beberapa file lock Chromium di userData bisa baru dilepas saat proses keluar
      }
    }
    app.exit(exitCode);
  }
});
