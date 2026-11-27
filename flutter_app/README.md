# E-KPR

Aplikasi KPR dan notaris yang dibangun dengan Flutter. Tampilannya mengikuti
referensi Livin' KPR dari Dribbble: permukaan putih, aksen pink matte, kartu
dengan ilustrasi rumah, bottom nav empat tab, dan panel admin dengan drawer
sesuai wireframe Figma. Semua fitur dari use case dan class diagram berjalan
dengan data contoh di memori, jadi aplikasi bisa dicoba penuh tanpa backend.

## Menjalankan

```bash
cd flutter_app
flutter pub get
flutter run
```

`flutter pub get` mengunduh `url_launcher` sebagai pembuka WhatsApp; dependensi
lainnya bawaan SDK. Untuk pratinjau cepat di peramban, jalankan
`flutter run -d chrome`.

## Akun

Tidak ada akun demo siap pakai. Daftar akun nasabah lewat layar Daftar, lalu
masuk dengan nomor HP + OTP atau email dan kata sandi. Kode OTP demo selalu
`123456`.

Satu-satunya akun bawaan adalah admin:

| Peran | Masuk |
|---|---|
| Admin | `admin@ekpr.id` / `admin123` |

## Catatan demo

- Verifikasi identitas dan dokumen berjalan sebagai simulasi berjeda beberapa
  detik, diberi label demo di UI.
- Konsultasi notaris membuka WhatsApp notaris lewat tautan `wa.me`. Tidak ada
  chat di dalam aplikasi.
- Data kembali ke keadaan awal saat hot restart (`Shift+R`) karena seluruh
  state dibangun ulang dari seed.

## Struktur kode

```
lib/
  main.dart, app.dart          : entry, MaterialApp, dan tema
  core/
    theme.dart                 : token warna dan tema Material
    models.dart                : UserProfile, Bank, BankProduct, NewsItem,
                                 Notary, DocItem, KprCase, dll.
    format.dart                : format Rupiah, rumus anuitas, waktu
    store.dart                 : seluruh state, seed, dan aksi (ChangeNotifier)
    whatsapp.dart              : pembuka tautan wa.me (url_launcher)
  widgets/
    common.dart                : Stamp, PillChip, BigButton, LabeledField, dll.
    house_art.dart             : ilustrasi rumah flat (CustomPaint, offline)
  features/
    auth/                      : splash, login HP+OTP atau email, daftar,
                                 lupa sandi
    user/                      : shell 4 tab (Eksplor, Dokumen, Status,
                                 Profil), beranda, kalkulator, kelayakan,
                                 kamus, berita, dokumen, lacak, notaris dan
                                 detailnya, notifikasi, form profil,
                                 pencarian global
    admin/                     : shell drawer, dashboard, kelola
                                 user/bank/berita
```

## Fitur

### Akun

- Daftar dengan validasi per kolom.
- Login pakai nomor HP + OTP atau email dan kata sandi.
- Lupa kata sandi.
- Verifikasi e-KTP dan selfie, disetujui otomatis pada mode demo.
- Keluar.

### Edukasi

- Kalkulator KPR: chip harga, DP, tenor, dan bunga menghitung angsuran, plus
  rincian biaya di awal (DP, BPHTB 5%, notaris sekitar 1%, provisi 1%, PNBP)
  dan rasio penghasilan.
- Rekomendasi produk dari data bank, terurut dari angsuran termurah dengan tag
  Terbaik.
- Cek kelayakan dengan putusan Layak, Perlu DP, atau Belum layak beserta saran
  DP.
- Kamus istilah dengan pencarian dan kartu buka-tutup.
- Kabar KPR berupa daftar berita dan halaman artikel.

### Proses KPR

- Checklist dokumen per jenis KPR (secondary, rumah baru, take-over) lengkap
  dengan progress.
- Unggah dokumen tersimulasi: berkas berpindah dari Menunggu ke Lolos dan
  memunculkan notifikasi. Ada juga kasus Ditolak beserta alasan dan aksi Foto
  ulang.
- Pencarian notaris dengan filter spesialisasi dan pengurutan, halaman detail
  berisi profil dan ulasan, lalu pilih notaris untuk pengajuan.
- Tombol konsultasi membuka WhatsApp notaris.
- Pelacakan pengajuan tujuh tahap dengan tombol lanjut tahap, berlabel mode
  demo.
- Notifikasi dengan badge belum dibaca.

### Panel admin

- Statistik dan antrean verifikasi nasabah di dashboard.
- Kelola user: ubah dan hapus.
- Kelola bank dan produk KPR; perubahannya langsung mengubah rekomendasi
  nasabah.
- Kelola berita; perubahannya langsung tampil di Beranda.

### Batas yang jujur

- Video call dan tanda tangan elektronik diberi label fase 2, tidak dipalsukan
  sebagai fitur yang jalan.
- Layar Status menyebut akta tetap ditandatangani di hadapan notaris sesuai
  UU Jabatan Notaris.
- Estimasi biaya diberi catatan NJOP.

## Tangkapan layar

Folder `images/` adalah tempat menyimpan tangkapan layar halaman, saat ini
masih kosong. Cara tercepat mengisinya: jalankan `flutter run -d chrome`, lalu
ambil tiap layar lewat alat pengembang peramban pada ukuran ponsel, misal
390x844.

## Catatan konversi

- Semua state ada di `AppStore` (ChangeNotifier). Saat backend siap, ganti
  metode aksi di store dengan panggilan API tanpa menyentuh UI.
- Token warna terpusat di `core/theme.dart` lewat kelas `Ek`.
- `flutter analyze` bersih tanpa temuan dan `flutter test` lulus semua.
- `flutter build web` menghasilkan `build/web` untuk pratinjau.
