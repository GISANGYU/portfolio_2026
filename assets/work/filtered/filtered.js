/* FILTERED 상세 페이지: 게임 불러오기 · 발행 판정 계산 · 버전 탭 */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* 1. 게임 불러오기 */
  var ph = $("[data-game]");
  if (ph) $("[data-act=load]", ph).addEventListener("click", function () {
    var f = document.createElement("iframe");
    f.src = "assets/work/filtered/play2/index.html"; f.title = "FILTERED 기자 시점";
    f.setAttribute("allow", "autoplay");
    ph.innerHTML = ""; ph.appendChild(f);
    f.addEventListener("load", function () { try { f.contentWindow.focus(); } catch (e) {} });
  });

  /* 2. 발행 판정: game.js calculateArticleEffects()와 같은 계산 (content_core.js 수치) */
  var J = $("[data-judge]");
  if (J) {
    var DIAL = {
      headline: [[1, 0, 0, 0], [1.3, -1, 0.02, -1], [1.7, -3, 0.08, -3], [2.5, -8, 0.25, -8]],
      body: [[1, 0, 0, 0], [1.1, 0, 0, 0], [1.4, -2, 0.1, -3], [2, -5, 0.3, -8]],
      photo: [[1, 0, 0, 0], [1.2, -1, 0.05, -2], [1.5, -4, 0.18, -5], [1.8, -6, 0.35, -8]]
    }; /* [조회수 배율, 신뢰도, 발각 확률, 양심] */
    var BASE_PROB = 0.02, DIVISOR = 200, WEEKLY = 700;
    var DELAY = [["다음 주 월요일", 0.3], ["다음 주 화요일", 0.4], ["다음 주 수요일", 0.2], ["그 뒤 어느 날", 0.1]];
    var sels = J.querySelectorAll("select[data-s]"), ev = $("[data-ev]", J), scoop = $("[data-scoop]", J);
    var o = function (k) { return $("[data-o=" + k + "]", J); };
    var won = function (n) { return (n < 0 ? "−₩" : "+₩") + Math.abs(n).toLocaleString(); };
    var sign = function (n) { return n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0"; };
    var last = null, rolls = 0, hits = 0;
    var calc = function () {
      var e = ev.value.split("|"), base = +e[0], heat = +e[1];
      var vm = 1, trust = 0, add = 0, con = 0, fake = 0;
      sels.forEach(function (s) {
        var step = +s.value; if (step < 0) return;
        var d = DIAL[s.dataset.s][step];
        vm *= d[0]; trust += d[1]; add += d[2]; con += d[3];
        if (step >= 2) fake++;
      });
      if (scoop.checked) { vm *= 1.3; trust += 5; add -= 0.05; }
      var views = Math.round(base * vm), earned = Math.round(views / DIVISOR);
      var p = 0;
      if (fake > 0) p = Math.max(0.01, Math.min(0.95, BASE_PROB + add + heat));
      o("views").textContent = views.toLocaleString();
      o("net").textContent = won(earned - WEEKLY);
      o("net").className = earned >= WEEKLY ? "ok" : "no";
      o("trust").textContent = sign(trust); o("trust").className = trust < 0 ? "no" : trust > 0 ? "ok" : "";
      o("con").textContent = sign(con); o("con").className = con < 0 ? "no" : "";
      o("exp").textContent = Math.round(p * 100) + "%"; o("exp").className = p > 0 ? "no" : "ok";
      var note = "수입 ₩" + earned.toLocaleString() + ", 고정비 ₩700. ";
      note += fake === 0 ? "부풀린 칸이 없어 발각을 굴리지 않습니다." : "부풀린 칸 " + fake + "개. 들키면 신뢰도 −" + (10 + fake * 5) + ", 벌금 ₩200, 양심 −10.";
      o("note").textContent = note;
      J.dataset.tone = fake === 0 ? "honest" : "knowing";
      last = { p: p, fake: fake };
    };
    var roll = function () {
      if (!last) return;
      if (last.fake === 0) { o("roll").textContent = "정직한 기사입니다. 굴릴 것이 없습니다."; return; }
      rolls++;
      if (Math.random() < last.p) {
        hits++;
        var r = Math.random(), acc = 0, when = DELAY[DELAY.length - 1][0];
        for (var i = 0; i < DELAY.length; i++) { acc += DELAY[i][1]; if (r < acc) { when = DELAY[i][0]; break; } }
        o("roll").textContent = "발각. " + when + "에 검증 기사가 나옵니다. (" + rolls + "번 중 " + hits + "번)";
        o("roll").className = "no";
      } else {
        o("roll").textContent = "이번에는 들키지 않았습니다. (" + rolls + "번 중 " + hits + "번 발각)";
        o("roll").className = "ok";
      }
    };
    var reset = function () { rolls = 0; hits = 0; o("roll").className = ""; o("roll").textContent = "버튼을 누르면 게임과 같은 방식으로 발각 여부를 굴립니다."; calc(); };
    sels.forEach(function (s) { s.addEventListener("change", reset); });
    ev.addEventListener("change", reset); scoop.addEventListener("change", reset);
    $("[data-roll]", J).addEventListener("click", roll);
    calc();
  }

  /* 3. 버전 탭 */
  var V = $("[data-ver]");
  if (V) {
    var tabs = V.querySelectorAll("[data-v]"), panes = V.querySelectorAll("[data-p]"), max = tabs.length;
    var sel = function (v) {
      tabs.forEach(function (t) { t.setAttribute("aria-selected", t.dataset.v === v ? "true" : "false"); });
      panes.forEach(function (p) { p.hidden = p.dataset.p !== v; });
    };
    tabs.forEach(function (t) { t.addEventListener("click", function () { sel(t.dataset.v); }); });
    V.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var cur = +$("[aria-selected=true]", V).dataset.v, n = Math.min(max, Math.max(1, cur + (e.key === "ArrowRight" ? 1 : -1)));
      sel(String(n)); $("[data-v='" + n + "']", V).focus();
    });
  }
})();
