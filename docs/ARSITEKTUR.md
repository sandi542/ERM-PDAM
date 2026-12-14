# Arsitektur & Model Data

## Gambaran umum

Aplikasi manajemen risiko (ERM) offline untuk PDAM/Perumda Air Minum. Satu proses renderer React (Vite) di dalam Electron; tidak ada server atau database. Semua data ada di satu objek JSON yang disimpan ke file.

| Lapisan | Lokasi | Isi |
|---|---|---|
| Proses utama Electron | `electron/main.cjs`, `electron/backupUtils.cjs` | Jendela, simpan/muat `data.json`, backup harian & folder kedua, `config.json`, simpan PDF |
| Jembatan | `electron/preload.cjs` | `window.electronAPI` (contextIsolation aktif, nodeIntegration mati) |
| State & penyimpanan | `src/hooks/useAppStorage.js` | Muat data awal, autosave debounce 250 ms, flush saat jendela ditutup |
| Logika fitur | `src/hooks/use*.js` | Handler per fitur; dipanggil dari `App.jsx` |
| Perhitungan murni | `src/utils/` | Skor/level risiko, kode risiko, metrik dasbor, impor CSV, Excel, hash password |
| Tampilan | `src/components/` | `auth`, `layout`, `modals`, `print`, `views` (+ `views/settings/`) |
| Bawaan | `src/constants/defaults.js` | Pengaturan, akun, risiko & checklist contoh, kunci storage |

`App.jsx` hanya merangkai hooks dan komponen; tambahkan logika baru di hook/utils, bukan di `App.jsx`.

## API Electron (`window.electronAPI`)

| Fungsi | Kanal IPC | Jenis | Keterangan |
|---|---|---|---|
| `loadData()` | `data-load` | sync | Isi `data.json` sebagai teks, atau `null` |
| `saveData(json)` | `data-save` | async | `{ success, error }`; validasi string non-kosong & JSON valid |
| `saveDataSync(json)` | `data-save-sync` | sync | Dipakai saat `beforeunload` |
| `savePdf(opts)` | `save-pdf` | async | Cetak halaman ke PDF lewat dialog simpan |
| `getSecondaryBackupConfig()` | `secondary-backup-get` | async | Baca `{ path, lastSuccessAt, lastError, lastErrorAt }` dari `config.json` |
| `chooseSecondaryBackupFolder()` | `secondary-backup-choose` | async | Buka dialog pilih folder, validasi di main, simpan ke `config.json` |
| `setSecondaryBackupPath(path)` | `secondary-backup-set` | async | Atur/nonaktifkan (`null`) path backup kedua dengan validasi di main |
| `runSecondaryBackupNow()` | `secondary-backup-now` | async | Salin `data.json` sekarang ke folder kedua (menimpa file hari ini, abaikan jeda coba ulang) |

Di `npm run dev` (browser) `window.electronAPI` tidak ada; semua pemanggilan memakai `?.` dan data hanya di `localStorage`.

## Penyimpanan

- File: `Documents\MR Mandiri\data.json`, tulis atomik (`.tmp` → rename).
- Backup lokal: `Documents\MR Mandiri\backup\data-YYYY-MM-DD.json`, satu per hari (salinan sebelum simpan pertama hari itu), 30 terbaru dipertahankan.
- Backup folder kedua (opsional, khusus komputer lokal): konfigurasi disimpan di `app.getPath('userData')/config.json` (`{ secondaryBackup: { path, lastSuccessAt, lastError, lastErrorAt } }`), tidak ikut `data.json`. File disalin atomik ke `<folder>\MR Mandiri Backup\data-YYYY-MM-DD.json` (30 terbaru) secara asynchronous di latar belakang agar tidak menghambat/menggagalkan simpan utama bila folder jaringan/flashdisk offline.
  - **Aturan wajib**: proses utama tidak boleh mengakses folder kedua secara sinkron (`existsSync`, `statSync`, dst.) saat menyimpan — UNC offline memblokir ±21 detik. Status sukses/gagal disimpan di memori per `path|tanggal`.
  - Otomatis sekali per hari per folder; jika gagal, dicoba lagi paling cepat 10 menit kemudian (pada penyimpanan berikutnya).
  - Isi backup dibaca dari disk lokal secara **sinkron** lalu ditulis ke folder kedua dari memori. Jangan `copyFile`/`readFile` async dari `data.json`: di Windows, file yang sedang dibaca membuat rename `data.json` gagal `EPERM`.
  - Batasan: validasi saat memilih folder masih sinkron (bisa membeku sejenak jika folder jaringan offline). Jika aplikasi ditutup saat backup ke folder jaringan offline sedang berjalan, prosesnya bisa tertahan tak terlihat hingga ±20 detik (data sudah tersimpan).
- Juga disalin ke `localStorage['mr_mandiri_workspaces_v5']`.
- Urutan muat: `data.json` → `localStorage` v5 → migrasi dari kunci lama `mr_mandiri_offline_v4` / `_v3` → data bawaan. Sumber rusak dilewati, tidak ditimpa.
- Sesi login: `localStorage['mr_mandiri_session_v4']` berisi ID user.

## Skema `data.json`

```jsonc
{
  "workspaces": [Workspace],     // satu workspace = satu entitas/periode
  "activeWorkspaceId": "ws-default",
  "users": [User]
}
```

**Workspace**: `{ id, createdAt, profile, settings, checklists, risks, auditLog? }`

**profile**: `{ entityName, period, picName, strategicObjectives: string[] }`

**settings** (selalu lewat `normalizeSettings()` saat dimuat):
- `preset`: `'impact_weighted'` | `'standard'`
- `matrix`: 5×5 angka, `matrix[prob-1][impact-1]` = skor
- `thresholds`: `{ lowMax, mediumMax, highMax }` — skor ≤ lowMax = rendah, dst.; > highMax = sangat tinggi
- `levelLabels`: `{ low, medium, high, veryHigh }`
- `riskAppetite`: angka skor batas selera risiko
- `probabilityScale`, `impactScale`: `[{ level 1–5, label, desc }]`
- `categories`: `[{ name, code }]`; `units`: string[]
- `riskCodeConfig`: `{ prefix, separator, includeCategoryCode, numberingMode: 'per_category'|'global' }` → contoh `R-OPR-01`
- `checklistWeights`: `{ "Ada": 100, "Proses": 50, "Belum Ada": 0 }`

**Risk**:
`{ id, code, objective, category, statement, cause, impact, inherentProb, inherentImpact, existingControl, rtp, pic, deadline (YYYY-MM-DD), residualProb, residualImpact, rtpStatus, rtpEvidence, reviewNotes, actualResidualProb?, actualResidualImpact?, lossEvents?: [LossEvent] }`
- `pic` = nama unit (dipakai untuk hak akses peran Unit).
- Skala prob/impact 1–5.

**LossEvent**: `{ id, date, description, financialLoss (Rp, angka), nonFinancialImpact, actionTaken }`

**Checklist**: `{ id, itemName, status: 'Ada'|'Proses'|'Belum Ada', docReference, notes }`

**User**: `{ id, username, passwordHash, fullName, role: 'admin'|'unit'|'reviewer', unit }` — lihat [KEAMANAN.md](KEAMANAN.md).

**AuditEntry** (`auditLog`, urut lama → baru): `{ id, at (ISO), user (username), userName, action: 'tambah'|'ubah'|'hapus', riskId, riskCode, statement, changes: [{ field, from, to }] }`
- Ditulis otomatis oleh `setRisks` di `useActiveWorkspace` (selisih risiko lama vs baru, `src/utils/auditLog.js`), jadi semua jalur perubahan risiko tercatat tanpa perlu memanggil log secara manual. Jangan mengubah `risks` lewat `setWorkspaces` langsung — perubahan itu tidak tercatat.
- Nilai disimpan sebagai teks; array (mis. `lossEvents`) diringkas jadi `"<n> item"`.
- Ketikan beruntun (user, risiko, dan field sama, < 2 menit) digabung jadi satu entri; jika kembali ke nilai awal, entri hilang.
- Ikut di file Backup JSON dan dipulihkan saat Restore; selisih akibat restore lalu tercatat di atasnya.
- Tidak dibatasi jumlahnya. Tampil di modal "Riwayat Perubahan Risiko" (tombol jam di header, semua peran).

ID dibuat dengan pola `<prefix>-${Date.now()}` (`usr-`, `lev-`, `rsk-`, …).

## Perhitungan inti (`src/utils/riskHelpers.js`, `metrics.js`)

- `getMatrixScore(matrix, prob, impact)` – skor dari matriks; fallback `prob × impact`.
- `getRiskLevel(score, thresholds, labels)` – level & warna.
- `generateNextRiskCode(...)` – kode risiko berikutnya sesuai `riskCodeConfig`.
- `getDeadlineStatus(deadline, rtpStatus)` – status tenggat RTP.
- `computeMetrics(risks, checklists, settings)` – semua angka dasbor (fungsi murni, ada tesnya).
