/* E-KPR — data layer
   Seluruh data aplikasi dummy disimpan di localStorage (key EKPR_DB_V1).
   Struktur mengikuti class diagram: User, Bank, Product Bank, KPR News,
   ditambah data proses (dokumen, tahapan, chat, notifikasi, kamus). */

(function () {
  "use strict";

  var KEY = "EKPR_DB_V1";

  var seed = {
    session: { userId: "u1" }, /* null setelah keluar */

    users: [
      {
        id: "u1", nama: "Ahmad Fauzi", email: "ahmad.f@email.com",
        hp: "0812-3456-7890", password: "rahasia123", role: "user", verified: true,
        pekerjaan: "Pegawai swasta", penghasilan: 18500000, pengeluaran: 6200000,
        alamat: "Jl. Melati No. 12, Depok"
      },
      { id: "u2", nama: "Siti Rahma", email: "siti.r@email.com", hp: "0813-2222-1111", password: "rahasia123", role: "user", verified: true, pekerjaan: "Wirausaha", penghasilan: 24000000, pengeluaran: 9000000, alamat: "Bekasi" },
      { id: "u3", nama: "Budi Santoso", email: "budi.s@email.com", hp: "0857-8888-9999", password: "rahasia123", role: "user", verified: false, pekerjaan: "Guru", penghasilan: 8000000, pengeluaran: 3500000, alamat: "Bogor" },
      { id: "adm", nama: "Admin E-KPR", email: "admin@ekpr.id", hp: "0811-0000-0000", password: "admin123", role: "admin", verified: true }
    ],

    /* Bank + Product Bank (class diagram) — mengisi rekomendasi kalkulator */
    banks: [
      { id: "b1", nama: "Bank BTN", alamat: "Jakarta Pusat", produk: [
        { id: "p1", nama: "KPR Gapura Fix 3 Tahun", bunga: 8.99, tenorMax: 20 },
        { id: "p2", nama: "KPR Gapura Fix 5 Tahun", bunga: 9.35, tenorMax: 20 }
      ]},
      { id: "b2", nama: "Bank BRI", alamat: "Jakarta Pusat", produk: [
        { id: "p3", nama: "BRIGuna Rumah Fix 3 Tahun", bunga: 8.38, tenorMax: 20 }
      ]},
      { id: "b3", nama: "Bank Mandiri", alamat: "Jakarta Pusat", produk: [
        { id: "p4", nama: "KPR Moving Fix 5 Tahun", bunga: 8.80, tenorMax: 20 }
      ]},
      { id: "b4", nama: "Bank BCA", alamat: "Jakarta Pusat", produk: [
        { id: "p5", nama: "KPR Fixed 3 Tahun", bunga: 8.85, tenorMax: 20 }
      ]}
    ],

    /* KPR News (class diagram: News_headline, News_description) */
    news: [
      {
        id: "n1", tanggal: "15 Nov 2026",
        judul: "Bunga KPR fixed 3 tahun turun ke 7,88%",
        ringkas: "Beberapa bank menyesuaikan bunga fixed-nya setelah suku BI stabil. Cek dampaknya ke angsuranmu di kalkulator.",
        isi: [
          "Tiga bank besar resmi menurunkan bunga KPR fixed periode 3 tahun menjadi rata-rata 7,88% pada November 2026. Penurunan mengikuti stabilnya suku bunga acuan sejak kuartal ketiga.",
          "Bagi calo debitur yang sedang membandingkan bank, selisih 0,5% terasa signifikan: pada pinjaman Rp 600 juta dan tenor 15 tahun, selisih angsuran bisa mencapai sekitar Rp 200 ribu per bulan.",
          "Ingat, bunga fixed hanya berlaku periode awal. Setelah itu kredit beralih ke skema floating yang mengikuti suku acuan. Hitung selalu skenario worst-case sebelum memutuskan."
        ]
      },
      {
        id: "n2", tanggal: "12 Nov 2026",
        judul: "DP 0% kembali ditawarkan — baca dulu bunga tahun berikutnya",
        ringkas: "Promo uang muka nol menarik, tapi perhitungkan total bunga setelah periode promo berakhir.",
        isi: [
          "Sejumlah developer bekerja sama dengan bank menawarkan kembali skema DP 0% untuk perumahan tertentu. Skema ini menolong pembeli yang belum menabung uang muka.",
          "Yang jarang dibaca: setelah tahun promo, bunga kerap melonjak dan angsuran naik signifikan. Pahami jadwal bunga dalam SP3K sebelum menandatangani.",
          "Gunakan kalkulator E-KPR untuk membandingkan skenario DP 0% dengan DP 10–20% agar keputusanmu berbasis angka, bukan slogan."
        ]
      },
      {
        id: "n3", tanggal: "8 Nov 2026",
        judul: "Cek fisik sertifikat: 5 hal yang wajib ada sebelum tanda tangan AJB",
        ringkas: "Sebelum akad, pastikan sertifikat lolos cek fisik di BPN dan datanya konsisten.",
        isi: [
          "Cek fisik sertifikat adalah tahap yang membedakan pembelian aman dari masalah bertahun-tahun. Pastikan lima hal ini sebelum menandatangani AJB.",
          "Pertama, nomor sertifikat sesuai buku tanah di BPN. Kedua, nama penjual tercatat sebagai pemilik. Ketiga, status hak jelas (SHM atau SHGB). Keempat, tidak ada sitaan atau sengketa. Kelima, luas dan batas tanah sesukuan dengan ukur ulang bila perlu.",
          "Notarismu akan membantu proses ini — tahapan lengkapnya bisa kamu pantau di layar Lacak."
        ]
      }
    ],

    /* Notaris + ulasan */
    notaris: [
      {
        id: "nt1", nama: "Notaris Andi Wirawan, S.H., M.Kn", inisial: "AW",
        kota: "Depok", km: 2.1, tarif: 250000, rating: 4.9, ulasanCount: 127,
        spesialis: ["KPR secondary", "take-over"], balas: "kurang dari 1 jam",
        ulasan: [
          { nama: "Dewi L.", rating: 5, tanggal: "Okt 2026", isi: "Cek sertifikat saya selesai 6 hari, komunikatif, semua biaya dijelaskan di awal." },
          { nama: "Rangga P.", rating: 5, tanggal: "Sep 2026", isi: "Dibantu sampai akad walaupun kredit saya agallo ribet karena take-over." },
          { nama: "Ibu Halimah", rating: 4, tanggal: "Agu 2026", isi: "Jawab chat cepat. Tarif konsultasi masuk akal." }
        ]
      },
      {
        id: "nt2", nama: "Notaris Sari Utami, S.H.", inisial: "SU",
        kota: "Bekasi", km: 5.4, tarif: 200000, rating: 4.8, ulasanCount: 86,
        spesialis: ["KPR rumah baru"], balas: "kurang dari 2 jam",
        ulasan: [
          { nama: "Fajar N.", rating: 5, tanggal: "Okt 2026", isi: "Rapi soal dokumen SPR developer, tidak ada bolak-balik." },
          { nama: "Ardi W.", rating: 4, tanggal: "Jul 2026", isi: "Penjelasan awal jelas, tinggal antre jadwal." }
        ]
      },
      {
        id: "nt3", nama: "Notaris Hendra Gunawan, S.H.", inisial: "HG",
        kota: "Depok", km: 3.8, tarif: 220000, rating: 4.7, ulasanCount: 54,
        spesialis: ["KPR secondary", "akta & balik nama"], balas: "kurang dari 3 jam",
        ulasan: [
          { nama: "Maya S.", rating: 5, tanggal: "Sep 2026", isi: "Balik nama selesai tanpa saya bolak-balik BPN." },
          { nama: "Tono", rating: 4, tanggal: "Mei 2026", isi: "Sesuai janji waktu." }
        ]
      },
      {
        id: "nt4", nama: "Notaris Ratna Pertiwi, S.H.", inisial: "RP",
        kota: "Jakarta Timur", km: 8.9, tarif: 300000, rating: 4.9, ulasanCount: 143,
        spesialis: ["KPR secondary", "KPR rumah baru"], balas: "kurang dari 1 jam",
        ulasan: [
          { nama: "Gilang R.", rating: 5, tanggal: "Okt 2026", isi: "Sudah 2 keluarga kami urus lewat beliau. Amanah." },
          { nama: "Sari M.", rating: 5, tanggal: "Agu 2026", isi: "Detail soal BPHTB dan NJOP dijelaskan sampai paham." }
        ]
      },
      {
        id: "nt5", nama: "Notaris Bambang Sutrisno, S.H.", inisial: "BS",
        kota: "Bogor", km: 14.2, tarif: 180000, rating: 4.6, ulasanCount: 38,
        spesialis: ["take-over", "waris & hibah"], balas: "kurang dari 1 hari",
        ulasan: [
          { nama: "Hendra K.", rating: 5, tanggal: "Sep 2026", isi: "Tarif paling ramah kantong, hasil tetap rapi." }
        ]
      }
    ],

    /* Checklist dokumen per jenis KPR */
    dokumen: {
      secondary: [
        { nama: "KTP", status: "lolos" },
        { nama: "Kartu Keluarga", status: "lolos" },
        { nama: "NPWP", status: "menunggu", catatan: "Diperiksa admin — biasanya selesai dalam 1×24 jam." },
        { nama: "Slip gaji 3 bulan", status: "ditolak", catatan: "Halaman 3 tidak terbaca. Foto ulang dengan cahaya cukup dan pastikan semua sudut terlihat." },
        { nama: "Rekening koran 3 bulan", status: "lolos" },
        { nama: "Buku nikah / surat single", status: "lolos" },
        { nama: "Sertifikat asli penjual", status: "menunggu", catatan: "Cek fisik bersama notaris di Kantor BPN Bekasi." },
        { nama: "PBB terakhir", status: "belum" },
        { nama: "PBG / IMB penjual", status: "belum" },
        { nama: "Akta jual beli penjual", status: "belum" }
      ],
      baru: [
        { nama: "KTP", status: "lolos" },
        { nama: "Kartu Keluarga", status: "lolos" },
        { nama: "NPWP", status: "menunggu" },
        { nama: "Slip gaji 3 bulan", status: "ditolak", catatan: "Halaman 3 tidak terbaca." },
        { nama: "Surat Pesanan Rumah (SPR)", status: "belum" },
        { nama: "Bukti DP ke developer", status: "belum" },
        { nama: "Buku nikah / surat single", status: "belum" }
      ],
      takeover: [
        { nama: "KTP", status: "lolos" },
        { nama: "Kartu Keluarga", status: "lolos" },
        { nama: "NPWP", status: "menunggu" },
        { nama: "Perjanjian kredit lama", status: "belum" },
        { nama: "Sertifikat SHM / SHGB", status: "belum" },
        { nama: "Riwayat angsuran 12 bulan", status: "belum" }
      ]
    },

    /* Pengajuan aktif + tahapan (fitur "lacak paket") */
    case: {
      ref: "KPR-2609-0147",
      jenis: "secondary",
      rumah: "KPR Secondary — Citra Garden 2, Bekasi",
      notarisId: "nt1",
      mulai: "12 Nov 2026",
      stageIndex: 3, /* tahap 4 sedang berjalan (indeks 0-6) */
      stages: [
        { nama: "Verifikasi dokumen", tanggal: "12 Nov", detail: "Semua berkas lolos pemeriksaan admin." },
        { nama: "Analisis kredit bank", tanggal: "14 Nov", detail: "Diterima — plafon Rp 600 juta, bunga fixed 8,5%." },
        { nama: "SP3K terbit", tanggal: "16 Nov", detail: "No. 0031/BTN/11/26 · berlaku 60 hari." },
        { nama: "Cek sertifikat di BPN", tanggal: null, detail: "Pengecekan fisik sertifikat di Kantor BPN Bekasi. Estimasi 5–10 hari kerja." },
        { nama: "Pembuatan akta (AJB & APHT)", tanggal: null, detail: null },
        { nama: "Jadwal tanda tangan akad", tanggal: null, detail: null },
        { nama: "Balik nama sertifikat", tanggal: null, detail: null }
      ]
    },

    /* Percakapan per notaris */
    threads: {
      nt1: [
        { dari: "them", teks: "Selamat pagi, Pak Ahmad. Berkas SP3K sudah saya terima. Senin depan saya mulai cek fisik sertifikat ke BPN Bekasi.", jam: "08.02" },
        { dari: "me", teks: "Pagi, Pak. Ini slip gaji saya yang sudah diperbaiki.", file: { nama: "slip-gaji-okt.pdf", ukuran: "1,2 MB" }, jam: "09.28" },
        { dari: "them", teks: "Sudah jelas, terima kasih. Tinggal PBB terakhir dan PBG penjual ya, Pak. Setelah itu bisa kita jadwalkan pembuatan akta.", jam: "09.35" }
      ]
    },

    notifikasi: [
      { id: "x2", judul: "Tahap 3 selesai — SP3K terbit", isi: "No. 0031/BTN/11/26, berlaku 60 hari. Simpan dokumen ini baik-baik.", waktu: "16 Nov, 16.20", dibaca: false },
      { id: "x1", judul: "Dokumen KTP lolos verifikasi", isi: "KTP kamu dinyatakan sah oleh admin.", waktu: "12 Nov, 10.05", dibaca: true }
    ],

    /* Kamus istilah (fitur edukatif — konten homepage) */
    kamus: [
      { istilah: "SP3K", arti: "Surat Persetujuan Penyediaan Kredit. Surat resmi dari bank bahwa KPR-mu disetujui beserta plafon, bunga, dan tenornya. Berlaku terbatas (umumnya 60 hari)." },
      { istilah: "AJB", arti: "Akta Jual Beli. Akta otentik perpindahan kepemilikan yang dibuat PPAT/notaris. Wajib ditandatangani di hadapan notaris." },
      { istilah: "APHT", arti: "Akta Pemberian Hak Tanggungan. Akta yang menjadikan rumahmu agunan (jaminan) bank sampai kredit lunas." },
      { istilah: "SKMHT", arti: "Surat Kuasa Membebankan Hak Tanggungan. Kuasa untuk membuat APHT di kemudian hari — biasanya ditandatangani bersamaan dengan akad." },
      { istilah: "Akad kredit", arti: "Kesepakatan resmi pencairan KPR antara kamu dan bank, dibubuhi tanda tangan bersama notaris. Setelah akad, angsuran dimulai." },
      { istilah: "BPHTB", arti: "Bea Perolehan Hak atas Tanah dan Bangunan. Pajak yang dibayar pembeli, umumnya 5% dari NJOP dikurangi NPOPTKP (batas tidak kena pajak)." },
      { istilah: "PNBP", arti: "Penerimaan Negara Bukan Pajak. Biaya resmi ke BPN untuk penerbitan/ balik nama sertifikat — sekitar Rp 250 ribu per sertipat hak milik." },
      { istilah: "NJOP", arti: "Nilai Jual Objek Pajak. Nilai zikat tanah dan bangunan menurut fiskal; dipakai sebagai dasar hitung BPHTB dan PBB. Bisa beda dari harga transaksi." },
      { istilah: "Balik nama", arti: "Proses mengganti nama pemilik pada sertifikat di Kantor BPN setelah AJB. Tahap terakhir pembelian rumah secondary." },
      { istilah: "Plafon kredit", arti: "Jumlah maksimum pinjaman yang disetujui bank. Ditentukan dari penghasilan, rasio angsuran, dan nilai agunan." },
      { istilah: "LTV", arti: "Loan to Value. Perbandingan pinjaman terhadap harga rumah. Aturan OJK umumnya membatasi LTV 80–100%, yang menentukan DP minimal-mu." },
      { istilah: "DSR / rasio angsuran", arti: "Debt Service Ratio — porsi penghasilan untuk angsuran. Bank umumnya menginginkan maksimal 30–35% agar keuanganmu tetap sehat." },
      { istilah: "SHM vs SHGB", arti: "Sertifikat Hak Milik (kepemilikan penuh) vs Hak Guna Bangunan (hak pakai, umumnya 30 tahun). KPR di atas SHGB perlu diperhatikan masa berlakunya." },
      { istilah: "Fixed vs floating", arti: "Bunga tetap (fixed) konstan di periode awal; setelah itu mengikuti suku acuan (floating). Selalu hitung skenario floating sebelum memilih bank." }
    ]
  };

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* korup / tidak tersedia — pakai seed */ }
    var db = JSON.parse(JSON.stringify(seed));
    save(db);
    return db;
  }

  function save(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* kuota penuh: abaikan */ }
  }

  window.EKPR = {
    db: load(),
    save: function () { save(window.EKPR.db); },
    reset: function () { localStorage.removeItem(KEY); location.reload(); },
    user: function () {
      var id = window.EKPR.db.session && window.EKPR.db.session.userId;
      if (!id) return null;
      return window.EKPR.db.users.find(function (u) { return u.id === id; }) || null;
    },
    uid: function (prefix) {
      return prefix + Math.random().toString(36).slice(2, 8);
    },
    fmtIDR: function (n) {
      return "Rp " + Math.round(n).toLocaleString("id-ID");
    },
    anuitas: function (pokok, bungaPct, tahun) {
      var i = bungaPct / 100 / 12;
      var n = tahun * 12;
      return (pokok * i) / (1 - Math.pow(1 + i, -n));
    }
  };
})();
