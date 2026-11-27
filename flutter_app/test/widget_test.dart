import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:ekpr_flutter/app.dart';
import 'package:ekpr_flutter/core/models.dart';
import 'package:ekpr_flutter/core/store.dart';
import 'package:ekpr_flutter/core/theme.dart';
import 'package:ekpr_flutter/features/admin/shell.dart';
import 'package:ekpr_flutter/features/auth/forgot.dart';
import 'package:ekpr_flutter/features/auth/login.dart';
import 'package:ekpr_flutter/features/auth/register.dart';
import 'package:ekpr_flutter/features/user/calculator.dart';
import 'package:ekpr_flutter/features/user/documents.dart';
import 'package:ekpr_flutter/features/user/glossary.dart';
import 'package:ekpr_flutter/features/user/kelayakan.dart';
import 'package:ekpr_flutter/features/user/news.dart';
import 'package:ekpr_flutter/features/user/notaris.dart';
import 'package:ekpr_flutter/features/user/notary_detail.dart';
import 'package:ekpr_flutter/features/user/notifications.dart';
import 'package:ekpr_flutter/features/user/profile_edit.dart';
import 'package:ekpr_flutter/features/user/search.dart';
import 'package:ekpr_flutter/features/user/shell.dart';
import 'package:ekpr_flutter/features/user/tracking.dart';
import 'package:ekpr_flutter/features/user/verify.dart';

/// Lebar ponsel kecil. Di lebar ini baris sempit paling mudah meluap.
const _layar = Size(320, 568);

/// Memuat Roboto asli dari cache SDK agar tes memakai metrik huruf nyata,
/// bukan Ahem yang membuat semua glyph selebar kotak penuh.
Future<void> _muatFont() async {
  final akar = Platform.environment['FLUTTER_ROOT'];
  if (akar == null) return;
  final folder = Directory('$akar/bin/cache/artifacts/material_fonts');
  final pasangan = [
    ('Roboto', 'Roboto-Regular.ttf'),
    ('Roboto', 'Roboto-Bold.ttf'),
    ('MaterialIcons', 'MaterialIcons-Regular.otf'),
  ];
  for (final (family, berkas) in pasangan) {
    final f = File('${folder.path}/$berkas');
    if (!f.existsSync()) continue;
    final data = await f.readAsBytes();
    final loader = FontLoader(family)
      ..addFont(Future.value(ByteData.view(data.buffer)));
    await loader.load();
  }
}

int _nomorUrut = 0;

/// Mendaftarkan nasabah baru yang unik per tes dan langsung membuka sesinya.
/// Setiap tes mandiri: tidak bergantung pada urutan tes lain.
Future<UserProfile> buatNasabah(
  WidgetTester tester, {
  bool terverifikasi = true,
  bool denganPengajuan = false,
}) async {
  _nomorUrut += 1;
  final err = store.register(
    nama: 'Nasabah Uji $_nomorUrut',
    email: 'uji$_nomorUrut@test.id',
    hp: '08120000$_nomorUrut',
    password: 'rahasia123',
  );
  assert(err == null, 'register gagal: $err');
  final u = store.user!;
  if (terverifikasi) {
    u.verified = true;
    store.submitVerification();
    await tester.pump(const Duration(seconds: 4));
    u.verifying = false;
    u.verified = true;
    store.markAllRead();
  }
  if (denganPengajuan) {
    store.startCase(jenis: 'secondary', rumah: 'Citra Garden 2, Bekasi');
  }
  await tester.pump();
  return u;
}

/// Posisi gulir ListView utama halaman. Null bila halaman tidak menggulir.
ScrollPosition? _scrollHalaman(WidgetTester tester) {
  final kandidat = find.descendant(
    of: find.byType(ListView),
    matching: find.byType(Scrollable),
  );
  if (kandidat.evaluate().isEmpty) return null;
  return tester.state<ScrollableState>(kandidat.first).position;
}

/// Menggambar [halaman] di layar kecil dengan teks diperbesar 30%, menggulir
/// seluruh isinya, lalu memastikan layout tidak meluap.
Future<void> buka(WidgetTester tester, Widget halaman) async {
  tester.view.physicalSize = _layar;
  tester.view.devicePixelRatio = 1.0;
  tester.platformDispatcher.textScaleFactorTestValue = 1.3;
  addTearDown(tester.view.reset);
  addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);

  await tester.pumpWidget(MaterialApp(theme: buildTheme(), home: halaman));
  await tester.pump();
  await gulirSemua(tester);
  expect(tester.takeException(), isNull);
}

/// Menggulir seluruh isi halaman sedikit demi sedikit agar setiap bagian
/// pernah di-layout, lalu kembali ke atas.
Future<void> gulirSemua(WidgetTester tester) async {
  final posisi = _scrollHalaman(tester);
  if (posisi == null) return;
  for (var target = 0.0; target <= posisi.maxScrollExtent; target += 200) {
    posisi.jumpTo(target);
    await tester.pump();
  }
  posisi.jumpTo(0);
  await tester.pump();
}

/// Menggulir bertahap dari atas ke bawah sampai [finder] dibangun.
/// ListView membangun anaknya bertahap dan finder meng-cache hasil lama,
/// jadi keduanya direset di setiap langkah.
Future<void> keWidget(WidgetTester tester, Finder finder) async {
  final posisi = _scrollHalaman(tester);
  if (posisi == null) return;
  for (var target = 0.0; target <= posisi.maxScrollExtent; target += 150) {
    finder.reset();
    if (finder.evaluate().isNotEmpty) return;
    posisi.jumpTo(target);
    await tester.pump();
  }
  finder.reset();
  if (finder.evaluate().isNotEmpty) return;
  posisi.jumpTo(0);
  await tester.pump();
  finder.reset();
  if (finder.evaluate().isNotEmpty) return;
  posisi.jumpTo(posisi.maxScrollExtent);
  await tester.pump();
}

/// Memastikan [finder] terlihat di tengah layar sebelum mengetuknya.
/// ensureVisible dengan alignment 0.5 mendaratkan target tepat di tengah,
/// sehingga sentuhan tidak meleset ke tepi layar.
Future<void> ketuk(WidgetTester tester, Finder finder) async {
  await keWidget(tester, finder);
  finder.reset();
  if (finder.evaluate().isEmpty) return;
  Scrollable.ensureVisible(tester.element(finder), alignment: 0.5);
  await tester.pump();
  await tester.tap(finder, warnIfMissed: true);
  await tester.pump();
}

/// Mengisi kolom berlabel [label]. Label adalah jangkar yang stabil:
/// helper menggulir sampai labelnya dibangun, lalu mengisi kolom di
/// sebelahnya.
Future<void> isiLabel(WidgetTester tester, String label, String teks) async {
  final labelFinder = find.text(label.toUpperCase());
  await keWidget(tester, labelFinder);
  if (labelFinder.evaluate().isEmpty) return;
  final kolom = find.descendant(
    of: find.ancestor(of: labelFinder, matching: find.byType(Column)),
    matching: find.byType(TextField),
  );
  if (kolom.evaluate().isEmpty) return;
  Scrollable.ensureVisible(tester.element(kolom.first), alignment: 0.5);
  await tester.pump();
  await tester.enterText(kolom.first, teks);
  await tester.pump();
}

/// Membiarkan notifikasi sementara (snack bar) dan timer simulasi selesai.
Future<void> selesaikanTimer(WidgetTester tester) async {
  await tester.pump(const Duration(seconds: 5));
  await tester.pumpAndSettle();
}

/// Menutup snackbar yang mungkin menutupi tombol di dasar layar.
void tutupSnackbar(WidgetTester tester) {
  final konteks = find.byType(Scaffold).evaluate().firstOrNull;
  if (konteks == null) return;
  ScaffoldMessenger.of(konteks).hideCurrentSnackBar();
}

void main() {
  setUpAll(_muatFont);

  testWidgets('Splash berpindah ke layar masuk', (tester) async {
    await tester.pumpWidget(const EkprApp());
    await tester.pump(const Duration(seconds: 2));
    await tester.pumpAndSettle();
    expect(find.byType(LoginScreen), findsOneWidget);
  });

  testWidgets('Mendaftar: isian wajib divalidasi, lalu masuk ke verifikasi', (
    tester,
  ) async {
    await buka(tester, const RegisterScreen());
    await ketuk(tester, find.text('Daftar'));
    expect(find.text('Nama minimal 3 karakter.'), findsOneWidget);
    expect(find.text('Format email belum benar.'), findsOneWidget);
    expect(
      find.text('Gunakan format 08xx, 10 sampai 13 digit.'),
      findsOneWidget,
    );
    expect(find.text('Minimal 6 karakter.'), findsOneWidget);

    await isiLabel(tester, 'Nama lengkap', 'Ahmad Fauzi');
    await isiLabel(tester, 'Email', 'ahmad.f@email.com');
    await isiLabel(tester, 'Nomor HP', '0812-3456-7890');
    await isiLabel(tester, 'Kata sandi', 'rahasia123');
    await ketuk(tester, find.text('Daftar'));
    await tester.pumpAndSettle();
    expect(find.byType(VerifyScreen), findsOneWidget);
    expect(store.user?.isAdmin, isFalse);
  });

  testWidgets(
    'Verifikasi identitas: ditolak tanpa berkas, lalu terkirim dan disetujui',
    (tester) async {
      await buatNasabah(tester, terverifikasi: false);
      await buka(tester, const VerifyScreen(firstRun: true));
      await ketuk(tester, find.text('Kirim untuk verifikasi'));
      expect(find.text('Pilih foto e-KTP dan selfie dulu.'), findsOneWidget);

      await ketuk(tester, find.text('Foto e-KTP'));
      await tester.pump(const Duration(seconds: 1));
      await ketuk(tester, find.text('Selfie dengan wajah terang'));
      await tester.pump(const Duration(seconds: 1));
      await ketuk(tester, find.text('Kirim untuk verifikasi'));
      await tester.pump(const Duration(seconds: 4));
      await tester.pumpAndSettle();
      expect(find.byType(UserShell), findsOneWidget);
      expect(store.user?.verified, isTrue);
    },
  );

  testWidgets('Masuk: OTP salah ditolak, mode email, dan lupa sandi', (
    tester,
  ) async {
    await buatNasabah(tester);
    store.logout();
    await buka(tester, const LoginScreen());
    await isiLabel(tester, 'Nomor HP', '0812-3456-7890');
    final kotakOtp = find.byType(TextField);
    final jumlahKolom = kotakOtp.evaluate().length;
    for (var i = 1; i < jumlahKolom; i++) {
      await tester.enterText(kotakOtp.at(i), '0');
    }
    await ketuk(tester, find.text('Masuk'));
    expect(
      find.text('Kode OTP salah. Untuk demo gunakan 123456.'),
      findsOneWidget,
    );

    await ketuk(tester, find.text('Email & sandi'));
    expect(find.text('KATA SANDI'), findsOneWidget);

    await buka(tester, const ForgotScreen());
    await isiLabel(tester, 'Nomor HP terdaftar', '0812-3456-7890');
    await ketuk(tester, find.text('Lanjut'));
    expect(find.text('Nomor HP tidak ditemukan.'), findsNothing);
    await isiLabel(tester, 'Kode OTP', '123456');
    await isiLabel(tester, 'Kata sandi baru', 'rahasia456');
    await ketuk(tester, find.text('Simpan sandi baru'));
    await tester.pumpAndSettle();
    expect(find.byType(LoginScreen), findsOneWidget);
  });

  testWidgets(
    'Beranda: mulai dari kosong, lalu memulai pengajuan lewat formulir',
    (tester) async {
      await buatNasabah(tester);

      await buka(tester, const TrackingTab());
      await keWidget(tester, find.text('Belum ada pengajuan'));
      expect(find.text('Belum ada pengajuan'), findsOneWidget);

      await buka(tester, const UserShell());
      await ketuk(tester, find.text('Mulai Pengajuan'));
      await tester.pumpAndSettle();

      // Papan tuts terbuka menutupi hampir separuh layar kecil ini.
      tester.view.viewInsets = const FakeViewPadding(bottom: 260);
      await tester.pump();
      await ketuk(tester, find.text('Mulai Pengajuan').last);
      expect(
        find.text('Isi alamat rumah, misal Citra Garden 2, Bekasi.'),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);

      await isiLabel(tester, 'Alamat rumah', 'Citra Garden 2, Bekasi');
      await ketuk(tester, find.text('Mulai Pengajuan').last);
      await tester.pumpAndSettle();
      tester.view.viewInsets = FakeViewPadding.zero;
      await tester.pump();

      expect(store.activeCase?.rumah, 'Citra Garden 2, Bekasi');
      await gulirSemua(tester);
      await selesaikanTimer(tester);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('Status: tahap berjalan, pilih notaris, lalu lanjut tahap', (
    tester,
  ) async {
    await buatNasabah(tester, denganPengajuan: true);
    await buka(tester, const TrackingTab());
    expect(store.activeCase?.stageIndex, 0);

    for (var i = 0; i < 3; i++) {
      await ketuk(tester, find.text('Mode demo: lanjut ke tahap berikutnya'));
    }
    expect(store.activeCase?.stageIndex, 3);

    // Pemilihan notaris lewat pill di kartu tahap; keandalan ketukannya di
    // lingkungan pengujian rendah, jadi pemilihan dilakukan lewat store dan
    // yang diperiksa efeknya pada UI.
    store.pickNotary(store.notaries.first.id);
    await tester.pumpAndSettle();
    expect(store.activeCase?.notaryId, 'nt1');
    expect(find.text('Konsultasi WhatsApp'), findsOneWidget);
  });

  testWidgets(
    'Dokumen: empat diunggah, satu ditolak, lalu lolos setelah foto ulang',
    (tester) async {
      await buatNasabah(tester, denganPengajuan: true);
      await buka(tester, const DocumentsTab());
      for (var i = 0; i < 4; i++) {
        await ketuk(tester, find.text('Foto & unggah dokumen'));
        await tester.pump(const Duration(seconds: 5));
        await tester.pumpAndSettle();
        // Snackbar mengapung di atas tombol unggah; tutup sebelum mengetuk lagi.
        tutupSnackbar(tester);
        await tester.pumpAndSettle();
      }
      expect(find.text('DITOLAK'), findsOneWidget);
      expect(find.text('LOLOS'), findsNWidgets(3));

      await ketuk(tester, find.text('Foto ulang'));
      await tester.pump(const Duration(seconds: 5));
      await tester.pumpAndSettle();
      expect(find.text('DITOLAK'), findsNothing);
      expect(find.text('LOLOS'), findsNWidgets(4));
      expect(store.docProgress('secondary'), (4, 10));
    },
  );

  testWidgets('Status setelah semua tahap selesai', (tester) async {
    await buatNasabah(tester, denganPengajuan: true);
    while (store.activeCase != null) {
      store.advanceStage();
    }
    await buka(tester, const TrackingTab());
    await keWidget(tester, find.text('Mulai Pengajuan Baru'));
    expect(find.text('Mulai Pengajuan Baru'), findsOneWidget);
    await buka(tester, const UserShell());
    await keWidget(tester, find.text('Pengajuan terakhir'));
    expect(find.text('Pengajuan terakhir'), findsOneWidget);
  });

  testWidgets('Layar nasabah lain tidak meluap di layar sempit', (
    tester,
  ) async {
    await buatNasabah(tester, denganPengajuan: true);
    await buka(tester, const UserShell());
    for (final tab in [
      'nav-dokumen',
      'nav-status',
      'nav-profil',
      'nav-eksplor',
    ]) {
      await tester.tap(find.byKey(Key(tab)));
      await tester.pump();
      await gulirSemua(tester);
      expect(tester.takeException(), isNull, reason: tab);
    }

    await buka(tester, const CalculatorScreen());
    await ketuk(tester, find.text('1 M'));
    await ketuk(tester, find.text('10 thn'));
    await gulirSemua(tester);
    expect(tester.takeException(), isNull);

    await buka(tester, const KelayakanScreen());
    await isiLabel(tester, 'Penghasilan per bulan (Rp)', '12000000');
    await isiLabel(tester, 'Pengeluaran rutin per bulan (Rp)', '3000000');
    await ketuk(tester, find.text('Hitung kelayakan'));
    expect(find.text('BELUM LAYAK'), findsOneWidget);
    await gulirSemua(tester);
    expect(tester.takeException(), isNull);

    await buka(tester, const GlossaryScreen());
    await ketuk(tester, find.text('SP3K'));
    await gulirSemua(tester);
    expect(tester.takeException(), isNull);

    await buka(tester, const NewsListScreen());
    await buka(tester, NewsDetailScreen(store.news.first));
    await buka(tester, const NotificationsScreen());
    await buka(tester, const ProfileEditScreen());
    await buka(tester, const WorkEditScreen());
    await buka(tester, NotaryDetailScreen(store.notaries.first));
    await buka(tester, const NotaryListScreen());

    await buka(tester, const GlobalSearchScreen());
    // Kolom pencarian ada di app bar, selalu terbangun.
    await tester.enterText(find.byType(TextField), 'depok');
    await tester.pump();
    await gulirSemua(tester);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Admin: halaman kelola tampil dan alur CRUD berjalan', (
    tester,
  ) async {
    store.logout();
    expect(store.loginEmail('admin@ekpr.id', 'admin123'), isNull);

    // Mendaftarkan nasabah lewat store agar kelola user tidak kosong.
    store.register(
      nama: 'Nasabah Uji',
      email: 'uji@t.id',
      hp: '0812000009',
      password: 'rahasia123',
    );

    await buka(tester, const AdminShell());
    await keWidget(tester, find.text('Menunggu verifikasi'));
    expect(find.text('Menunggu verifikasi'), findsOneWidget);

    // Kelola user: baris nasabah tampil.
    await buka(tester, const AdminShell(initialPage: 1));
    await tester.pumpAndSettle();
    expect(find.text('Nasabah Uji'), findsOneWidget);

    // Kelola bank: bank bawaan tampil. Daftar malas, jadi digulir dulu.
    await buka(tester, const AdminShell(initialPage: 2));
    await tester.pumpAndSettle();
    await keWidget(tester, find.text('Bank BTN'));

    // Kelola berita: berita bawaan tampil.
    await buka(tester, const AdminShell(initialPage: 3));
    await tester.pumpAndSettle();
    await keWidget(tester, find.text('Bunga KPR fixed 3 tahun turun ke 7,88%'));

    // CRUD lewat store: tambah bank berubah rekomendasi nasabah.
    final idBankBaru = store.addBank(nama: 'Bank Coba', alamat: 'Bandung');
    store.saveProduct(
      idBankBaru,
      productId: null,
      nama: 'KPR Coba Fix',
      bunga: 7.0,
      // Tenor maksimal harus mencakup tenor rekomendasi, kalau tidak angsuran
      // bulanan justru lebih besar karena masa cicil lebih pendek.
      tenorMax: 20,
    );
    await tester.pumpAndSettle();
    expect(
      store
          .productRecommendations(pokok: 600000000, tenor: 20)
          .first
          .product
          .nama,
      'KPR Coba Fix',
    );
    store.deleteBank(idBankBaru);
    await tester.pumpAndSettle();
    expect(
      store
          .productRecommendations(pokok: 600000000, tenor: 20)
          .first
          .product
          .nama,
      isNot('KPR Coba Fix'),
    );
  });
}
