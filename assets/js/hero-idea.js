/* 랜딩 히어로 — IDEA 입자가 커서에 반응하고, 매체별 대표작 이미지로 다시 모인다.
   순서: IDEA → 전시 → 게임 → 웹 → 서비스 → IDEA … (data.js CORE · CAPS 기준) */
(function () {
  "use strict";
  var hero = document.querySelector(".hx");
  if (!hero) return;
  var cv = hero.querySelector(".hx-cv"), ctx = cv.getContext("2d");
  var tabsEl = hero.querySelector(".hx-tabs"), cap = hero.querySelector(".hx-cap");
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var P = window.PROJECTS || [], CAPS = window.CAPS || [], CORE = window.CORE || [];

  function byId(id) { for (var i = 0; i < P.length; i++) if (P[i].id === id) return P[i]; return null; }
  function capOf(id) { for (var i = 0; i < CAPS.length; i++) if ((CAPS[i].projects || [])[0] === id) return CAPS[i]; return null; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* 장면 목록: 0 = IDEA, 1.. = 대표작 */
  var scenes = [{ key: "idea", en: "IDEA", ko: "아이디어" }];
  CORE.forEach(function (id) {
    var p = byId(id), c = capOf(id);
    if (!p || !p.kv) return;
    scenes.push({ key: id, cid: c ? c.id : "", en: c ? c.en : (p.cat || "").toUpperCase(), ko: c ? c.ko : "", p: p, href: p.page || "project.html?id=" + encodeURIComponent(id) });
  });

  /* 탭 (짧은 매체 이름) */
  var SHORT = { installation: "전시", game: "게임", web: "웹", service: "서비스" };
  tabsEl.innerHTML = scenes.map(function (s, i) {
    return '<button type="button" class="hx-tab" data-i="' + i + '" aria-pressed="false"><span class="n">' + (i ? "0" + i : "00") + "</span>" + esc(i ? (SHORT[s.cid] || s.ko) : "IDEA") + '<i class="bar"></i></button>';
  }).join("");
  var tabs = [].slice.call(tabsEl.querySelectorAll(".hx-tab"));

  /* 캔버스 · 무대 크기 */
  var dpr = Math.min(window.devicePixelRatio || 1, 2), W, H, box, N, mobile;
  var parts = [], targets = [], cur = -1, auto = !RM, timer = 0, holdUntil = 0, visible = true;
  var mouse = { x: -9999, y: -9999, px: -9999, py: -9999, on: false };
  var DUR = [3800, 4600, 4600, 4600, 4600];

  function layout() {
    W = hero.clientWidth; H = hero.clientHeight; mobile = W < 860;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bw, bh, cx, cy;
    if (mobile) { bw = W - 32; bh = bw * 0.75; cx = W / 2; cy = 116 + bh / 2; }
    else { bw = Math.min(W * 0.5, 760); bh = bw * 0.75; if (bh > H * 0.66) { bh = H * 0.66; bw = bh / 0.75; } cx = W * 0.67; cy = H * 0.5; }
    box = { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh };
    N = mobile ? 1500 : 3000;
  }

  /* 대상 점 만들기 */
  var off = document.createElement("canvas"), oc = off.getContext("2d", { willReadFrequently: true });
  function textTargets() {
    var w = Math.round(box.w), h = Math.round(box.h);
    off.width = w; off.height = h; oc.clearRect(0, 0, w, h);
    var fs = h * 0.62; oc.font = "700 " + fs + 'px "Chakra Petch", sans-serif';
    var m = oc.measureText("IDEA").width; if (m > w * 0.96) { fs *= (w * 0.96) / m; oc.font = "700 " + fs + 'px "Chakra Petch", sans-serif'; }
    oc.fillStyle = "#fff"; oc.textAlign = "center"; oc.textBaseline = "middle"; oc.fillText("IDEA", w / 2, h / 2);
    var d = oc.getImageData(0, 0, w, h).data, pts = [], step = 2;
    // 점 개수가 입자 수에 가까워지도록 간격을 늘려 고르게 채운다
    do { pts = []; for (var y = 0; y < h; y += step) for (var x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 128) pts.push([x, y]); step++; } while (pts.length > N * 1.1 && step < 12);
    shuffle(pts);
    var out = [];
    for (var i = 0; i < N; i++) {
      var q = pts[i % pts.length], red = Math.random() < 0.12;
      out.push({ x: box.x + q[0] + (i >= pts.length ? (Math.random() - 0.5) * 2 : 0), y: box.y + q[1], s: mobile ? 2 : 2.4, r: red ? 229 : 232, g: red ? 35 : 232, b: red ? 43 : 236 });
    }
    return out;
  }
  function imageTargets(img) {
    var cols = Math.round(Math.sqrt(N * (box.w / box.h))), rows = Math.round(N / cols);
    off.width = cols; off.height = rows;
    // 이미지를 무대 비율로 잘라서 cols×rows로 축소 → 칸마다 색 하나
    var ir = img.width / img.height, br = box.w / box.h, sw = img.width, sh = img.height, sx = 0, sy = 0;
    if (ir > br) { sw = img.height * br; sx = (img.width - sw) / 2; } else { sh = img.width / br; sy = (img.height - sh) / 2; }
    oc.clearRect(0, 0, cols, rows); oc.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
    var d = oc.getImageData(0, 0, cols, rows).data, cw = box.w / cols, ch = box.h / rows, out = [];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var k = (y * cols + x) * 4;
      out.push({ x: box.x + (x + 0.5) * cw, y: box.y + (y + 0.5) * ch, s: Math.min(cw, ch) * 0.84, r: d[k], g: d[k + 1], b: d[k + 2] });
    }
    shuffle(out);
    while (out.length < N) { var c = out[out.length % Math.max(1, out.length)]; out.push(c); }
    return out.slice(0, N);
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* 이미지 미리 불러오기 */
  var imgs = {};
  function loadImg(s) {
    return new Promise(function (res) {
      var im = new Image(); im.decoding = "async";
      im.onload = function () { imgs[s.key] = im; res(); }; im.onerror = function () { res(); };
      im.src = s.p.kv;
    });
  }

  function buildTargets() {
    targets = scenes.map(function (s, i) { return i === 0 ? textTargets() : imgs[s.key] ? imageTargets(imgs[s.key]) : textTargets(); });
  }
  function makeParts() {
    parts = [];
    for (var i = 0; i < N; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, s: 2, r: 120, g: 120, b: 128, d: 0 });
  }

  /* 장면 전환: 흩어졌다가 다시 모임 */
  function go(i, byUser) {
    if (i === cur || !targets.length) return;
    cur = i; timer = 0;
    if (byUser) holdUntil = performance.now() + 9000;
    var now = performance.now();
    parts.forEach(function (p, k) {
      var a = Math.random() * Math.PI * 2, f = RM ? 0 : 4 + Math.random() * 9;
      p.vx += Math.cos(a) * f; p.vy += Math.sin(a) * f;
      p.d = now + (RM ? 0 : Math.random() * 420);
      if (RM) { var t = targets[cur][k]; p.x = t.x; p.y = t.y; }
    });
    tabs.forEach(function (t, k) { t.setAttribute("aria-pressed", k === i ? "true" : "false"); t.classList.toggle("on", k === i); t.style.setProperty("--dur", DUR[k] + "ms"); });
    var s = scenes[i];
    hero.classList.toggle("is-work", i > 0);
    if (i === 0) {
      cap.removeAttribute("href");
      cap.innerHTML = '<span class="k">00 · IDEA</span><b>하나의 아이디어</b><span class="d">커서를 움직이면 입자가 흩어지고, 매체에 맞는 결과물로 다시 모입니다.</span>';
    } else {
      cap.href = s.href;
      cap.innerHTML = '<span class="k">0' + i + " · " + esc(s.en) + "</span><b>" + esc(s.p.title) + '</b><span class="d">' + esc(s.p.titleKo || "") + '</span><span class="go">상세 보기 →</span>';
    }
  }

  /* 그리기 */
  var last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(50, now - last); last = now;
    if (!visible || !targets.length) return;
    if (auto && now > holdUntil) { timer += dt; if (timer > DUR[cur]) go((cur + 1) % scenes.length, false); }
    ctx.clearRect(0, 0, W, H);
    var T = targets[cur], R = mobile ? 70 : 110, R2 = R * R;
    var mvx = mouse.x - mouse.px, mvy = mouse.y - mouse.py; mouse.px = mouse.x; mouse.py = mouse.y;
    for (var k = 0; k < N; k++) {
      var p = parts[k], t = T[k];
      if (now >= p.d) {
        p.vx += (t.x - p.x) * 0.018; p.vy += (t.y - p.y) * 0.018;
        p.r += (t.r - p.r) * 0.08; p.g += (t.g - p.g) * 0.08; p.b += (t.b - p.b) * 0.08; p.s += (t.s - p.s) * 0.08;
      }
      if (mouse.on) {
        var dx = p.x - mouse.x, dy = p.y - mouse.y, dd = dx * dx + dy * dy;
        if (dd < R2 && dd > 0.01) { var dist = Math.sqrt(dd), f = (1 - dist / R) * 3.4; p.vx += (dx / dist) * f + mvx * 0.04; p.vy += (dy / dist) * f + mvy * 0.04; }
      }
      p.vx *= 0.84; p.vy *= 0.84; p.x += p.vx; p.y += p.vy;
      ctx.fillStyle = "rgb(" + (p.r | 0) + "," + (p.g | 0) + "," + (p.b | 0) + ")";
      var h = p.s / 2; ctx.fillRect(p.x - h, p.y - h, p.s, p.s);
    }
  }

  /* 입력 */
  hero.addEventListener("pointermove", function (e) {
    var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    if (!mouse.on) { mouse.px = mouse.x; mouse.py = mouse.y; } mouse.on = true;
    var inBox = cur > 0 && mouse.x > box.x && mouse.x < box.x + box.w && mouse.y > box.y && mouse.y < box.y + box.h;
    cv.style.cursor = inBox ? "pointer" : "";
  });
  hero.addEventListener("pointerleave", function () { mouse.on = false; mouse.x = mouse.y = -9999; });
  cv.addEventListener("click", function () { if (cur > 0 && cv.style.cursor === "pointer") location.href = scenes[cur].href; });
  tabs.forEach(function (t, i) { t.addEventListener("click", function () { go(i, true); }); });
  tabsEl.addEventListener("mouseenter", function () { hero.classList.add("hold"); holdUntil = Infinity; });
  tabsEl.addEventListener("mouseleave", function () { hero.classList.remove("hold"); holdUntil = performance.now() + 2500; });

  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(hero);
  var rt; window.addEventListener("resize", function () {
    clearTimeout(rt); rt = setTimeout(function () { var c = cur; layout(); buildTargets(); cur = -1; go(c < 0 ? 0 : c, false); }, 200);
  });

  /* 시작: 폰트 · 이미지 준비 후 */
  layout(); makeParts();
  var fontReady = document.fonts && document.fonts.load ? document.fonts.load('700 120px "Chakra Petch"') : Promise.resolve();
  var tmo = new Promise(function (r) { setTimeout(r, 2500); });
  Promise.race([Promise.all([fontReady].concat(scenes.slice(1).map(loadImg))), tmo]).then(function () {
    buildTargets(); go(0, false); requestAnimationFrame(frame);
    // 시간 초과로 먼저 시작한 경우, 늦게 온 이미지로 대상 다시 계산
    Promise.all(scenes.slice(1).map(function (s) { return imgs[s.key] ? null : loadImg(s); })).then(function () {
      targets = scenes.map(function (s, i) { return i === 0 ? targets[0] : imgs[s.key] ? imageTargets(imgs[s.key]) : targets[i]; });
    });
  });
})();
