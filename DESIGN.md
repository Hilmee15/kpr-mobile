# E-KPR — Design System

Identity concept: **"tinta resmi"** (official ink). Formal, institutional, document-grade:
cool white surfaces, blue-black document ink as the primary color, hairline rules,
small-caps section labels, numbered stages, and a single seal-gold accent. The gold is
reserved for the two moments that sell the product — the current process stage and the
total up-front cost.

Deliberately excluded: gradients, glow, glassmorphism, purple, warm cream, snow-white
page bases (page background is `#F5F6F8`, cards `#FFFFFF`), decorative dots, emoji.

## Color

| Token | Value | Use |
|---|---|---|
| Halaman | `#F5F6F8` | App background — white with a breath of cool grey |
| Permukaan | `#FFFFFF` | Cards, sheets, headers |
| Sisipan | `#EFF1F4` | Insets, chat note panels, footers |
| Tinta | `#1B2733` | Primary text (blue-black, never pure black) |
| Tinta redup | `#57646F` | Secondary text, MENUNGGU stamp |
| Garis | `#DCE1E7` / `#C3CBD4` | Hairlines and strong rules |
| Tinta resmi | `#1F3A5F` | Primary: buttons, active nav, case header, done nodes |
| Segel (accent) | `#8C6A2F` | **Only** current tracking step + total biaya di awal + "Segera" labels |
| Lolos | `#2E6E4E` | Verified/approved stamps |
| Bata | `#A6322A` | DITOLAK stamp (red stamp ink), destructive |

## Typography

- **Source Serif 4** (600–700) — wordmark, screen titles, notary names. Official
  document gravitas without decorative warmth.
- **Public Sans** (400–700) — all UI text and numerals. Designed for government digital
  services; formal, neutral, highly legible. Tabular numerals everywhere money appears.

Scale: screen title 18–22px serif, body 13–14px, small caps labels 9.5–11px with
`letter-spacing: 0.1–0.16em`, hero figure 28px/700.

## Formal vocabulary

- **Letterhead header** — sticky app header with a double hairline rule beneath it
  (official letterhead motif), used once per screen.
- **Small-caps section labels** with a trailing hairline (`LAYANAN`, `KABAR KPR`).
- **Numbered everything** — checklist rows `01…10`, timeline stages `TAHAP 01…07`.
- **Definition-list notary card** — `LOKASI / RATING / SPESIALIS / TARIF` as labeled
  rows, like a dossier.
- **Status stamps** — 1.5px currentColor border, uppercase, letter-spaced, no fill.
- **Seal line** — 3px gold top border on the active-case card header only.

## Components (css/styles.css)

- `.app` — 430px max-width shell, hairline side borders on wide viewports.
- `.sheet`, `.rowitem` — cards and list rows with hairline dividers.
- `.btn-solid` (navy), `.btn-outline` — radius 6px, no shadows.
- `.chip` groups — segmented calculator inputs; active = navy fill.
- `.casecard` — active application: navy header (gold seal line) + progress body.
- `.ledger` — ruled cost breakdown with a 2px ink rule above the gold total.
- `.banktable` — formal hairline table for rate comparison.
- `.timeline` — 17px nodes: done = navy filled, current = gold, future = hollow.
- `.stamp` — status labels (see colors above).

## Screens & routes

| Route | Screen | Decision it serves |
|---|---|---|
| `#/masuk` | Masuk | OTP or email+password; states the encryption law |
| `#/daftar` | Daftar | Register with full field validation |
| `#/lupa` | Lupa sandi | OTP + new password reset |
| `#/verifikasi` | Verifikasi identitas | e-KTP + selfie upload tiles |
| `#/beranda` | Beranda | "Where is my process" first; tools and news below |
| `#/kalkulator` | Kalkulator KPR | Affordability + up-front ledger + product recommendations |
| `#/kelayakan` | Cek kelayakan | Income/expense inputs → verdict stamp + DP advice |
| `#/kamus` | Kamus istilah | Searchable accordion glossary |
| `#/berita`, `#/berita-detail` | Kabar KPR | News list + article |
| `#/dokumen` | Dokumen | Per-KPR-type checklist; upload → review simulation |
| `#/lacak` | Lacak | The killer screen: 7 numbered stages + demo advance |
| `#/notaris`, `#/notaris-detail` | Cari notaris | Search/filter/sort; dossier + reviews + assign |
| `#/chat` | Chat notaris | Text + file attachments; canned replies |
| `#/notifikasi` | Notifikasi | Unread badge, mark-all-read |
| `#/profil`, `#/profil-edit`, `#/profil-kerja` | Profil | Identity, personal data, income |
| `#/admin`, `#/admin-users`, `#/admin-banks`, `#/admin-news` | Panel admin | Stats, verification queue, user/bank/news CRUD |

## Working behavior (js/app.js)

- Hash router with role guards (public / user / admin) and per-route renderers.
- Auth: register (validated), login via OTP or email+password, password reset, logout.
- Identity verification with file tiles; auto-approved after 4s (labelled demo).
- Live calculator: annuity formula, BPHTB 5%, notaris ±1%, provisi 1%, PNBP 250rb,
  32% income ratio; product recommendations computed from admin-managed bank data.
- Kelayakan: ratio verdict (Layak / Perlu DP lebih besar / Belum layak) with the
  computed DP bump needed to reach ±32%.
- Checklist tabs switch KPR type; uploads queue as MENUNGGU then auto-approve
  with a notification; "Foto ulang" moves rejected docs back to review.
- Notaris: live search, specialty chips, genuine sorting, detail with reviews,
  one-click assignment to the active case.
- Chat threads per notary; text + file attachments; rotating canned replies.
- Tracking timeline with a clearly-labelled demo control to advance stages.
- Notifications with unread badge and mark-all-read.
- Admin: stat tiles from real counts, verification queue, user edit/delete,
  bank & product CRUD, news CRUD — all persist to localStorage and immediately
  affect the user side.

## Honesty rules

- Phase-2 features (video call, e-sign, register flow, kamus istilah) carry a visible
  gold "Segera" label — never a dead control.
- Every estimate is labelled estimasi; BPHTB notes the NJOP caveat.
- Rejected states name the cause and the next action.

## Run

Open `index.html` directly, or serve the folder (`python -m http.server`) and use a
mobile viewport (390×844). No build step; icons are vendored at
`js/vendor/lucide.min.js`; fonts load from Google Fonts with system fallbacks.
