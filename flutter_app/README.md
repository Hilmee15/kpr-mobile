# E-KPR — Flutter (dummy)

Aplikasi KPR & notaris dalam **Flutter**, memakai bahasa desain referensi
Livin' KPR dari Dribbble: permukaan putih, aksen pink matte, kartu dengan
ilustrasi rumah, bottom nav 4 tab, dan panel admin dengan drawer (sesuai
wireframe Figma). Seluruh fitur dari use case & class diagram berjalan dengan
data dummy di memori.

## Menjalankan

```bash
cd flutter_app
flutter pub get        # url_launcher (WhatsApp) + sisanya bawaan SDK
flutter run            # pilih device/emulator; atau: flutter run -d chrome
```

Tidak ada akun demo siap pakai — daftar akun nasabah baru lewat layar
**Daftar**, lalu masuk dengan nomor HP + OTP atau email + kata sandi. OTP demo
selalu `123456`. Satu-satunya akun bawaan adalah admin:

| Peran | Masuk |
|---|---|
| Admin | `admin@ekpr.id` / `admin123` |

Verifikasi identitas dan verifikasi dokumen berjalan sebagai simulasi berjeda
beberapa detik (diberi label demo di UI). Konsultasi notaris dibuka langsung ke
**WhatsApp** notaris (`url_launcher`, tautan `wa.me`) — tidak ada chat di dalam
aplikasi. Reset data: hot restart (`Shift+R`) — data dummy dibangun ulang dari
seed.

## Struktur

```
lib/
  main.dart, app.dart          — entry + MaterialApp + tema
  core/
    theme.dart                 — token warna "pink resmi" + tema Material
    models.dart                — UserProfile, Bank, BankProduct, NewsItem,
                                 Notary, DocItem, KprCase, dll.
    format.dart                — format Rupiah, rumus anuitas, waktu
    store.dart                 — seluruh state + seed + aksi (ChangeNotifier)
    whatsapp.dart              — pembuka tautan wa.me (url_launcher)
  widgets/
    common.dart                — Stamp, PillChip, BigButton, LabeledField, dll.
    house_art.dart             — ilustrasi rumah flat (CustomPaint, offline)
  features/
    auth/                      — splash, login (HP+OTP / email+sandi),
                                 daftar, lupa sandi
    user/                      — shell 4 tab (Eksplor, Dokumen, Status, Profil),
                                 beranda, kalkulator, kelayakan, kamus, berita,
                                 dokumen, lacak, notaris + detail,
                                 notifikasi, profil + 2 form, pencarian global
    admin/                     — shell drawer + dashboard, kelola user/bank/berita
```

## Fitur yang berjalan

- **Akun**: daftar (validasi per kolom), login HP+OTP atau email+sandi, lupa
  sandi, verifikasi e-KTP + selfie (disetujui otomatis, mode demo), keluar.
- **Edukatif**: kalkulator (chip harga/DP/tenor/bunga → angsuran, ledger biaya
  di awal: DP, BPHTB 5%, notaris ±1%, provisi 1%, PNBP; rasio penghasilan),
  rekomendasi produk dari data bank (terurut, tag Terbaik), cek kelayakan
  (putusan Layak / Perlu DP / Belum layak + saran DP), kamus istilah
  (pencarian + kartu buka-tutup), kabar KPR (list + artikel).
- **Inti proses**: checklist dokumen per jenis KPR + progress, unggah
  (simulasi: Menunggu → Lolos + notifikasi), Ditolak + alasan + Foto ulang,
  cari notaris (cari/filter spesialisasi/urut), dossiér + ulasan + pilih
  notaris, konsultasi langsung ke WhatsApp notaris, lacak 7 tahap
  (tombol lanjut tahap, berlabel mode demo), notifikasi + badge.
- **Admin** (drawer sesuai wireframe): statistik + antrean verifikasi,
  kelola user (ubah/hapus), kelola bank & produk KPR (mengubah langsung
  rekomendasi nasabah), kelola berita (langsung tampil di Beranda).
- **Jujur**: video call & tanda tangan elektronik berlabel fase 2; layar
  Status mencantumkan akta tetap ditandatangani di hadapan notaris
  (UU Jabatan Notaris); estimasi diberi catatan NJOP.

## Tangkapan layar

Folder `images/` disediakan sebagai tempat menyimpan tangkapan layar halaman
(saat ini kosong). Cara paling cepat mengambilnya: `flutter run -d chrome`,
lalu tangkap tiap layar dengan alat pengembang peramban pada ukuran ponsel
(misal 390×844).

## Catatan konversi

- Semua state di `AppStore` (ChangeNotifier) — ganti metode aksi dengan
  panggilan API backend tanpa menyentuh UI.
- Token warna terpusat di `core/theme.dart` (`Ek`).
- Uji cepat: `flutter analyze` (0 temuan) dan `flutter test`.
- Build web untuk pratinjau cepat: `flutter build web` lalu sajikan
  `build/web`.
