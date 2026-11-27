/* E-KPR — application logic
   Router, autentikasi, dan seluruh fitur dummy:
   kalkulator + rekomendasi produk, kelayakan, kamus, berita, dokumen
   (upload + simulasi verifikasi), lacak, notaris (cari/sort/filter/detail/
   pilih), chat + lampiran, notifikasi, profil, dan panel admin
   (user, bank, berita). Data di js/data.js (localStorage). */

(function () {
  "use strict";

  var EKPR = window.EKPR;
  var db = EKPR.db;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function icons() { if (window.lucide) lucide.createIcons(); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function nowStamp() {
    var d = new Date();
    return ("0" + d.getHours()).slice(-2) + "." + ("0" + d.getMinutes()).slice(-2);
  }

  function digits(s) { return String(s || "").replace(/\D/g, ""); }

  function notify(judul, isi) {
    db.notifikasi.unshift({
      id: EKPR.uid("x"), judul: judul, isi: isi,
      waktu: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short" }) + ", " + nowStamp(),
      dibaca: false
    });
    EKPR.save();
    renderBadge();
  }

  /* ================================================================== */
  /* Router                                                              */
  /* ================================================================== */

  var USER_NAV = ["beranda", "dokumen", "lacak", "notaris", "profil"];
  var ADMIN_ROUTES = ["admin", "admin-users", "admin-banks", "admin-news"];
  var PUBLIC = ["masuk", "daftar", "lupa"];
  var NO_NAV = ["masuk", "daftar", "lupa", "verifikasi", "kalkulator", "kelayakan",
    "kamus", "berita", "berita-detail", "chat", "notifikasi",
    "profil-edit", "profil-kerja", "notaris-detail"];

  var RENDER = {}; /* diisi di bawah: RENDER[route] = fn(params) */

  function parseHash() {
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("?");
    var params = {};
    (parts[1] || "").split("&").forEach(function (kv) {
      var p = kv.split("=");
      if (p[0]) params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
    });
    return { route: parts[0] || "masuk", params: params };
  }

  function renderRoute() {
    var page = parseHash();
    var route = page.route;
    var user = EKPR.user();

    if (PUBLIC.indexOf(route) === -1 && !user) { location.hash = "#/masuk"; return; }
    if (user && user.role === "admin" && ADMIN_ROUTES.indexOf(route) === -1) { location.hash = "#/admin"; return; }
    if (user && user.role !== "admin" && ADMIN_ROUTES.indexOf(route) !== -1) { location.hash = "#/beranda"; return; }

    $$(".screen").forEach(function (s) {
      s.classList.toggle("is-active", s.dataset.screen === route);
    });

    var isAdmin = ADMIN_ROUTES.indexOf(route) !== -1;
    $("#bottomnav").style.display = (!isAdmin && NO_NAV.indexOf(route) === -1) ? "" : "none";
    var anav = $("#adminnav");
    anav.hidden = !isAdmin;
    anav.style.display = isAdmin ? "flex" : "none";

    $$("#bottomnav a").forEach(function (a) {
      if (a.dataset.nav === route) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    $$("#adminnav a").forEach(function (a) {
      if (a.dataset.nav === route) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });

    window.scrollTo(0, 0);
    if (RENDER[route]) RENDER[route](page.params);
    icons();
  }

  window.addEventListener("hashchange", renderRoute);

  /* ================================================================== */
  /* Autentikasi                                                         */
  /* ================================================================== */

  function findUserByHp(hp) {
    var d = digits(hp);
    return db.users.find(function (u) { return digits(u.hp) === d && d.length > 5; }) || null;
  }

  function loginAs(u) {
    db.session = { userId: u.id };
    EKPR.save();
    location.hash = u.role === "admin" ? "#/admin" : "#/beranda";
  }

  function bindAuth() {
    /* OTP inputs */
    var inputs = $$(".otp-input");
    inputs.forEach(function (input, i) {
      input.addEventListener("input", function () {
        input.value = input.value.replace(/\D/g, "").slice(0, 1);
        if (input.value && i < inputs.length - 1) inputs[i + 1].focus();
      });
      input.addEventListener("keydown", function (e) {
        if (e.key === "Backspace" && !input.value && i > 0) inputs[i - 1].focus();
      });
    });

    var errBox = $("#masuk-error");
    function showErr(msg) { errBox.textContent = msg; errBox.classList.add("is-on"); }
    function clearErr() { errBox.textContent = ""; errBox.classList.remove("is-on"); }

    $("#btn-masuk").addEventListener("click", function () {
      clearErr();
      var u = findUserByHp($("#in-phone").value);
      if (!u) return showErr("Nomor HP belum terdaftar. Daftar dulu ya — atau pakai akun demo di bawah.");
      var code = inputs.map(function (i) { return i.value; }).join("");
      if (code !== "123456") return showErr("Kode OTP salah. Untuk demo, gunakan 123456.");
      loginAs(u);
    });

    $("#btn-masuk-sandi").addEventListener("click", function () {
      clearErr();
      var email = $("#in-email").value.trim().toLowerCase();
      var pass = $("#in-pass").value;
      var u = db.users.find(function (x) { return x.email.toLowerCase() === email; });
      if (!u || u.password !== pass) return showErr("Email atau kata sandi salah.");
      loginAs(u);
    });

    $("#toggle-masuk").addEventListener("click", function (e) {
      e.preventDefault();
      var otpBox = $("#masuk-otp"), sandiBox = $("#masuk-sandi");
      var otpMode = !otpBox.hidden;
      otpBox.hidden = otpMode;
      sandiBox.hidden = !otpMode;
      this.textContent = otpMode ? "Masuk dengan nomor HP & OTP" : "Masuk dengan email & sandi";
      clearErr();
    });

    /* Daftar */
    function setErr(which, msg) {
      var f = $("#f-" + which), e = $("#err-" + which);
      if (f) f.classList.toggle("is-bad", !!msg);
      if (e) { e.textContent = msg || ""; e.classList.toggle("is-on", !!msg); }
    }
    ["nama", "email", "hp", "pass"].forEach(function (k) { setErr(k, ""); });

    $("#btn-daftar").addEventListener("click", function () {
      var nama = $("#rg-nama").value.trim();
      var email = $("#rg-email").value.trim();
      var hp = $("#rg-hp").value.trim();
      var pass = $("#rg-pass").value;
      var ok = true;

      if (nama.length < 3) { setErr("nama", "Nama minimal 3 karakter, sesuai KTP."); ok = false; } else setErr("nama", "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setErr("email", "Format email belum benar."); ok = false; } else setErr("email", "");
      var dh = digits(hp);
      if (!/^08\d{8,11}$/.test(dh)) { setErr("hp", "Gunakan format 08xx (9–13 digit)."); ok = false; } else setErr("hp", "");
      if (pass.length < 6) { setErr("pass", "Kata sandi minimal 6 karakter."); ok = false; } else setErr("pass", "");

      if (ok && findUserByHp(hp)) { setErr("hp", "Nomor HP ini sudah terdaftar."); ok = false; }
      if (ok && db.users.some(function (u) { return u.email.toLowerCase() === email.toLowerCase(); })) {
        setErr("email", "Email ini sudah terdaftar."); ok = false;
      }
      if (!ok) return;

      var u = {
        id: EKPR.uid("u"), nama: nama, email: email, hp: hp, password: pass,
        role: "user", verified: false, pekerjaan: "", penghasilan: 0, pengeluaran: 0, alamat: ""
      };
      db.users.push(u);
      notify("Selamat datang di E-KPR", "Satu langkah lagi: verifikasi identitas dengan e-KTP dan selfie.");
      db.session = { userId: u.id };
      EKPR.save();
      location.hash = "#/verifikasi";
    });

    /* Lupa sandi */
    $("#btn-lupa-kirim").addEventListener("click", function () {
      var e1 = $("#lupa-error");
      e1.textContent = ""; e1.classList.add("is-on");
      var u = findUserByHp($("#lp-hp").value);
      if (!u) { e1.textContent = "Nomor HP tidak ditemukan."; return; }
      $("#lupa-step1").hidden = true;
      $("#lupa-step2").hidden = false;
    });

    $("#btn-lupa-simpan").addEventListener("click", function () {
      var e2 = $("#lupa-error2");
      e2.textContent = ""; e2.classList.add("is-on");
      var u = findUserByHp($("#lp-hp").value);
      var otp = $("#lp-otp").value.trim();
      var baru = $("#lp-baru").value;
      if (!u) { e2.textContent = "Nomor HP tidak ditemukan."; return; }
      if (otp !== "123456") { e2.textContent = "Kode OTP salah (demo: 123456)."; return; }
      if (baru.length < 6) { e2.textContent = "Kata sandi minimal 6 karakter."; return; }
      u.password = baru;
      EKPR.save();
      $("#lupa-step1").hidden = false;
      $("#lupa-step2").hidden = true;
      $("#lp-otp").value = ""; $("#lp-baru").value = "";
      location.hash = "#/masuk";
    });

    /* Keluar */
    function doLogout(e) { e.preventDefault(); db.session = null; EKPR.save(); location.hash = "#/masuk"; }
    $("#btn-keluar").addEventListener("click", doLogout);
    $("#btn-admin-keluar").addEventListener("click", doLogout);
  }

  /* Verifikasi e-KTP + selfie */

  function bindVerifikasi() {
    function wireDrop(dropId, inputId) {
      var drop = $(dropId), input = $(inputId);
      drop.addEventListener("click", function () { input.click(); });
      drop.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
      input.addEventListener("change", function () {
        if (input.files.length) {
          drop.classList.add("has-file");
          $("b", drop).textContent = input.files[0].name;
          $("span", drop).textContent = "Terpilih — ketuk lagi untuk mengganti.";
        }
      });
    }
    wireDrop("#drop-ktp", "#file-ktp");
    wireDrop("#drop-selfie", "#file-selfie");

    $("#btn-verifikasi").addEventListener("click", function () {
      var u = EKPR.user();
      if (!u) return;
      if (!$("#file-ktp").files.length || !$("#file-selfie").files.length) {
        var btn = $("#btn-verifikasi");
        btn.textContent = "Pilih foto e-KTP dan selfie dulu";
        setTimeout(function () { btn.textContent = "Kirim untuk verifikasi"; }, 2500);
        return;
      }
      notify("Verifikasi identitas dikirim", "Admin sedang memeriksa foto e-KTP dan selfie-mu.");
      location.hash = "#/beranda";
      /* Demo: disetujui otomatis */
      setTimeout(function () {
        u.verified = true;
        EKPR.save();
        notify("Identitas terverifikasi", "Akunmu kini berstatus terverifikasi e-KTP.");
        if (parseHash().route === "beranda") renderRoute();
      }, 4000);
    });
  }

  /* ================================================================== */
  /* Beranda                                                             */
  /* ================================================================== */

  function renderBadge() {
    var unread = db.notifikasi.filter(function (n) { return !n.dibaca; }).length;
    var badge = $("#bell-badge");
    if (!badge) return;
    badge.textContent = unread;
    badge.hidden = unread === 0;
  }

  function renderHero() {
    var c = db.case;
    var doneCount = c.stageIndex >= c.stages.length ? c.stages.length : c.stageIndex;
    var current = c.stages[Math.min(c.stageIndex, c.stages.length - 1)];
    var segs = c.stages.map(function (s, i) {
      var cls = i < c.stageIndex ? "done" : (i === c.stageIndex && c.stageIndex < c.stages.length ? "now" : "");
      return '<i class="' + cls + '"></i>';
    }).join("");
    var nowline = c.stageIndex >= c.stages.length
      ? '<div class="casenow"><b>Selesai — sertifikat atas namamu</b></div>'
      : '<div class="casenow"><span>Tahap ' + (c.stageIndex + 1) + " dari " + c.stages.length + ' ·</span> <b>' + esc(current.nama) + "</b></div>";
    $("#hero-wrap").innerHTML =
      '<div class="casecard"><div class="casehead">' +
      '<span class="eyebrow">Pengajuan aktif</span>' +
      "<h2>" + esc(c.rumah) + "</h2>" +
      '<span class="ref num">No. ' + esc(c.ref) + "</span></div>" +
      '<div class="casebody">' +
      '<div class="stageseg" role="img" aria-label="Tahap ' + Math.min(c.stageIndex + 1, c.stages.length) + " dari " + c.stages.length + '">' + segs + "</div>" +
      nowline +
      '<span class="casenow"><span>Diperbarui 2 jam lalu oleh notarismu</span></span>' +
      '<a class="caselink" href="#/lacak">Lacak proses <i data-lucide="chevron-right"></i></a>' +
      "</div></div>";
  }

  function renderNewsPreview() {
    var n = db.news[0];
    $("#news-preview").innerHTML = n
      ? '<div class="sheet newscard"><span class="newsicon"><i data-lucide="newspaper"></i></span><span><b>' + esc(n.judul) +
        '</b><p>' + esc(n.ringkas) + '</p><a class="ghostbtn" href="#/berita-detail?id=' + n.id + '">Baca berita<i data-lucide="chevron-right"></i></a></span></div>'
      : '<div class="sheet" style="padding:14px"><p style="margin:0;font-size:13px;color:var(--ink-2)">Belum ada berita.</p></div>';
  }

  RENDER.beranda = function () {
    var u = EKPR.user();
    if (!u) return;
    $("#greet-name").textContent = u.nama;
    var v = $("#greet-verified");
    if (u.verified) {
      v.innerHTML = '<i data-lucide="badge-check"></i>Identitas terverifikasi e-KTP';
      v.style.color = "var(--ok)";
    } else {
      v.innerHTML = '<i data-lucide="info"></i>Belum verifikasi — <a href="#/verifikasi" style="color:inherit;font-weight:700">verifikasi sekarang</a>';
      v.style.color = "var(--gold-deep)";
    }
    renderHero();
    renderNewsPreview();
    renderBadge();
  };

  /* ================================================================== */
  /* Kalkulator + rekomendasi produk                                     */
  /* ================================================================== */

  var calc = { harga: 750000000, dp: 20, tenor: 15, bunga: 8.5 };
  var PNBP = 250000;

  function renderCalc() {
    var pokok = calc.harga * (1 - calc.dp / 100);
    var dp = calc.harga - pokok;
    var angsuran = EKPR.anuitas(pokok, calc.bunga, calc.tenor);
    var bphtb = 0.05 * calc.harga, notaris = 0.01 * calc.harga, provisi = 0.01 * pokok;

    $("#out-angsuran").innerHTML = EKPR.fmtIDR(angsuran) + ' <small>/ bulan</small>';
    $("#out-bphtb").textContent = EKPR.fmtIDR(bphtb);
    $("#out-notaris").textContent = EKPR.fmtIDR(notaris);
    $("#out-provisi").textContent = EKPR.fmtIDR(provisi);
    $("#out-total").textContent = EKPR.fmtIDR(dp + bphtb + notaris + provisi + PNBP);
    $("#out-ratio").innerHTML = 'Agar rasio angsuran tetap aman (±32%), penghasilanmu minimal <b>' +
      EKPR.fmtIDR(angsuran / 0.32) + " / bulan</b>.";
    $("#out-tenor").textContent = calc.tenor + " tahun";

    /* Rekomendasi produk dari data bank (dikelola admin) */
    var rows = [];
    db.banks.forEach(function (b) {
      b.produk.forEach(function (p) {
        rows.push({
          bank: b.nama, nama: p.nama, bunga: p.bunga,
          angs: EKPR.anuitas(pokok, p.bunga, Math.min(calc.tenor, p.tenorMax))
        });
      });
    });
    rows.sort(function (a, b) { return a.angs - b.angs; });
    $("#rekom-body").innerHTML = rows.map(function (r, i) {
      return "<tr><td class=\"bankname\"><span><b>" + esc(r.nama) + "</b>" +
        '<span class="rate">' + esc(r.bank) + (i === 0 ? ' · <span class="stamp stamp-gold" style="font-size:8.5px">Paling ringan</span>' : "") + "</span></span></td>" +
        '<td class="rate num">fix ' + r.bunga.toFixed(2).replace(".", ",") + "%</td>" +
        '<td class="est num">' + EKPR.fmtIDR(r.angs) + "</td></tr>";
    }).join("");
  }

  function bindChipGroup(attr, key, rerender) {
    $$("[data-" + attr + "]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        calc[key] = Number(chip.dataset[attr]);
        $$("[data-" + attr + "]").forEach(function (c) {
          c.setAttribute("aria-pressed", c === chip ? "true" : "false");
        });
        rerender();
      });
    });
  }

  /* ================================================================== */
  /* Kelayakan                                                           */
  /* ================================================================== */

  var kly = { harga: 750000000, dp: 20, tenor: 15 };
  var BUNGA_ASUMSI = 8.5;

  function renderKelayakan() {
    var u = EKPR.user();
    if (u && u.penghasilan && !$("#kly-penghasilan").value) $("#kly-penghasilan").value = u.penghasilan;
    if (u && u.pengeluaran && !$("#kly-pengeluaran").value) $("#kly-pengeluaran").value = u.pengeluaran;
  }

  function bindKelayakan() {
    [["kly-harga", "harga"], ["kly-dp", "dp"], ["kly-tenor", "tenor"]].forEach(function (pair) {
      $$("[data-" + pair[0] + "]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          kly[pair[1]] = Number(chip.dataset[pair[0]]);
          $$("[data-" + pair[0] + "]").forEach(function (c) {
            c.setAttribute("aria-pressed", c === chip ? "true" : "false");
          });
          $("#kly-tenor-out").textContent = kly.tenor + " tahun";
        });
      });
    });

    $("#btn-kly").addEventListener("click", function () {
      var penghasilan = Number($("#kly-penghasilan").value) || 0;
      var pengeluaran = Number($("#kly-pengeluaran").value) || 0;
      if (penghasilan <= 0) {
        $("#kly-result").innerHTML = '<p class="fielderror is-on" role="alert">Isi dulu penghasilan per bulanmu.</p>';
        return;
      }

      var pokok = kly.harga * (1 - kly.dp / 100);
      var angsuran = EKPR.anuitas(pokok, BUNGA_ASUMSI, kly.tenor);
      var rasio = angsuran / penghasilan;
      var sisa = penghasilan - pengeluaran - angsuran;

      var stamp, judul, sub, saran;
      if (rasio <= 0.30) {
        stamp = "stamp-ok"; judul = "Layak"; sub = "Rasio angsuranmu sehat — bank umumnya nyaman dengan profil seperti ini.";
        saran = "Pertahankan posisi ini; kamu masih punya ruang untuk dana darurat.";
      } else if (rasio <= 0.35) {
        stamp = "stamp-gold"; judul = "Perlu DP lebih besar";
        sub = "Rasio angsuran menembus zona 30–35% — masih bisa, tapi tipis.";
        saran = saranDP(penghasilan, angsuran);
      } else {
        stamp = "stamp-bad"; judul = "Belum layak";
        sub = "Rasio angsuran di atas 35% penghasilan — bank besar kemungkinan menolak.";
        saran = saranDP(penghasilan, angsuran) + " Alternatif lain: pilih rumah lebih murah atau tenor lebih panjang.";
      }

      $("#kly-result").innerHTML =
        '<div class="sheet"><div class="verdicthead"><span class="stamp ' + stamp + '">' + judul + "</span>" +
        '<span class="vmain"><b>' + sub + "</b><span>" + esc(saran) + "</span></span></div>" +
        '<div class="ledger" style="padding-top:0">' +
        '<div class="l"><span>Angsuran (bunga ' + String(BUNGA_ASUMSI).replace(".", ",") + "%, " + kly.tenor + " thn)</span><b class=\"num\">" + EKPR.fmtIDR(angsuran) + "</b></div>" +
        '<div class="l"><span>Rasio terhadap penghasilan</span><b class="num">' + (rasio * 100).toFixed(1).replace(".", ",") + "%</b></div>" +
        '<div class="l"><span>Sisa penghasilan setelah angsuran &amp; pengeluaran</span><b class="num" style="color:' + (sisa < 0 ? "var(--bad)" : "inherit") + '">' + EKPR.fmtIDR(sisa) + "</b></div>" +
        "</div></div>";
      icons();
    });
  }

  /* Berapa DP agar angsuran ≈ 32% penghasilan */
  function saranDP(penghasilan, angsuran) {
    var target = 0.32 * penghasilan;
    var i = BUNGA_ASUMSI / 100 / 12, n = kly.tenor * 12;
    var pokokMax = (target * (1 - Math.pow(1 + i, -n))) / i;
    var dpPerlu = (1 - pokokMax / kly.harga) * 100;
    if (dpPerlu <= kly.dp) return "Naikkan sedikit DP untuk ruang aman.";
    if (dpPerlu > 60) return "DP di atas 60% tidak realistis — pertimbangkan rumah lebih murah.";
    return "Naikkan DP ke ±" + Math.ceil(dpPerlu / 5) * 5 + "% agar rasio turun ke sekitar 32%.";
  }

  /* ================================================================== */
  /* Kamus istilah                                                       */
  /* ================================================================== */

  function renderKamus() {
    var q = ($("#kamus-search").value || "").toLowerCase();
    var items = db.kamus.filter(function (t) {
      return !q || t.istilah.toLowerCase().indexOf(q) !== -1 || t.arti.toLowerCase().indexOf(q) !== -1;
    });
    $("#kamus-list").innerHTML = items.length
      ? items.map(function (t) {
          return '<div class="accor"><button type="button" aria-expanded="false"><span>' + esc(t.istilah) +
            '</span><i data-lucide="chevron-down"></i></button><div class="accorbody">' + esc(t.arti) + "</div></div>";
        }).join("")
      : '<p style="font-size:13px;color:var(--ink-2);padding:16px 2px">Istilah "' + esc(q) + '" belum ada. Coba kata lain, mis. "SP3K".</p>';
    icons();
  }

  function bindKamus() {
    $("#kamus-search").addEventListener("input", renderKamus);
    $("#kamus-list").addEventListener("click", function (e) {
      var btn = e.target.closest(".accor > button");
      if (!btn) return;
      var accor = btn.parentElement;
      var open = accor.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ================================================================== */
  /* Berita                                                              */
  /* ================================================================== */

  RENDER.berita = function () {
    $("#berita-list").innerHTML = db.news.length
      ? db.news.map(function (n) {
          return '<a class="newsrow" href="#/berita-detail?id=' + n.id + '"><b>' + esc(n.judul) + "</b>" +
            "<p>" + esc(n.ringkas) + '</p><span class="newsmeta num">' + esc(n.tanggal) + "</span></a>";
        }).join("")
      : '<p style="font-size:13px;color:var(--ink-2);padding:16px 2px">Belum ada berita.</p>';
  };

  RENDER["berita-detail"] = function (params) {
    var n = db.news.find(function (x) { return x.id === params.id; });
    if (!n) { location.hash = "#/berita"; return; }
    $("#artikel").innerHTML =
      '<span class="artikeldate num">' + esc(n.tanggal) + "</span><h2>" + esc(n.judul) + "</h2>" +
      n.isi.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
  };

  /* ================================================================== */
  /* Dokumen                                                             */
  /* ================================================================== */

  var docJenis = "secondary";
  var JENIS_LABEL = { secondary: "KPR Secondary", baru: "KPR Rumah Baru", takeover: "KPR Take-Over" };

  function docCounts(jenis) {
    var list = db.dokumen[jenis];
    var filled = list.filter(function (d) { return d.status !== "belum"; }).length;
    return [filled, list.length];
  }

  function renderDokumen() {
    var list = db.dokumen[docJenis];
    var c = docCounts(docJenis);

    $("#doc-jenis-label").textContent = JENIS_LABEL[docJenis];
    $("#doc-count").textContent = c[0] + " dari " + c[1];
    $("#doc-bar").style.width = Math.round((c[0] / c[1]) * 100) + "%";

    $("#doc-list").innerHTML = list.map(function (d, i) {
      var stamp;
      if (d.status === "lolos") stamp = '<span class="stamp stamp-ok">Lolos</span>';
      else if (d.status === "menunggu") stamp = '<span class="stamp stamp-wait">Menunggu</span>';
      else if (d.status === "ditolak") stamp = '<span class="stamp stamp-bad">Ditolak</span>';
      else stamp = '<span class="stamp" style="color:var(--ink-2)">Belum</span>';

      var note = "";
      if (d.catatan) {
        note = '<p class="docnote' + (d.status === "ditolak" ? " warn" : "") + '">' + esc(d.catatan);
        if (d.status === "ditolak") {
          note += '<br><button type="button" class="retry" data-retry="' + i + '"><i data-lucide="camera"></i>Foto ulang</button>';
        }
        note += "</p>";
      }
      var wrap = note ? "docrow wrap" : "docrow";
      return '<div class="' + wrap + '"><span class="idx">' + ("0" + (i + 1)).slice(-2) + "</span>" +
        '<span class="docmain"><b>' + esc(d.nama) + "</b></span>" + stamp + note + "</div>";
    }).join("");
    icons();
  }

  function bindDokumen() {
    $$("[data-doc]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        docJenis = tab.dataset.doc;
        $$("[data-doc]").forEach(function (t) {
          t.setAttribute("aria-selected", t === tab ? "true" : "false");
        });
        renderDokumen();
      });
    });

    $("#doc-list").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-retry]");
      if (!btn) return;
      var d = db.dokumen[docJenis][Number(btn.dataset.retry)];
      d.status = "menunggu";
      d.catatan = "Dikirim ulang — menunggu pemeriksaan admin (1×24 jam).";
      EKPR.save();
      renderDokumen();
    });

    $("#btn-upload").addEventListener("click", function () { $("#doc-file").click(); });

    $("#doc-file").addEventListener("change", function () {
      var input = this;
      if (!input.files.length) return;
      var file = input.files[0];
      var list = db.dokumen[docJenis];
      var next = list.find(function (d) { return d.status === "belum"; });

      if (!next) {
        var msg = $("#doc-msg");
        msg.textContent = "Semua dokumen untuk " + JENIS_LABEL[docJenis] + " sudah terisi.";
        msg.classList.add("is-on");
        setTimeout(function () { msg.classList.remove("is-on"); }, 3000);
        input.value = "";
        return;
      }

      next.status = "menunggu";
      next.catatan = file.name + " — diunggah " + nowStamp() + ", menunggu pemeriksaan admin.";
      EKPR.save();
      renderDokumen();
      notify("Dokumen diterima admin", next.nama + " sedang diperiksa (demo: hasil keluar beberapa detik).");
      input.value = "";

      var idx = list.indexOf(next);
      var jenis = docJenis;
      setTimeout(function () {
        var d = db.dokumen[jenis][idx];
        d.status = "lolos";
        d.catatan = "Lolos verifikasi admin.";
        EKPR.save();
        notify("Dokumen lolos verifikasi", d.nama + " dinyatakan sah oleh admin.");
        if (parseHash().route === "dokumen") renderDokumen();
      }, 4000);
    });
  }

  /* ================================================================== */
  /* Lacak                                                               */
  /* ================================================================== */

  function renderLacak() {
    var c = db.case;
    var nt = db.notaris.find(function (n) { return n.id === c.notarisId; });
    var doneCount = Math.min(c.stageIndex, c.stages.length);
    $("#lacak-progress").textContent = c.stageIndex >= c.stages.length
      ? "Selesai"
      : doneCount + " dari " + c.stages.length + " selesai";

    var steps = c.stages.map(function (s, i) {
      var state = i < c.stageIndex ? "done" : (i === c.stageIndex && c.stageIndex < c.stages.length ? "now" : "dim");
      var node = state === "done" ? '<span class="node done"><i data-lucide="check"></i></span>'
        : state === "now" ? '<span class="node now"></span>' : '<span class="node"></span>';
      var label = i === c.stageIndex && state === "now"
        ? '<span class="steplabel" style="color:var(--gold-deep)">Tahap ' + ("0" + (i + 1)).slice(-2) + " — berjalan</span>"
        : '<span class="steplabel">Tahap ' + ("0" + (i + 1)).slice(-2) + "</span>";
      var right = state === "now" ? '<span class="stamp stamp-gold">Berjalan</span>'
        : s.tanggal ? '<span class="date num">' + esc(s.tanggal) + "</span>" : "";
      var sub = s.detail && state !== "dim" ? '<p class="stepsub">' + esc(s.detail) + "</p>" : "";
      var card = "";
      if (state === "now") {
        card = '<div class="stepcard">' + esc(nt ? nt.nama : "Notaris") + " mengurus " + esc(s.nama.toLowerCase()) +
          ". <b>Estimasi 5–10 hari kerja.</b> Diperbarui hari ini, " + nowStamp() + " WIB.</div>";
      } else if (state === "done" && s.detail) {
        card = "";
      }
      return '<div class="step ' + (state === "dim" ? "dim" : "") + '">' + node + label +
        '<div class="stephead"><b>' + esc(s.nama) + "</b>" + right + "</div>" + sub + card + "</div>";
    }).join("");

    $("#lacak-body").innerHTML =
      '<div class="casebrief"><b>' + esc(c.rumah) + "</b>" +
      '<span class="num">No. ' + esc(c.ref) + " · dimulai " + esc(c.mulai) + " · notaris: " + esc(nt ? nt.nama : "belum dipilih") + "</span></div>" +
      '<div class="timeline">' + steps + "</div>";

    $("#btn-next-stage").style.display = c.stageIndex < c.stages.length ? "" : "none";
    icons();
  }

  function bindLacak() {
    $("#btn-next-stage").addEventListener("click", function () {
      var c = db.case;
      if (c.stageIndex >= c.stages.length) return;
      var selesai = c.stages[c.stageIndex];
      selesai.tanggal = "Hari ini";
      c.stageIndex += 1;
      EKPR.save();
      if (c.stageIndex >= c.stages.length) {
        notify("Pengajuan selesai", "Balik nama sertifikat selesai. Selamat menempati rumah baru!");
      } else {
        var berikut = c.stages[c.stageIndex];
        notify("Tahap selesai — " + selesai.nama, "Lanjut ke: " + berikut.nama + ".");
      }
      renderLacak();
    });
  }

  /* ================================================================== */
  /* Notaris                                                             */
  /* ================================================================== */

  var notarisState = { q: "", spesialis: "Semua", sort: "km" };

  function notarisList() {
    var q = notarisState.q.toLowerCase();
    return db.notaris.filter(function (n) {
      var matchQ = !q || n.nama.toLowerCase().indexOf(q) !== -1 || n.kota.toLowerCase().indexOf(q) !== -1;
      var matchS = notarisState.spesialis === "Semua" || n.spesialis.indexOf(notarisState.spesialis) !== -1;
      return matchQ && matchS;
    }).sort(function (a, b) {
      if (notarisState.sort === "rating") return b.rating - a.rating;
      return a[notarisState.sort] - b[notarisState.sort];
    });
  }

  function renderNotaris() {
    /* chip spesialisasi */
    var specs = ["Semua"].concat(db.notaris.reduce(function (acc, n) {
      n.spesialis.forEach(function (s) { if (acc.indexOf(s) === -1) acc.push(s); });
      return acc;
    }, []));
    $("#notaris-filters").innerHTML = specs.map(function (s) {
      return '<button type="button" class="chip" data-spec="' + esc(s) + '" aria-pressed="' +
        (notarisState.spesialis === s ? "true" : "false") + '">' + esc(s) + "</button>";
    }).join("");

    var featured = db.notaris.find(function (n) { return n.id === db.case.notarisId; });
    var list = notarisList().filter(function (n) { return n.id !== (featured && featured.id); });

    $("#notary-featured").innerHTML = featured ? notarisCardHTML(featured, true) : "";
    $("#notary-list").innerHTML = list.length
      ? list.map(function (n) { return notarisRowHTML(n); }).join("")
      : '<p style="font-size:13px;color:var(--ink-2);padding:16px 2px">Tidak ada notaris yang cocok dengan pencarianmu.</p>';
    icons();
  }

  function notarisCardHTML(n, isMine) {
    return '<div class="notarycard"><div class="nchead">' +
      '<span class="eyebrow" style="color:var(--gold-deep)">' + (isMine ? "Notaris pengajuanmu" : "Cocok untuk pengajuanmu") + "</span>" +
      "<h3>" + esc(n.nama) + "</h3></div><dl>" +
      '<div class="drow"><dt>Lokasi</dt><dd>' + esc(n.kota) + " · <b>" + n.km.toFixed(1).replace(".", ",") + " km</b></dd></div>" +
      '<div class="drow"><dt>Rating</dt><dd><b>' + n.rating.toFixed(1).replace(".", ",") + "</b> · " + n.ulasanCount + " ulasan · membalas " + esc(n.balas) + "</dd></div>" +
      '<div class="drow"><dt>Spesialis</dt><dd><b>' + esc(n.spesialis.join(" · ")) + "</b></dd></div>" +
      '<div class="drow"><dt>Tarif</dt><dd>Konsultasi mulai <b>' + EKPR.fmtIDR(n.tarif) + " / jam</b></dd></div>" +
      '<div class="drow"><dt>Status</dt><dd>Notaris resmi &amp; terverifikasi <i data-lucide="shield-check" style="width:13px;height:13px;color:var(--ok);vertical-align:-2px"></i></dd></div>' +
      '</dl><div class="ncfoot">' +
      '<a class="btn btn-solid" href="#/chat"><i data-lucide="message-circle"></i>Chat</a>' +
      '<a class="btn btn-outline" href="#/notaris-detail?id=' + n.id + '">Lihat profil</a>' +
      "</div></div>";
  }

  function notarisRowHTML(n) {
    return '<div class="notaryrow" data-km="' + n.km + '" data-tarif="' + n.tarif + '" data-rating="' + n.rating + '">' +
      '<span class="nava">' + esc(n.inisial) + "</span>" +
      '<span class="nmain"><b>' + esc(n.nama) + "</b><span>" + esc(n.kota) + " · " + n.km.toFixed(1).replace(".", ",") + " km · " + esc(n.spesialis[0]) + "</span></span>" +
      '<span class="nstat"><b class="num">' + n.rating.toFixed(1).replace(".", ",") + '</b><span class="num">Rp ' + Math.round(n.tarif / 1000) + "rb/jam</span></span>" +
      '<a class="smalbtn" href="#/notaris-detail?id=' + n.id + '" aria-label="Profil ' + esc(n.nama) + '">Profil</a></div>';
  }

  function bindNotaris() {
    $("#notaris-search").addEventListener("input", function () {
      notarisState.q = this.value;
      renderNotaris();
    });
    $("#notaris-filters").addEventListener("click", function (e) {
      var chip = e.target.closest("[data-spec]");
      if (!chip) return;
      notarisState.spesialis = chip.dataset.spec;
      renderNotaris();
    });
    $$("[data-sort]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        notarisState.sort = btn.dataset.sort;
        $$("[data-sort]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        renderNotaris();
      });
    });
  }

  RENDER["notaris-detail"] = function (params) {
    var n = db.notaris.find(function (x) { return x.id === params.id; });
    if (!n) { location.hash = "#/notaris"; return; }
    var isMine = db.case.notarisId === n.id;
    $("#notary-detail").innerHTML = notarisCardHTML(n, isMine) +
      '<div class="sechead"><h2>Ulasan (' + n.ulasan.length + ')</h2></div>' +
      '<div class="sheet" style="padding:2px 15px">' +
      n.ulasan.map(function (r) {
        return '<div class="reviewrow"><div class="rhead"><span class="rname">' + esc(r.nama) + "</span>" +
          '<span class="rstars">' + "★".repeat(r.rating) + "</span>" +
          '<span class="rdate num">' + esc(r.tanggal) + "</span></div>" +
          "<p>" + esc(r.isi) + "</p></div>";
      }).join("") + "</div>" +
      (isMine
        ? '<p class="formnote" style="margin-top:12px">Notaris ini sedang menangani pengajuanmu.</p>'
        : '<div style="height:14px"></div><button type="button" class="btn btn-outline btn-block" id="btn-pilih-notaris"><i data-lucide="check"></i>Jadikan notaris pengajuanmu</button>');
    icons();

    var pilih = $("#btn-pilih-notaris");
    if (pilih) {
      pilih.addEventListener("click", function () {
        db.case.notarisId = n.id;
        EKPR.save();
        notify("Notaris dipilih", n.nama + " kini menangani pengajuan " + db.case.ref + ".");
        renderNotaris();
        location.hash = "#/notaris";
      });
    }
  };

  /* ================================================================== */
  /* Chat                                                                */
  /* ================================================================== */

  var cannedReplies = [
    "Baik, saya catat ya, Pak/Bu.",
    "Terima kasih, berkasnya sudah saya terima. Saya cek dulu.",
    "Siap. Kalau ada perkembangan, saya kabari lewat chat ini.",
    "Untuk itu saya sarankan kita cek dokumen aslinya dulu di kantor."
  ];
  var cannedIdx = 0;

  function chatThread() {
    if (!db.threads[db.case.notarisId]) db.threads[db.case.notarisId] = [];
    return db.threads[db.case.notarisId];
  }

  function renderChat() {
    var n = db.notaris.find(function (x) { return x.id === db.case.notarisId; });
    if (n) {
      $("#chat-ava").textContent = n.inisial;
      $("#chat-name").textContent = n.nama;
      $("#chat-status").textContent = "Online · membalas " + n.balas;
    }
    var t = chatThread();
    var html = '<div class="daymark">Hari ini</div>';
    t.forEach(function (m, i) {
      var file = m.file
        ? '<span class="filechip"><i data-lucide="file-text"></i><span><b>' + esc(m.file.nama) + "</b> <span>" + esc(m.file.ukuran) + "</span></span></span>"
        : "";
      html += '<div class="msg ' + m.dari + '">' + esc(m.teks) + file + '<span class="mtime num">' + m.jam + "</span></div>";
      if (m.dari === "me" && t[i + 1] && t[i + 1].dari === "them") {
        html += '<div class="readmark">Dibaca</div>';
      }
    });
    $("#chatlog").innerHTML = html;
    icons();
  }

  function bindChat() {
    $("#chatform").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = $("#chat-input");
      var text = input.value.trim();
      if (!text) return;
      chatThread().push({ dari: "me", teks: text, jam: nowStamp() });
      input.value = "";
      renderChat();
      replyLater();
    });

    function openFile() { $("#chat-file").click(); }
    $("#btn-attach").addEventListener("click", openFile);
    $("#btn-snap").addEventListener("click", openFile);

    $("#chat-file").addEventListener("change", function () {
      if (!this.files.length) return;
      var f = this.files[0];
      chatThread().push({
        dari: "me", teks: "Ini berkasnya, Pak:",
        file: { nama: f.name, ukuran: (f.size / 1048576).toFixed(1).replace(".", ",") + " MB" },
        jam: nowStamp()
      });
      this.value = "";
      renderChat();
      replyLater();
    });

    function replyLater() {
      EKPR.save();
      setTimeout(function () {
        chatThread().push({ dari: "them", teks: cannedReplies[cannedIdx % cannedReplies.length], jam: nowStamp() });
        cannedIdx += 1;
        EKPR.save();
        if (parseHash().route === "chat") renderChat();
      }, 1500);
    }
  }

  /* ================================================================== */
  /* Notifikasi                                                          */
  /* ================================================================== */

  RENDER.notifikasi = function () {
    $("#notif-list").innerHTML = db.notifikasi.length
      ? db.notifikasi.map(function (n) {
          return '<div class="notifrow' + (n.dibaca ? " dibaca" : "") + '" data-notif="' + n.id + '" role="button" tabindex="0">' +
            '<span class="ndot"></span><span class="nmain"><b>' + esc(n.judul) + "</b><span>" + esc(n.isi) +
            '</span><span class="ntime num">' + esc(n.waktu) + "</span></span></div>";
        }).join("")
      : '<p style="font-size:13px;color:var(--ink-2);padding:16px 2px">Belum ada notifikasi. Semua perkembangan pengajuanmu muncul di sini.</p>';
    renderBadge();
    icons();
  };

  function bindNotifikasi() {
    $("#notif-list").addEventListener("click", function (e) {
      var row = e.target.closest("[data-notif]");
      if (!row) return;
      var n = db.notifikasi.find(function (x) { return x.id === row.dataset.notif; });
      if (n && !n.dibaca) {
        n.dibaca = true;
        EKPR.save();
        RENDER.notifikasi();
        icons();
      }
    });
    $("#notif-readall").addEventListener("click", function () {
      db.notifikasi.forEach(function (n) { n.dibaca = true; });
      EKPR.save();
      RENDER.notifikasi();
      icons();
    });
  }

  /* ================================================================== */
  /* Profil                                                              */
  /* ================================================================== */

  function jtPendek(n) {
    n = Math.round(n / 100000) / 10;
    return "Rp " + n.toFixed(1).replace(".", ",") + " jt";
  }

  RENDER.profil = function () {
    var u = EKPR.user();
    if (!u) return;
    var inisial = u.nama.split(" ").map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase();
    $("#profil-block").innerHTML =
      '<span class="pava">' + esc(inisial) + "</span><span><h2>" + esc(u.nama) + "</h2>" +
      '<span class="pline num">' + esc(u.hp) + " · " + esc(u.email) + "</span>" +
      (u.verified
        ? '<span class="stamp stamp-ok">Terverifikasi e-KTP</span>'
        : '<a href="#/verifikasi" class="stamp stamp-gold" style="text-decoration:none">Verifikasi sekarang</a>') +
      "</span>";
    $("#profil-kerja-line").textContent = (u.pekerjaan || "Pekerjaan belum diisi") + " · " +
      (u.penghasilan ? jtPendek(u.penghasilan) + "/bln" : "penghasilan belum diisi") +
      " — dipakai untuk cek kelayakan";
    icons();
  };

  RENDER["profil-edit"] = function () {
    var u = EKPR.user();
    if (!u) return;
    $("#pe-nama").value = u.nama;
    $("#pe-email").value = u.email;
    $("#pe-hp").value = u.hp;
    $("#pe-alamat").value = u.alamat || "";
  };

  RENDER["profil-kerja"] = function () {
    var u = EKPR.user();
    if (!u) return;
    $("#pk-pekerjaan").value = u.pekerjaan || "";
    $("#pk-penghasilan").value = u.penghasilan || "";
    $("#pk-pengeluaran").value = u.pengeluaran || "";
  };

  function bindProfilForms() {
    $("#btn-pe-simpan").addEventListener("click", function () {
      var u = EKPR.user();
      var nama = $("#pe-nama").value.trim();
      if (nama.length < 3) {
        var m = $("#pe-msg");
        m.textContent = "Nama minimal 3 karakter.";
        m.classList.add("is-on");
        return;
      }
      u.nama = nama;
      u.email = $("#pe-email").value.trim() || u.email;
      u.hp = $("#pe-hp").value.trim() || u.hp;
      u.alamat = $("#pe-alamat").value.trim();
      EKPR.save();
      location.hash = "#/profil";
    });

    $("#btn-pk-simpan").addEventListener("click", function () {
      var u = EKPR.user();
      u.pekerjaan = $("#pk-pekerjaan").value.trim();
      u.penghasilan = Number($("#pk-penghasilan").value) || 0;
      u.pengeluaran = Number($("#pk-pengeluaran").value) || 0;
      EKPR.save();
      location.hash = "#/profil";
    });
  }

  /* ================================================================== */
  /* Admin                                                               */
  /* ================================================================== */

  RENDER.admin = function () {
    var nasabah = db.users.filter(function (u) { return u.role === "user"; });
    var verif = nasabah.filter(function (u) { return !u.verified; });
    var produkCount = db.banks.reduce(function (a, b) { return a + b.produk.length; }, 0);

    $("#admin-stats").innerHTML =
      '<div class="stattile"><div class="sval num">' + nasabah.length + '</div><div class="slabel">Nasabah terdaftar</div></div>' +
      '<div class="stattile"><div class="sval num">1</div><div class="slabel">Pengajuan aktif</div></div>' +
      '<div class="stattile"><div class="sval num">' + produkCount + '</div><div class="slabel">Produk bank</div></div>' +
      '<div class="stattile"><div class="sval num">' + db.news.length + '</div><div class="slabel">Berita terbit</div></div>';

    $("#admin-verif").innerHTML = verif.length
      ? verif.map(function (u) {
          return '<div class="rowitem"><span class="rowicon"><i data-lucide="user"></i></span>' +
            '<span class="rowmain"><b>' + esc(u.nama) + '</b><span>' + esc(u.hp) + " · menunggu persetujuan e-KTP</span></span>" +
            '<button type="button" class="smalbtn solid" data-verif="' + u.id + '">Verifikasi</button></div>';
        }).join("")
      : '<p style="margin:0;padding:14px 2px;font-size:13px;color:var(--ink-2)">Tidak ada antrean. Semua identitas sudah diverifikasi.</p>';
    icons();
  };

  function bindAdminCommon() {
    $("#admin-verif").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-verif]");
      if (!btn) return;
      var u = db.users.find(function (x) { return x.id === btn.dataset.verif; });
      if (u) { u.verified = true; EKPR.save(); RENDER.admin(); }
    });
  }

  /* Admin: user */

  var editUserId = null;

  RENDER["admin-users"] = function () {
    $("#admin-users-body").innerHTML = db.users.map(function (u) {
      var status = u.role === "admin"
        ? '<span class="stamp" style="color:var(--navy)">Admin</span>'
        : u.verified ? '<span class="stamp stamp-ok">Terverifikasi</span>' : '<span class="stamp stamp-wait">Menunggu</span>';
      var aksi = u.role === "admin"
        ? '<span class="rate">—</span>'
        : '<span style="display:flex;gap:6px;justify-content:flex-end">' +
          '<button type="button" class="smalbtn" data-uedit="' + u.id + '"><i data-lucide="pencil"></i>Ubah</button>' +
          '<button type="button" class="smalbtn danger" data-udel="' + u.id + '"><i data-lucide="trash-2"></i>Hapus</button></span>';
      return "<tr><td class=\"bankname\">" + esc(u.nama) + '<span class="rate">' + esc(u.email) + "</span></td>" +
        '<td class="rate num">' + esc(u.hp) + "</td><td>" + status + '</td><td style="text-align:right">' + aksi + "</td></tr>";
    }).join("");
    icons();
  };

  function bindAdminUsers() {
    function openForm(u) {
      editUserId = u ? u.id : null;
      $("#au-nama").value = u ? u.nama : "";
      $("#au-email").value = u ? u.email : "";
      $("#au-hp").value = u ? u.hp : "";
      $("#user-form").hidden = false;
    }

    $("#admin-users-body").addEventListener("click", function (e) {
      var edit = e.target.closest("[data-uedit]");
      var del = e.target.closest("[data-udel]");
      var confirmBtn = e.target.closest("[data-udel-yes]");
      var cancelBtn = e.target.closest("[data-udel-no]");

      if (edit) {
        openForm(db.users.find(function (u) { return u.id === edit.dataset.uedit; }));
      } else if (del) {
        var cell = del.parentElement;
        cell.innerHTML = '<span class="confirmrow">Yakin hapus?' +
          '<button type="button" class="smalbtn danger" data-udel-yes="' + del.dataset.udel + '">Hapus</button>' +
          '<button type="button" class="smalbtn" data-udel-no>Batal</button></span>';
      } else if (confirmBtn) {
        db.users = db.users.filter(function (u) { return u.id !== confirmBtn.dataset.udelYes; });
        EKPR.save();
        RENDER["admin-users"]();
        icons();
      } else if (cancelBtn) {
        RENDER["admin-users"]();
        icons();
      }
    });

    $("#btn-au-simpan").addEventListener("click", function () {
      var u = db.users.find(function (x) { return x.id === editUserId; });
      if (!u) return;
      u.nama = $("#au-nama").value.trim() || u.nama;
      u.email = $("#au-email").value.trim() || u.email;
      u.hp = $("#au-hp").value.trim() || u.hp;
      EKPR.save();
      $("#user-form").hidden = true;
      RENDER["admin-users"]();
      icons();
    });
    $("#btn-au-batal").addEventListener("click", function () { $("#user-form").hidden = true; });
  }

  /* Admin: bank + produk */

  var editBankId = null;
  var editProdukId = null;

  RENDER["admin-banks"] = function () {
    $("#admin-banks-list").innerHTML = db.banks.map(function (b) {
      var prods = b.produk.map(function (p) {
        return '<div class="prodrow"><span class="pmain"><b>' + esc(p.nama) + "</b>" +
          '<span class="num">fix ' + p.bunga.toFixed(2).replace(".", ",") + "% · maks " + p.tenorMax + " thn</span></span>" +
          '<button type="button" class="smalbtn" data-pedit="' + b.id + ":" + p.id + '"><i data-lucide="pencil"></i></button>' +
          '<button type="button" class="smalbtn danger" data-pdel="' + b.id + ":" + p.id + '"><i data-lucide="trash-2"></i></button></div>';
      }).join("");

      var prodForm = editBankId === b.id + ":form"
        ? '<div class="formstack" style="margin-top:10px">' +
          '<div class="field"><label for="ap-nama">Nama produk</label><input id="ap-nama" type="text" placeholder="contoh: KPR Fix 3 Tahun"></div>' +
          '<div class="field"><label for="ap-bunga">Bunga fixed (% / tahun)</label><input id="ap-bunga" type="number" step="0.01" min="1" placeholder="8,50"></div>' +
          '<div class="field"><label for="ap-tenor">Tenor maksimal (tahun)</label><input id="ap-tenor" type="number" min="1" max="30" placeholder="20"></div>' +
          '<div style="display:flex;gap:8px"><button type="button" class="smalbtn solid" data-psave="' + b.id + '">Simpan produk</button>' +
          '<button type="button" class="smalbtn" data-pcancel>Batal</button></div></div>'
        : "";

      return '<div class="admincard"><div class="achead"><b>' + esc(b.nama) + "</b>" +
        '<button type="button" class="smalbtn" data-baddp="' + b.id + '"><i data-lucide="plus"></i>Produk</button>' +
        '<button type="button" class="smalbtn" data-bedit="' + b.id + '"><i data-lucide="pencil"></i></button>' +
        '<button type="button" class="smalbtn danger" data-bdel="' + b.id + '"><i data-lucide="trash-2"></i></button></div>' +
        '<div class="acbody"><span class="rate num" style="font-size:11.5px;color:var(--ink-2)">' + esc(b.alamat) + "</span>" +
        '<div style="margin-top:6px">' + (prods || '<p style="margin:6px 0;font-size:12.5px;color:var(--ink-2)">Belum ada produk.</p>') + "</div>" +
        prodForm + "</div></div>";
    }).join("");
    icons();
  };

  function bindAdminBanks() {
    $("#admin-banks-list").addEventListener("click", function (e) {
      var t = e.target;

      var bedit = t.closest("[data-bedit]");
      var bdel = t.closest("[data-bdel]");
      var bdelYes = t.closest("[data-bdel-yes]");
      var bdelNo = t.closest("[data-bdel-no]");
      var baddp = t.closest("[data-baddp]");
      var pedit = t.closest("[data-pedit]");
      var pdel = t.closest("[data-pdel]");
      var psave = t.closest("[data-psave]");
      var pcancel = t.closest("[data-pcancel]");

      if (baddp) {
        editBankId = baddp.dataset.baddp + ":form";
        editProdukId = null;
        RENDER["admin-banks"]();
        icons();
      } else if (pedit) {
        var parts = pedit.dataset.pedit.split(":");
        editBankId = parts[0] + ":form";
        editProdukId = parts[1];
        RENDER["admin-banks"]();
        icons();
        setTimeout(function () {
          var b = db.banks.find(function (x) { return x.id === parts[0]; });
          var p = b.produk.find(function (x) { return x.id === parts[1]; });
          if (p && $("#ap-nama")) {
            $("#ap-nama").value = p.nama;
            $("#ap-bunga").value = p.bunga;
            $("#ap-tenor").value = p.tenorMax;
          }
        }, 0);
      } else if (psave) {
        var bank = db.banks.find(function (x) { return x.id === psave.dataset.psave; });
        var nama = $("#ap-nama").value.trim();
        var bunga = Number($("#ap-bunga").value);
        var tenor = Number($("#ap-tenor").value);
        if (!nama || !(bunga > 0) || !(tenor > 0)) return;
        if (editProdukId) {
          var prod = bank.produk.find(function (x) { return x.id === editProdukId; });
          if (prod) { prod.nama = nama; prod.bunga = bunga; prod.tenorMax = tenor; }
        } else {
          bank.produk.push({ id: EKPR.uid("p"), nama: nama, bunga: bunga, tenorMax: tenor });
        }
        editBankId = null; editProdukId = null;
        EKPR.save();
        RENDER["admin-banks"]();
        icons();
      } else if (pcancel) {
        editBankId = null; editProdukId = null;
        RENDER["admin-banks"]();
        icons();
      } else if (pdel) {
        var pk = pdel.dataset.pdel.split(":");
        var bk = db.banks.find(function (x) { return x.id === pk[0]; });
        bk.produk = bk.produk.filter(function (x) { return x.id !== pk[1]; });
        EKPR.save();
        RENDER["admin-banks"]();
        icons();
      } else if (bedit) {
        editBankId = bedit.dataset.bedit;
        var eb = db.banks.find(function (x) { return x.id === editBankId; });
        $("#bank-form").hidden = false;
        $("#ab-nama").value = eb.nama;
        $("#ab-alamat").value = eb.alamat;
      } else if (bdel) {
        var head = bdel.parentElement;
        head.innerHTML = '<span class="confirmrow">Yakin?' +
          '<button type="button" class="smalbtn danger" data-bdel-yes="' + bdel.dataset.bdel + '">Hapus</button>' +
          '<button type="button" class="smalbtn" data-bdel-no>Batal</button></span>';
      } else if (bdelYes) {
        db.banks = db.banks.filter(function (x) { return x.id !== bdelYes.dataset.bdelYes; });
        EKPR.save();
        RENDER["admin-banks"]();
        icons();
      } else if (bdelNo) {
        RENDER["admin-banks"]();
        icons();
      }
    });

    $("#btn-add-bank").addEventListener("click", function () {
      editBankId = "new";
      $("#bank-form").hidden = false;
      $("#ab-nama").value = "";
      $("#ab-alamat").value = "";
    });

    $("#btn-ab-simpan").addEventListener("click", function () {
      var nama = $("#ab-nama").value.trim();
      if (!nama) return;
      if (editBankId === "new") {
        db.banks.push({ id: EKPR.uid("b"), nama: nama, alamat: $("#ab-alamat").value.trim(), produk: [] });
      } else {
        var b = db.banks.find(function (x) { return x.id === editBankId; });
        if (b) { b.nama = nama; b.alamat = $("#ab-alamat").value.trim(); }
      }
      editBankId = null;
      EKPR.save();
      $("#bank-form").hidden = true;
      RENDER["admin-banks"]();
      icons();
    });
    $("#btn-ab-batal").addEventListener("click", function () { editBankId = null; $("#bank-form").hidden = true; });
  }

  /* Admin: berita */

  var editNewsId = null;

  RENDER["admin-news"] = function () {
    $("#admin-news-list").innerHTML = db.news.length
      ? db.news.map(function (n) {
          return '<div class="newsrow" style="cursor:default"><b>' + esc(n.judul) + "</b>" +
            '<p>' + esc(n.ringkas) + '</p><span class="newsmeta num">' + esc(n.tanggal) + "</span>" +
            '<div style="display:flex;gap:8px;margin-top:10px">' +
            '<button type="button" class="smalbtn" data-nedit="' + n.id + '"><i data-lucide="pencil"></i>Ubah</button>' +
            '<button type="button" class="smalbtn danger" data-ndel="' + n.id + '"><i data-lucide="trash-2"></i>Hapus</button>' +
            "</div></div>";
        }).join("")
      : '<p style="margin:0;padding:14px 2px;font-size:13px;color:var(--ink-2)">Belum ada berita.</p>';
    icons();
  };

  function bindAdminNews() {
    $("#admin-news-list").addEventListener("click", function (e) {
      var nedit = e.target.closest("[data-nedit]");
      var ndel = e.target.closest("[data-ndel]");
      var ndelYes = e.target.closest("[data-ndel-yes]");
      var ndelNo = e.target.closest("[data-ndel-no]");

      if (nedit) {
        editNewsId = nedit.dataset.nedit;
        var n = db.news.find(function (x) { return x.id === editNewsId; });
        $("#an-judul").value = n.judul;
        $("#an-ringkas").value = n.ringkas;
        $("#an-isi").value = n.isi.join("\n\n");
        $("#news-form").hidden = false;
      } else if (ndel) {
        var box = ndel.parentElement;
        box.innerHTML = '<span class="confirmrow">Yakin hapus berita ini?' +
          '<button type="button" class="smalbtn danger" data-ndel-yes="' + ndel.dataset.ndel + '">Hapus</button>' +
          '<button type="button" class="smalbtn" data-ndel-no>Batal</button></span>';
      } else if (ndelYes) {
        db.news = db.news.filter(function (x) { return x.id !== ndelYes.dataset.ndelYes; });
        EKPR.save();
        RENDER["admin-news"]();
        icons();
      } else if (ndelNo) {
        RENDER["admin-news"]();
        icons();
      }
    });

    $("#btn-add-news").addEventListener("click", function () {
      editNewsId = null;
      $("#an-judul").value = "";
      $("#an-ringkas").value = "";
      $("#an-isi").value = "";
      $("#news-form").hidden = false;
    });

    $("#btn-an-simpan").addEventListener("click", function () {
      var judul = $("#an-judul").value.trim();
      var ringkas = $("#an-ringkas").value.trim();
      var isi = $("#an-isi").value.split(/\n{2,}/).map(function (p) { return p.trim(); }).filter(Boolean);
      if (!judul || !isi.length) return;
      if (editNewsId) {
        var n = db.news.find(function (x) { return x.id === editNewsId; });
        if (n) { n.judul = judul; n.ringkas = ringkas; n.isi = isi; }
      } else {
        db.news.unshift({
          id: EKPR.uid("n"),
          tanggal: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
          judul: judul, ringkas: ringkas, isi: isi
        });
      }
      editNewsId = null;
      EKPR.save();
      $("#news-form").hidden = true;
      RENDER["admin-news"]();
      icons();
    });
    $("#btn-an-batal").addEventListener("click", function () { editNewsId = null; $("#news-form").hidden = true; });
  }

  /* ================================================================== */

  RENDER.dokumen = renderDokumen;
  RENDER.lacak = renderLacak;
  RENDER.notaris = renderNotaris;
  RENDER.chat = renderChat;
  RENDER.kalkulator = renderCalc;
  RENDER.kelayakan = renderKelayakan;
  RENDER.kamus = renderKamus;

  document.addEventListener("DOMContentLoaded", function () {
    bindAuth();
    bindVerifikasi();
    bindChipGroup("harga", "harga", renderCalc);
    bindChipGroup("dp", "dp", renderCalc);
    bindChipGroup("tenor", "tenor", renderCalc);
    bindChipGroup("bunga", "bunga", renderCalc);
    bindKelayakan();
    bindKamus();
    bindDokumen();
    bindLacak();
    bindNotaris();
    bindChat();
    bindNotifikasi();
    bindProfilForms();
    bindAdminCommon();
    bindAdminUsers();
    bindAdminBanks();
    bindAdminNews();
    renderRoute();
    renderCalc();
    renderBadge();
  });
})();
