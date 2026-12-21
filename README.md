# SesiCermat Exam — Sistem Manajemen & Pelaksanaan Ujian Sekolah

![Flutter](https://img.shields.io/badge/Flutter-Android%20%7C%20iOS%20%7C%20Web-02569B?logo=flutter&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore%20%7C%20Functions-FFCA28?logo=firebase&logoColor=black)
![Dart](https://img.shields.io/badge/Dart-%5E3.9.2-0175C2?logo=dart&logoColor=white)

Mengatur ujian sekolah secara manual itu melelahkan: jadwal dan sesi berubah-ubah, pembagian ruang dan tempat duduk dihitung satu per satu, pengawas ditunjuk lewat grup chat, dan rekap nilai dikumpulkan dari banyak file. **SesiCermat Exam** menyatukan seluruh proses itu dalam satu aplikasi — dari perencanaan event ujian, alokasi ruang dan kursi, pengawasan realtime, pengerjaan soal oleh siswa, sampai rekap nilai dan laporan PDF.

Aplikasi ini multi-tenant: satu sistem dapat melayani banyak sekolah, dan data tiap sekolah terpisah dengan hak akses berbasis peran (role) yang ketat.

## Peran Pengguna

| Peran | Yang bisa dilakukan |
|---|---|
| **Super Admin** | Mendaftarkan dan mengelola sekolah, mengatur status/langganan sekolah, memantau ringkasan sistem, menangani tiket laporan bug |
| **Admin Sekolah** | Mengelola guru, murid, alumni, mata pelajaran, dan kelas; membuat event ujian; mengatur sesi, jadwal, ruang, alokasi tempat duduk, dan pengawas; melihat rekap nilai dan laporan |
| **Guru / Pengawas** | Melihat jadwal mengawas, membuka ruang pengawasan, memindai QR kehadiran peserta, memantau progres pengerjaan siswa secara realtime |
| **Siswa** | Melihat jadwal ujian, mengerjakan soal pilihan ganda dan esai dengan timer, menandai soal ragu-ragu, mengumpulkan jawaban |

Akses tiap peran dijaga di level rute aplikasi: pengguna hanya bisa membuka halaman sesuai perannya, termasuk bila URL diketik manual.

## Fitur Utama

### Perencanaan Event Ujian
- Wizard pembuatan event ujian bertahap: info dasar (UTS, UAS, UH, Try Out, US), sesi, mata pelajaran, ruangan, murid, jadwal, pengawas, sampai finalisasi.
- Jadwal ujian per hari dan per sesi, lengkap dengan halaman jadwal lengkap.
- Alokasi murid ke ruangan dan tempat duduk, termasuk denah kursi per ruang dan nomor peserta.
- Penugasan guru pengawas per ruang dan sesi, plus halaman kontrol ruangan untuk admin.
- Ujian susulan (makeup exam) untuk siswa yang berhalangan pada jadwal utama.

### Pengawasan Realtime
- Dashboard pengawas per ruang: daftar peserta per kursi, status kehadiran, dan progres pengerjaan (jumlah soal terjawab) yang ter-update realtime.
- Absensi peserta dengan pemindaian QR code, dengan opsi pencarian manual.
- Deteksi siswa meninggalkan aplikasi/tab ujian di web maupun mobile, tercatat dalam log pengawasan.
- Pengawas dapat menyelesaikan sesi siswa secara paksa bila diperlukan; jawaban yang sudah dikerjakan tetap tersimpan.
- Catatan pengawas per ruang.

### Pengerjaan Ujian oleh Siswa
- Soal pilihan ganda dan esai/uraian dalam satu sesi ujian.
- Timer hitung mundur sesuai durasi sesi; sisa waktu tersimpan bila aplikasi tertutup.
- Tandai soal yang ragu-ragu untuk ditinjau ulang sebelum mengumpulkan.
- Draft jawaban tersimpan otomatis di perangkat dan tersinkron berkala ke server, sehingga jawaban tidak hilang saat koneksi terganggu.
- Satu akun siswa hanya aktif di satu perangkat; login di perangkat lain akan mengakhiri sesi sebelumnya.
- Siswa yang nonaktif atau sudah lulus otomatis tidak dapat mengakses ujian.

### Data Sekolah & Akun
- Kelola data guru, murid, alumni, kelas, dan mata pelajaran.
- Impor data murid dan guru dari file Excel (.xlsx) atau CSV, lengkap dengan template yang bisa diunduh.
- Pembuatan akun login dan kata sandi awal untuk guru/murid dibantu Cloud Functions, termasuk generate password massal.
- Proses kelulusan murid per angkatan dan pengelolaan data alumni.
- Panduan penggunaan (tour) di dalam aplikasi untuk admin sekolah.
- Laporan bug dari dalam aplikasi yang masuk sebagai tiket untuk super admin.

### Rekap Nilai & Laporan
- Rekap nilai per event, mata pelajaran, kelas, dan siswa, dengan filter dan pencarian.
- Laporan lengkap event ujian (comprehensive report).
- Ekspor dokumen PDF, antara lain denah tempat duduk dan laporan ujian, siap cetak.

### Platform & Langganan
- Satu codebase Flutter untuk **Android, iOS, dan Web** dengan tampilan responsif untuk HP, tablet, dan desktop.
- Status langganan sekolah: sekolah yang masa aktifnya habis atau dinonaktifkan otomatis diarahkan ke halaman pemberitahuan.
- Indikator status jaringan dan mekanisme pemberitahuan pembaruan aplikasi.

## Teknologi

- **Flutter** (Dart SDK ^3.9.2) — Material 3, Google Fonts
- **Firebase** — Authentication, Cloud Firestore (realtime), Cloud Functions (TypeScript), Storage, Hosting
- **Provider** untuk state management, **go_router** untuk navigasi berbasis peran
- Paket pendukung: `excel` & `csv` (impor data), `pdf` & `printing` (laporan), `qr_flutter` & `mobile_scanner` (QR peserta), `file_picker`, `intl`

## Hubungan dengan SesiCermat School

SesiCermat Exam adalah bagian dari keluarga produk **SesiCermat**, bersama [SesiCermat School](https://github.com/fadhlysyahputra02/sys-mng-sch) — sistem manajemen sekolah multi-tenant. Keduanya dibangun dengan stack yang sama (Flutter + Firebase) dan pola multi-tenant yang serupa, namun saat ini berjalan sebagai aplikasi dengan project Firebase yang terpisah, sehingga masing-masing dapat dipakai secara mandiri.

## Cara Menjalankan

Prasyarat: Flutter SDK dengan Dart ^3.9.2 dan sebuah project Firebase sendiri.

```bash
git clone https://github.com/fadhlysyahputra02/ujian_sekolah.git
cd ujian_sekolah
flutter pub get
flutter run            # Android/iOS
flutter run -d chrome  # Web
```

Catatan konfigurasi:

- Aplikasi terhubung ke Firebase melalui `lib/firebase_options.dart`. Untuk menjalankan dengan backend sendiri, buat project Firebase Anda, aktifkan Authentication, Cloud Firestore, Cloud Functions, dan Storage, lalu sesuaikan konfigurasi tersebut (misalnya dengan FlutterFire CLI).
- Aturan keamanan Firestore ada di `firestore.rules`, dan Cloud Functions ada di folder `functions/` (TypeScript) — keduanya perlu di-deploy ke project Firebase Anda agar fitur pembuatan akun, event, dan langganan berjalan penuh.
- Akun pertama (super admin) perlu dibuat dan diberi role yang sesuai di Firebase sebelum sekolah pertama dapat didaftarkan dari aplikasi.

## Struktur Proyek

```text
lib/
  core/            # model, layanan (auth, event, sekolah, sesi siswa),
                   # rute berbasis peran, utilitas, widget bersama
  modules/
    auth/          # halaman login
    super_admin/   # kelola sekolah, ringkasan, tiket laporan bug
    admin/         # dashboard sekolah: guru, murid, kelas, mapel,
                   # event ujian, rekap nilai, laporan, pengaturan
    teacher/       # dashboard guru & ruang pengawasan (proctor)
    student/       # dashboard siswa & halaman pengerjaan ujian
    subscription/  # halaman pemberitahuan langganan
  main.dart
functions/         # Cloud Functions (TypeScript)
assets/images/     # logo dan gambar panduan dalam aplikasi
```

## Status Proyek

Versi aplikasi saat ini **1.3.63+25**. Proyek ini dikembangkan aktif sebagai bagian dari portofolio SesiCermat; fitur-fitur di atas adalah yang sudah terimplementasi di kode pada branch `main`.

## Tentang Pengembang

Halo, saya **Syahputra**, developer Flutter & Laravel. SesiCermat Exam adalah salah satu project portofolio saya, bersama SesiCermat School (sistem manajemen sekolah) dan Kelvin Toys (sistem kasir & manajemen stok multi-toko).

Saya membuka jasa pembuatan aplikasi web & mobile — terutama sistem operasional untuk sekolah dan UMKM seperti kasir, manajemen stok, absensi, dan ujian online. Bila Anda punya proses manual yang ingin didigitalkan, silakan hubungi saya melalui GitHub ini untuk berdiskusi tentang kebutuhan Anda.
