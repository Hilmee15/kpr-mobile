# E-KPR

E-KPR is a mobile app that guides a home buyer in Indonesia through a KPR application, from the first loan estimate to the transfer of the property certificate. Along the way it brings in the notary, who handles the legal paperwork. The pitch we use internally: "Halodoc for KPR".

The project is a frontend only. There is no server, no database and no real bank or notary connection. All data lives in memory and comes from sample data in the code, so the whole app can be tried without any setup beyond Flutter.

## Terms used in the app

The UI is in Indonesian. These are the words you will meet in the code and the screens.

| Term | Meaning |
|---|---|
| KPR | Kredit Pemilikan Rumah, a home loan from a bank |
| Nasabah | The customer, here the person applying for a KPR |
| Notaris | The notary who prepares and witnesses the property deeds |
| AJB | Akta Jual Beli, the deed of sale |
| APHT | Akta Pemberian Hak Tanggungan, the deed that registers the bank's claim on the property |
| SP3K | Surat Persetujuan Penyediaan Kredit, the bank's written loan approval |
| BPHTB | The land and building acquisition tax paid by the buyer |
| NJOP | The government's assessed value of a property, used as the base for several fees |
| BPN | The national land agency that registers certificates |

## What the app does

There are two kinds of accounts: a nasabah and an admin.

| Area | What a nasabah can do |
|---|---|
| Learn | Use the KPR calculator, which shows the monthly installment plus the costs due up front (down payment, BPHTB, notary fee, bank provision fee, PNBP) and what share of income the installment takes. Check eligibility against an income ratio. Read the glossary and the KPR news |
| Compare | See loan products from the banks in the database, sorted by monthly installment |
| Apply | Start a case for a secondary home, a new home or a loan takeover. Each type has its own document checklist with a progress bar |
| Documents | Upload each document. A check runs after a few seconds and returns Approved, Waiting or Rejected. A rejected document shows the reason and a retake button |
| Notary | Search notaries, filter by specialty, sort by distance, fee or rating, read the profile and reviews, then pick one for the case. A button opens WhatsApp with that notary |
| Track | Follow the case through seven stages, from document verification to the certificate transfer |
| Account | Register, log in with phone and OTP or with email and password, reset a password, verify identity with a KTP and a selfie, edit the profile, read notifications |

The seven stages, in order: document verification, bank credit analysis, SP3K issued, certificate check at BPN, deed preparation (AJB and APHT), signing appointment, certificate transfer.

| Area | What an admin can do |
|---|---|
| Dashboard | See user statistics and the queue of identity checks |
| Users | Edit or delete users |
| Banks | Add, edit or delete banks and their loan products. A change shows up in the nasabah's recommendations right away |
| News | Write, edit or delete articles. They appear on the nasabah's home screen |

### What is simulated

| Feature | Real behavior | What the app does instead |
|---|---|---|
| Identity check | A person or a service reviews the KTP and selfie | Approves automatically after a few seconds |
| Document check | Admin reviews each file | Result appears after a few seconds |
| OTP | Sent by message | The login screen prints the demo code, `123456` |
| Case progress | Moves when a bank or notary acts | A demo button moves the case to the next stage |
| Bank rates, notaries, reviews, news | Come from real sources | Sample data written in `lib/core/store.dart`. None of it is a real offer or a real person |

Not built: a backend, in app chat with a notary (the WhatsApp button replaces it), video consultation, electronic signing, OTP delivery through WhatsApp or SMS. Video and e-signature are labeled "Segera" or phase 2 in the screens.

## Run it

You need the Flutter SDK with Dart 3.8.1 or newer, which is what `pubspec.yaml` requires. Run `flutter doctor` first to confirm the install.

```bash
cd flutter_app
flutter pub get
flutter run -d chrome
```

`flutter run` with no device flag picks a connected device or emulator, but only the web platform is set up at the moment. Read "Android and iOS are not set up yet" below before trying a phone.

Run the tests with:

```bash
cd flutter_app
flutter test
flutter analyze
```

The tests cover splash, register, login, forgot password, the status flow, the admin CRUD flow, and a check that user screens do not overflow at a 320 by 568 phone size.

## Try the app

1. Open the app and register as a nasabah. No customer account exists in the sample data, so you need to create one.
2. Log in with the phone number and the OTP `123456`, or with the email and password you chose.
3. Go through identity verification. It approves itself after a few seconds.
4. On the Eksplor tab, open the calculator and set a price, down payment, tenor and rate.
5. Start a case from the Status tab, choose the loan type, then open the Dokumen tab and upload documents. Wait for each result.
6. Open the notary list, pick one, and watch the Status tab. Use the demo button to move through the seven stages.
7. Log out and log in as the admin to manage banks and news. The admin account is created in the `_seed()` method in `lib/core/store.dart`, so the credentials are in that file. Change a bank rate, then log back in as the nasabah and check that the recommendations moved.

Data returns to the sample state on every hot restart (`Shift+R`) and every full restart, because nothing is saved to disk.

## Code layout

```
flutter_app/
  lib/
    main.dart, app.dart     entry point and MaterialApp
    core/
      store.dart            all state, sample data and actions (AppStore, a ChangeNotifier)
      models.dart           UserProfile, Bank, BankProduct, Notary, KprCase, DocItem, Stage, NewsItem
      format.dart           rupiah formatting, annuity formula, dates
      theme.dart            color tokens (class Ek) and the Material theme
      whatsapp.dart         opens wa.me links through url_launcher
    widgets/                shared widgets and the house illustration drawn with CustomPaint
    features/
      auth/                 splash, login, register, forgot password
      user/                 four tab shell plus every nasabah screen
      admin/                drawer shell, dashboard, users, banks, news
  test/widget_test.dart
  web/                      Flutter web shell
prototype-web/              the first version, plain HTML, CSS and JS
docs/                       design notes and diagrams
```

The only dependencies are `url_launcher` and `cupertino_icons`.

Everything the UI shows or changes goes through `AppStore`. To connect a real backend, replace the action methods in `store.dart` with API calls and leave the screens alone.

## Android and iOS are not set up yet

`flutter_app` only has the `web/` platform folder. There is no `android/` or `ios/` folder yet, so the app cannot be built for a phone until someone generates them:

```bash
cd flutter_app
flutter create --platforms=android,ios .
```

This adds the platform folders without touching `lib/`. Commit the result so everyone gets the same setup. WhatsApp links on Android 11 and later may also need a `<queries>` entry in the Android manifest, which you should test on a real device.

## The web prototype

`prototype-web/` is the first version of the app, built as one HTML page with plain CSS and JS and no build step. It came before the Flutter app and has a few things the Flutter app does not, such as chat with a notary. It is kept as a reference for flows and design, and it is not the product.

```bash
cd prototype-web
python -m http.server 8000
```

Open `http://localhost:8000` and set the browser to a phone viewport such as 390 by 844. Data is stored in the browser's localStorage. Run `EKPR.reset()` in the browser console to clear it. Its demo accounts are defined in `prototype-web/js/data.js`.

## Two design systems

`docs/DESIGN.md` describes the design system of the web prototype: dark blue ink on cool white, with a gold accent used only for the current stage and the total up front cost. The Flutter app has its own look, with a pink accent, and its tokens live in `flutter_app/lib/core/theme.dart`. The two are not in sync yet. Decide which one wins before adding new screens.

## Working on the project

- Write UI text in Indonesian, and keep code comments in Indonesian as the existing files do.
- Run `flutter analyze` and `flutter test` before opening a pull request.
- The repo uses LF line endings (see `.gitattributes`). Set your editor to match, otherwise whole files show up as changed.
- Keep sample data labeled as sample data. Do not put real people, real bank offers or real prices into `store.dart` without a source.
- Passwords are stored as plain text in the sample data. That is fine for a demo and must not survive into a real backend.