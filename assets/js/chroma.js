/* CHROMA 상세 페이지 전용: 로고 타이밍 재현 · 선택자 범위 비교 · 필터 범위 그림 · 2023→2026 연도 전환 */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── 1. 로고 타이밍 재현 (원본 숫자: 1.0s 표시 · 선 1s / 1.5s · 4.2s 이동 · 글자 0.2s 간격 0.4s) ── */
  var demo = document.querySelector("[data-logo-demo]");
  if (demo) {
    var spans = demo.querySelectorAll(".ld-word span");
    var tEl = demo.querySelector(".ld-t");
    var timers = [];
    var raf = 0;

    var resetLetters = function () {
      spans.forEach(function (s) {
        s.style.transition = "none";
        s.style.transform = "";
        s.style.opacity = "";
      });
    };
    var play = function () {
      timers.forEach(clearTimeout);
      timers = [];
      cancelAnimationFrame(raf);
      demo.classList.remove("run");
      resetLetters();
      void demo.offsetWidth;
      demo.classList.add("run");

      var start = performance.now();
      var end = 4400 + spans.length * 200 + 600;
      var tick = function (now) {
        var t = Math.min(now - start, end);
        tEl.textContent = (t / 1000).toFixed(1) + "s";
        if (t < end) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);

      spans.forEach(function (s, i) {
        timers.push(
          setTimeout(function () {
            s.style.transition = "opacity 0.4s";
            s.style.opacity = "1";
          }, reduce ? 0 : 4400 + (i + 1) * 200)
        );
      });
    };

    demo.querySelector(".ld-play").addEventListener("click", play);
    var io = new IntersectionObserver(
      function (es) {
        if (es[0].isIntersecting) {
          play();
          io.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    io.observe(demo);
  }

  /* ── 2. 선택자 범위 비교 ── */
  var sel = document.querySelector("[data-sel-demo]");
  if (sel) {
    var count = sel.querySelector(".sel-count b");
    sel.querySelectorAll("[data-sel]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-sel");
        sel.setAttribute("data-mode", mode);
        sel.querySelectorAll("[data-sel]").forEach(function (b) {
          b.classList.toggle("on", b === btn);
        });
        count.textContent = sel.querySelectorAll(mode === "all" ? "em.hit-a" : "em.hit-s").length;
      });
    });
  }

  /* ── 3. 브랜드 필터 범위 (카드 0~11 벤자민무어 · 12~26 팬톤 · 27~35 셔윈 윌리엄스) ── */
  var rg = document.querySelector("[data-range-demo]");
  if (rg) {
    var brandOf = function (i) {
      return i < 12 ? "b" : i < 27 ? "p" : "s";
    };
    var fill = function (row, hidden) {
      var box = rg.querySelector('[data-row="' + row + '"] .rg-cells');
      for (var i = 0; i < 36; i++) {
        var c = document.createElement("i");
        var b = brandOf(i);
        c.className = b;
        if (hidden(i)) c.className += b === "p" ? " off" : " x";
        c.title = i + "번 카드";
        box.appendChild(c);
      }
    };
    // 2023: 팬톤 끄기 = for (i = 11; i < 27; i++)
    fill("2023", function (i) {
      return i >= 11 && i < 27;
    });
    // 2026: 브랜드 이름이 PANTONE인 카드만
    fill("2026", function (i) {
      return brandOf(i) === "p";
    });
  }

  /* ── 4. 2023 → 2026 연도 전환 ── */
  var gate = document.querySelector(".yr-gate");
  if (gate) {
    var roll = gate.querySelector(".yr-roll");
    var inner = gate.querySelector(".yr-in");
    var last = -1;
    var mix = function (a, b, t) {
      return "rgb(" + [0, 1, 2].map(function (k) { return Math.round(a[k] + (b[k] - a[k]) * t); }).join(",") + ")";
    };
    var DARK = [6, 6, 7], LIGHT = [243, 242, 238], FG_D = [242, 242, 244], FG_L = [22, 23, 26];
    var onScroll = function () {
      var r = gate.getBoundingClientRect();
      var span = r.height - window.innerHeight;
      var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
      // 0.10 ~ 0.40: 2023 → 2026, 0.55 ~ 0.90: 어두운 면 → 밝은 면
      var step = p < 0.1 ? 0 : p < 0.2 ? 1 : p < 0.3 ? 2 : 3;
      if (step !== last) {
        last = step;
        roll.querySelectorAll("i").forEach(function (i) {
          i.style.setProperty("--yr", step);
        });
      }
      var t = Math.min(1, Math.max(0, (p - 0.55) / 0.35));
      t = t * t * (3 - 2 * t);
      inner.style.setProperty("--yr-bg", mix(DARK, LIGHT, t));
      inner.style.setProperty("--yr-fg", mix(FG_D, FG_L, t));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
  }

  /* ── 5. 원본 녹화 루프: 화면에 보일 때만 재생 ── */
  var loops = document.querySelectorAll("video[data-loop]");
  if (loops.length && "IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting && !reduce) {
          if (v.preload === "none") v.preload = "auto";
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.25 });
    loops.forEach(function (v) { vio.observe(v); });
  }

  /* ── 6. FIX 01 분할 애니메이션(2023 코드): 연도 버튼 클릭 → 같은 class 이름을 가진 푸터까지 바뀜 ── */
  var fa = document.querySelector("[data-fx01]");
  if (fa) {
    var panes = fa.querySelector(".fa-panes");
    var cur = fa.querySelector(".fa-cur");
    var faSel = fa.querySelector(".fa-sel");
    var tag = fa.querySelector(".fa-tag");
    var res = fa.querySelector(".fa-res");
    var yb = fa.querySelectorAll(".fa-years b");
    var leftR = fa.querySelector(".fa-left .fa-right");
    var footR = fa.querySelector(".fa-foot .fa-right");
    var lh = fa.querySelector(".fa-left .fa-h");
    var lp = fa.querySelector(".fa-left .fa-p");
    var fps = fa.querySelectorAll(".fa-foot .fa-p");
    var orig = [];
    fps.forEach(function (p) { orig.push(p.innerHTML); });
    // 문제 상황만 보여 주는 예시라 2023 코드 한 가지만 반복한다
    var CODE = { "23": '$(".right p").text("2023 COLOR TRENDS ...")' };
    var RES = { "23": '선택된 p <b>17개</b>: 팔레트 1 + 푸터 16. 푸터도 class 이름이 <code>right</code>라서 같이 바뀌고 출처 링크가 지워집니다.' };
    var ft = [];
    var running = false;
    var mode = "23";
    var later = function (ms, fn) { ft.push(setTimeout(fn, ms)); };
    var place = function (x, y) { cur.style.left = x + "px"; cur.style.top = y + "px"; };
    var reset = function () {
      yb.forEach(function (b, k) { b.classList.toggle("on", k === 0); });
      lh.textContent = "2024 COLOR TRENDS PALETTE";
      lp.textContent = "2024 COLOR TRENDS PALETTE 2024 COLOR TRENDS ...";
      fps.forEach(function (p, k) { p.innerHTML = orig[k]; p.classList.remove("chg", "hit"); });
      lp.classList.remove("hit"); lh.classList.remove("hit");
      leftR.classList.remove("hit"); footR.classList.remove("hit");
      res.innerHTML = "&nbsp;";
      fa.setAttribute("data-mode", mode);
      tag.textContent = mode === "23" ? "2023" : "2026";
      faSel.innerHTML = CODE[mode];
      place(panes.clientWidth * 0.5, panes.clientHeight * 0.92);
    };
    var cycle = function () {
      ft.forEach(clearTimeout); ft = [];
      reset();
      var b = yb[1];
      later(500, function () {
        place(b.offsetLeft + b.offsetWidth * 0.55 + b.offsetParent.offsetLeft, b.offsetTop + b.offsetHeight * 0.6 + b.offsetParent.offsetTop);
      });
      later(1500, function () {
        var r = document.createElement("span");
        r.className = "fa-rip";
        r.style.left = cur.style.left; r.style.top = cur.style.top;
        panes.appendChild(r);
        setTimeout(function () { r.remove(); }, 600);
        yb.forEach(function (x) { x.classList.toggle("on", x === b); });
      });
      later(1850, function () {
        leftR.classList.add("hit"); lp.classList.add("hit"); lh.classList.add("hit");
        if (mode === "23") {
          footR.classList.add("hit");
          fps.forEach(function (p) { p.classList.add("hit"); });
        }
        res.innerHTML = RES[mode];
      });
      later(2400, function () {
        lh.textContent = "2023 COLOR TRENDS PALETTE";
        lp.textContent = "2023 COLOR TRENDS PALETTE 2023 COLOR TRENDS ...";
        if (mode === "23") fps.forEach(function (p) { p.textContent = "2023 COLOR TRENDS PALETTE 2023 COLOR ..."; p.classList.add("chg"); });
      });
      later(4300, function () {
        lp.classList.remove("hit"); lh.classList.remove("hit"); leftR.classList.remove("hit");
        footR.classList.remove("hit");
        fps.forEach(function (p) { p.classList.remove("hit"); });
      });
      later(5600, function () {
        if (running) cycle();
      });
    };
    if (reduce || !("IntersectionObserver" in window)) {
      mode = "23"; reset();
    } else {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && !running) { running = true; cycle(); }
          else if (!en.isIntersecting && running) { running = false; ft.forEach(clearTimeout); ft = []; }
        });
      }, { threshold: 0.3 }).observe(fa);
      reset();
    }
  }
})();
