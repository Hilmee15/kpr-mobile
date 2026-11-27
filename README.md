# E-KPR — Aplikasi Dummy (HTML + CSS + JS)

Implementasi penuh aplikasi KPR / notaris ("Halodoc-nya KPR") sebagai situs web
mobile tanpa build step. Semua fitur berjalan dengan data dummy yang tersimpan di
`localStorage` — siap dikonversi ke aplikasi mobile (Flutter / React Native / lainnya).

## Menjalankan

Buka `index.html` langsung di browser, atau (lebih baik):

```
python -m http.server 8000
```

lalu buka `http://localhost:8000` dengan viewport ponsel (390×844).
Reset semua data dummy: hapus situs dari localStorage, atau jalankan
`EKPR.reset()` di konsol browser.

## Akun demo

| Peran | Masuk dengan | Sandi | OTP |
|---|---|---|---|
| Nasabah | 0812-3456-7890 atau ahmad.f@email.com | rahasia123 | 123456 |
| Admin | 0811-0000-0000 atau admin@ekpr.id | admin123 | 123456 |

Bisa juga mendaftar akun baru (validasi nama/email/HP/sandi berjalan).

## Struktur

```
index.html          — shell aplikasi: 22 layar sebagai route hash (~/...)
css/styles.css      — design system "Tinta Resmi" (lihat DESIGN.md)
js/data.js          — db dummy + seed + persistensi localStorage
js/app.js           — router, autentikasi, dan seluruh logika fitur
js/vendor/lucide.min.js — ikon (di-vendor, jalan offline)
```

## Fitur (semua berjalan)

**Akun & identitas** — daftar dengan validasi, masuk via OTP atau email+sandi,
lupa sandi (OTP + sandi baru), verifikasi e-KTP + selfie (disetujui otomatis
setelah beberapa detik, mode demo), keluar.

**Edukatif** — Kalkulator KPR (anuitas, ledger biaya di awal: DP, BPHTB 5%,
notaris ±1%, provisi 1%, PNBP; rasio penghasilan), rekomendasi produk dari data
bank (terurut angsuran, tag "Paling ringan"), Cek Kelayakan (rasio 30/35%, saran
DP yang perlu dinaikkan), Kamus Istilah (pencarian + akordeon), Kabar KPR
(list + artikel).

**Inti proses** — checklist dokumen per jenis KPR (Secondary / Rumah baru /
Take-over) dengan progress bar, upload dokumen (file picker; hasil verifikasi
keluar beberapa detik kemudian — mode demo), status Lolos/Menunggu/Ditolak
beserta alasan + tombol "Foto ulang", cari notaris (pencarian, filter
spesialisasi, urut terdekat/tarif/rating), profil notaris + ulasan + pilih
notaris pengajuan, chat dengan notaris (teks + lampiran berkas; balasan dummy),
lacak 7 tahap gaya kiriman paket (tombol "mode demo" melanjutkan tahap),
notifikasi dengan badge belum-dibaca.

**Admin** (dari use case diagram) — dashboard statistik + antrean verifikasi
identitas, kelola user (ubah/hapus dengan konfirmasi), kelola bank & produk KPR
(tambah/ubah/hapus — langsung memengaruhi rekomendasi nasabah), kelola berita
(tulis/ubah/hapus — langsung muncul di Beranda nasabah).

**Fase 2 (jujur berlabel)** — konsultasi video ("Segera"), tanda tangan elektronik
(hanya perjanjian pendahuluan — akta tetap di hadapan notaris sesuai UU Jabatan
Notaris, dicantumkan di layar Lacak).

## Catatan konversi ke mobile

- Setiap layar adalah `<section class="screen" data-screen="…">` yang berdiri
  sendiri — pemetaan 1:1 ke screen/route mobile.
- Token desain ada di `:root` pada `css/styles.css` — siap jadi theme file.
- Logika data terpusat di `js/data.js` (bentuk sudah meniru class diagram);
  ganti `EKPR.save/load` dengan panggilan API backend tanpa menyentuh UI.
