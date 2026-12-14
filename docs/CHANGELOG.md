# Log Perubahan

Format: terbaru di atas. Versi aplikasi tetap `2.0.1` (lihat `package.json`) sampai rilis berikutnya; perubahan di bawah "Belum dirilis" belum masuk installer.

## Belum dirilis

### Keamanan
- Diputuskan **tidak** mengenkripsi `data.json` di aplikasi (risiko kehilangan data saat pindah komputer); rekomendasi BitLocker dicatat di `docs/KEAMANAN.md`.
- Panjang minimal password naik dari 4 ke 8 karakter (`MIN_PASSWORD_LENGTH`) untuk tambah akun, reset, dan ganti password.
- **Hash password diganti ke PBKDF2-SHA256** (600.000 iterasi, salt acak 16 byte, Web Crypto). Format tersimpan: `pbkdf2$<iterasi>$<salt hex>$<hash hex>`. Hash lama (cyrb53, non-kriptografis) masih diterima saat login lalu otomatis dimigrasikan ke PBKDF2 — kecuali password bawaan. (`6cd50e8`)
- **Password bawaan wajib diganti.** Akun yang masih memakai `admin123` / `unit123` / `review123` langsung ditahan jendela "Wajib Ganti Password Bawaan" setelah login; hanya bisa ganti password atau Keluar. Password bawaan ditolak sebagai password baru, saat tambah akun, dan saat reset oleh admin. (`ba5f5f0`, `6cd50e8`)

### Fitur
- **Ekspor Riwayat Perubahan Risiko (audit trail) ke Excel (`.xlsx`)**: tombol **Ekspor Excel** di header modal Riwayat Perubahan Risiko (semua peran, memakai `useBusy`, mengekspor seluruh entri yang cocok dengan pencarian saat itu tanpa batas 300). Logika perataan baris per perubahan field di `buildAuditExportRows` (`src/utils/auditLog.js`) + unit test; pembuatan `.xlsx` di `exportAuditLogToExcel` (`src/utils/excelExport.js`) dengan kolom `Waktu` bertipe Date (`dd/mm/yyyy hh:mm`), header beku, autofilter, dan semua teks ditulis sebagai string biasa (bukan formula). Diverifikasi di skenario 10 `e2e/smoke.cjs`. Perbaikan: jam di kolom Waktu sempat mundur 8 jam (ExcelJS menulis UTC) — kini digeser ke jam lokal (`toExcelLocalDate`); kegagalan ekspor menampilkan toast.
- **Backup ke folder kedua (jaringan/OneDrive/flashdisk)**: admin dapat memilih folder tujuan di **Pengaturan → Bobot Checklist & Data** (khusus Electron). Path dan status (`lastSuccessAt`, `lastError`, `lastErrorAt`) disimpan khusus per komputer di `userData/config.json`, terpisah dari `data.json`. Salinan ditulis atomik ke `<folder>\MR Mandiri Backup\data-YYYY-MM-DD.json` (30 terbaru) secara asynchronous di latar belakang agar kegagalan/jaringan offline tidak mengganggu penyimpanan utama; tersedia pula tombol **Backup sekarang** dan **Nonaktifkan**. Validasi path dilakukan di proses utama (`electron/backupUtils.cjs` + unit test + skenario 8 di `e2e/smoke.cjs`).
- Perbaikan backup folder kedua: folder jaringan offline tidak lagi membekukan aplikasi ±21 detik per perubahan; penyalinan tidak lagi mengunci `data.json` (simpan utama sempat bisa gagal `EPERM`); percobaan ulang dibatasi tiap 10 menit. Skenario E2E 9 menguji penyimpanan tetap < 3 detik dengan folder UNC tak terjangkau.
- **Audit trail perubahan risiko**: setiap tambah/ubah/hapus risiko (form, inline Monitoring, impor massal, kejadian risiko, residual aktual, format kode, restore) tercatat dengan pengguna, waktu, dan nilai sebelum → sesudah di `auditLog` workspace. Dilihat lewat tombol "Riwayat Perubahan Risiko" di header (semua peran, dengan pencarian). Ikut di Backup/Restore JSON.
- Tombol login, tambah akun, reset dan ganti password dikunci ("Memproses…") selama hashing, mencegah klik ganda. Hook `src/hooks/useBusy.js`.
- **Data disimpan ke file**, bukan hanya `localStorage`: `Documents\MR Mandiri\data.json`, ditulis atomik (file `.tmp` lalu rename). Backup harian `backup\data-YYYY-MM-DD.json`, disimpan 30 hari terakhir. Data lama dari `localStorage` otomatis dipindah ke file saat pertama kali dibuka. (`30bfe66`)

### Struktur kode
- `App.jsx` dipecah dari ~1400 menjadi ~510 baris: logika dipindah ke hooks di `src/hooks/` (`useAuth`, `useRiskActions`, `useSettingsActions`, dst.), perhitungan dasbor ke `src/utils/metrics.js`. (`c5409c3`)
- `SettingsView.jsx` dipecah menjadi sub-tab di `src/components/views/settings/`. Akibatnya: isian form yang belum disimpan di Pengaturan ter-reset saat pindah sub-tab. (`c5409c3`)
- Tes Vitest (`npm test`) untuk perhitungan risiko, metrik dasbor, impor massal, dan hash password. (`4b15726`, `6cd50e8`)
- Tes E2E Electron (`npm run test:e2e`, `e2e/smoke.cjs`, 13 skenario) tanpa dependensi baru: menguji alur login, wajib ganti password bawaan, hash `pbkdf2$`, navigasi semua menu sidebar tanpa error console, simpan risiko ke `data.json`, validasi panjang password tambah akun, audit trail, backup folder kedua & UNC offline, ekspor Excel riwayat audit, simpan PDF (`%PDF`), ekspor Excel Kertas Kerja MR (4 sheet), serta backup & restore JSON (termasuk penolakan file tidak valid) pada folder sementara terisolasi.
- Lint oxlint (`npm run lint`). (`03fd674`)

### Bersih-bersih
- Repo git dibuat, `release/` dan `dist/` di-ignore, aset template Vite yang tidak dipakai dihapus, dependensi build dipindah ke `devDependencies`. (`03fd674`)

## 2.0.1
Versi awal saat repo dibuat. Catatan rilis lama ada di `release/release note.txt` (folder `release/` tidak masuk git).
