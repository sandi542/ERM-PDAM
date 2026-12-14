# Keamanan, Login & Hak Akses

## Model ancaman (jujur)

Aplikasi berjalan lokal tanpa server. Login dan peran adalah **pembatasan di UI (soft RBAC)**: siapa pun yang bisa membuka `Documents\MR Mandiri\data.json` atau DevTools bisa membaca/mengubah data dan mengganti ID sesi. Yang dilindungi: password tidak tersimpan dalam bentuk yang mudah ditebak, dan pengguna biasa tidak bisa melakukan hal di luar perannya lewat UI.

## Password

- Disimpan sebagai `pbkdf2$600000$<salt 16 byte hex>$<hash 32 byte hex>` (PBKDF2-SHA256, Web Crypto) — `src/utils/auth.js`.
- `verifyPassword(plain, stored)` menerima juga **hash lama** (cyrb53 `hashPasswordLocal`, tanpa prefix). Saat login berhasil dengan hash lama, hash otomatis diganti PBKDF2 (`useAuth.login`).
- **Pengecualian**: password bawaan (`admin123`, `unit123`, `review123`) tetap disimpan dengan hash lama, karena deteksi "wajib ganti" membandingkan dengan hash lama (`isDefaultPasswordHash` di `defaults.js`). Jangan ubah `DEFAULT_USERS` ke PBKDF2 tanpa mengganti mekanisme deteksi ini.
- Password bawaan ditolak sebagai password baru di semua jalur (ganti sendiri, tambah akun, reset admin).
- Minimal panjang password: 8 karakter (`MIN_PASSWORD_LENGTH` di `defaults.js`), berlaku untuk password baru. Password lama yang lebih pendek tetap bisa dipakai login.
- Login, tambah akun, reset dan ganti password bersifat **async** (hashing ~ratusan ms); pemanggil harus `await` hasilnya. Form-nya memakai `useBusy` untuk mengunci tombol selama proses.

## Akun bawaan

| Username | Password | Peran |
|---|---|---|
| admin | admin123 | Admin |
| unit_ops | unit123 | Unit (Bagian Operasional/Teknis) |
| reviewer | review123 | Reviewer |

Wajib diganti saat login pertama.

## Peran (`useAuth` → `permissions`)

| Hak | Admin | Unit | Reviewer |
|---|---|---|---|
| Ubah profil, kelola item checklist, Pengaturan, backup/restore | ✓ | – | – |
| Isi status checklist | ✓ | ✓ | – |
| Tambah risiko | ✓ | ✓ | – |
| Ubah/hapus risiko, progres RTP | ✓ | hanya risiko dengan `pic` = unitnya (atau semua jika unit "Semua Unit") | – |
| Catatan reviu | ✓ | – | ✓ |
| Lihat semua data | ✓ | ✓ | ✓ |

Aturan tambahan: tidak bisa menghapus akun sendiri; minimal satu admin harus ada.

## Belum ditangani

- Audit trail (riwayat perubahan risiko) **bukan bukti anti-ubah**: siapa pun yang bisa mengedit `data.json` bisa mengubah atau menghapus riwayat. Perubahan profil, pengaturan, checklist, dan akun belum dicatat.
- Tidak ada pembatasan percobaan login.
- Repo GitHub sebaiknya **private** (berisi password bawaan dan email penulis commit).

## Keputusan: data.json tidak dienkripsi di aplikasi (2026-12-14)

Enkripsi dengan `safeStorage` Electron (DPAPI Windows) **sengaja tidak dipakai**:
- Kunci terikat akun Windows + komputer. Pindah komputer, install ulang Windows, atau profil rusak = `data.json` dan semua backup harian tidak bisa dibuka lagi.
- Tidak melindungi dari orang yang memakai akun Windows yang sama (DPAPI membuka otomatis untuk akun itu).

Rekomendasi untuk pengguna: aktifkan **BitLocker** (enkripsi disk Windows) di komputer yang menyimpan data — melindungi laptop/disk yang hilang atau dicuri tanpa risiko kehilangan data. Untuk pindah komputer, pakai tombol "Backup JSON" di header aplikasi (khusus Admin) lalu restore di komputer baru.

Jangan menambahkan enkripsi data di aplikasi tanpa persetujuan pemilik proyek.
