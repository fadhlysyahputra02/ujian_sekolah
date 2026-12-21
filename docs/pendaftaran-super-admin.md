# Pendaftaran Super Admin SesiCermat Exam

Super admin tidak didaftarkan dari aplikasi. Pendaftaran dilakukan lewat terminal
memakai skrip `tools/register-super-admin.js` dengan kunci service account
Firebase. Skrip menetapkan custom claim `role: super_admin` dan dokumen
`users/{uid}` ber-role sama; setelah terdaftar, login di aplikasi cukup memakai
**email + password** pada field **"Kode Sekolah / Email"**.

Panduan dan skrip ini tidak memuat rahasia apa pun. Keamanannya bergantung pada
kunci service account: hanya pemilik project Firebase yang bisa mengambilnya,
dan tanpa kunci itu skrip tidak bisa menetapkan claim ke akun siapa pun.

## CLI siap copas

Jalankan dari folder repo di terminal:

```bash
SESICERMAT_SERVICE_ACCOUNT=~/sesicermat-service-account.json node tools/register-super-admin.js
```

Untuk mencabut claim super admin dari sebuah akun:

```bash
SESICERMAT_SERVICE_ACCOUNT=~/sesicermat-service-account.json node tools/register-super-admin.js --revoke
```

Sesuaikan path kunci bila kamu menyimpannya di lokasi lain di luar repo.

## Persiapan sekali saja

### 1. Ambil kunci service account

1. Buka [Firebase Console](https://console.firebase.google.com), pilih project
   **sesicermat** (jangan tertukar dengan project lain).
2. Klik ikon gerigi **Project settings** → tab **Service accounts**.
3. Klik **Generate new private key** → **Generate key**. File JSON akan terunduh.

### 2. Pindahkan kunci ke luar repo dan kunci izinnya

Simpan kunci di luar folder repo, misalnya di folder home:

```bash
mv ~/Downloads/sesicermat-firebase-adminsdk-*.json ~/sesicermat-service-account.json
chmod 600 ~/sesicermat-service-account.json
ls -l ~/sesicermat-service-account.json
```

Hasil `ls -l` harus diawali `-rw-------`.

> **Peringatan:** kunci ini setara kunci master project. Jangan pernah
> menaruhnya di dalam repo, meng-commit-nya, mengunggahnya, atau
> membagikannya ke siapa pun. `.gitignore` repo ini sudah mengabaikan pola
> `*service-account*.json` sebagai pengaman tambahan, tapi itu bukan pengganti
> kehati-hatian. Bila kunci terlanjur bocor, segera hapus/rotasi kuncinya di
> Firebase Console → Project settings → Service accounts.

### 3. Pastikan dependensi functions terpasang

Skrip memakai `firebase-admin` dari folder `functions/` repo:

```bash
ls -d functions/node_modules/firebase-admin
```

Kalau error (folder tidak ada), pasang dulu:

```bash
cd functions && npm install && cd ..
```

## Mendaftarkan super admin

Jalankan CLI siap copas di atas dari folder repo. Skrip akan meminta, satu per
satu:

1. **Email super admin** — email yang akan dipakai login.
2. Jika akun belum ada: **password baru** (min. 8 karakter, tidak ditampilkan
   di layar), diulang sekali untuk konfirmasi. Akun Auth dibuatkan otomatis.
   Jika akun sudah ada: password **tidak** diubah, kecuali kamu mengetik
   `RESET` saat ditanya, lalu memasukkan password baru.
3. Konfirmasi: ketik `SUPERADMIN`.

Skrip lalu menetapkan claim + dokumen user dan mencetak verifikasi (project,
email, UID tersamar, claim, dan role dokumen). Skrip berhenti sendiri bila
kunci bukan milik project `sesicermat`.

## Login setelah terdaftar

Buka aplikasi, isi field **"Kode Sekolah / Email"** dengan email super admin
dan kata sandinya. Role ditentukan dari custom claim di server, bukan dari
alamat email — email apa pun bisa menjadi super admin asal claim-nya
ditetapkan lewat skrip ini.

## Mencabut claim super admin

```bash
SESICERMAT_SERVICE_ACCOUNT=~/sesicermat-service-account.json node tools/register-super-admin.js --revoke
```

Masukkan email akunnya, lalu ketik `CABUT` untuk konfirmasi. Akun dan
password tidak dihapus; hanya role super admin yang dicabut dan sesi lamanya
dibatalkan.

## Catatan keamanan

- Jangan commit file kunci service account, email/password super admin, atau
  tangkapan layar yang memuatnya.
- Simpan kunci hanya di komputer pemilik project, dengan izin `600`.
- Bila kunci tidak lagi diperlukan, hapus file-nya dan/atau hapus kuncinya di
  Firebase Console agar tidak bisa dipakai lagi.
