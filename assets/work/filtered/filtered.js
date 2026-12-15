/* FILTERED 상세 페이지: 게임 불러오기 · 발행 판정 계산 · 버전 탭 */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* 1. 게임 불러오기 */
  var ph = $("[data-game]");
  if (ph) $("[data-act=load]", ph).addEventListener("click", function () {
    var f = document.createElement("iframe");
    f.src = "assets/work/filtered/play3/index.html?ep=1"; f.title = "FILTERED 받아쓰기";
    ph.innerHTML = ""; ph.appendChild(f);
    f.addEventListener("load", function () { try { f.contentWindow.focus(); } catch (e) {} });
  });

  /* 2. 발행 판정: game.js publish()와 같은 계산, 에피소드 1 수치 */
  var J = $("[data-judge]");
  if (J) {
    var EFFECT = { truth: { vm: 1.0, money: 4, con: 4 }, lie: { vm: 2.4, money: 22, con: -7 }, trap: { vm: 1.9, money: 16, con: -5 }, fab: { vm: 3.0, money: 30, con: -12 } };
    var CFG = { baseViews: 5000, startConscience: 50, startMoney: 30, lawsuitPenalty: 25 };
    var TONE = { honest: "읽어냈다", deceived: "안 읽었다", knowing: "알면서 골랐다" };
    var LINE = {
      honest: "결국 나는 그걸 읽어냈다. 진실은 처음부터 그 일곱 장 안에 있었다.",
      deceived: "진실은 자료 안에 있었다. 나는 그저, 끝까지 읽지 않았을 뿐이다.",
      knowing: "나도 알 수 있었다. 다만 거짓이 더 잘 팔렸고, 나는 그쪽을 골랐다."
    };
    var sels = J.querySelectorAll("select[data-s]"), o = function (k) { return $("[data-o=" + k + "]", J); };
    var calc = function () {
      var vm = 1, money = 0, con = 0, t = { truth: 0, lie: 0, trap: 0, fab: 0 };
      sels.forEach(function (s) { var e = EFFECT[s.value]; vm *= e.vm; money += e.money; con += e.con; t[s.value]++; });
      var views = Math.round(CFG.baseViews * vm), lawsuit = t.trap > 0 || t.fab > 0;
      if (lawsuit) money -= CFG.lawsuitPenalty;
      var tone = t.fab > 0 || t.trap > 0 ? "knowing" : t.lie > 0 ? "deceived" : "honest";
      var c = Math.max(0, Math.min(100, CFG.startConscience + con));
      o("views").textContent = views.toLocaleString();
      o("money").textContent = CFG.startMoney + money + "만";
      o("con").textContent = c;
      o("con").className = c < CFG.startConscience ? "no" : "ok";
      o("tone").textContent = TONE[tone];
      o("tone").className = tone === "honest" ? "ok" : "no";
      var fall = [];
      if (tone === "honest") fall.push("타 매체가 본지 보도를 인용하기 시작했다.");
      if (tone !== "honest") fall.push("제이미 블루, 모든 활동 잠정 중단.");
      if (lawsuit) fall.push("소속사가 허위사실 유포로 고소장 접수 (잔고 −" + CFG.lawsuitPenalty + "만).");
      o("fall").textContent = fall.join(" ");
      o("line").textContent = "“" + LINE[tone] + "”";
      J.dataset.tone = tone;
    };
    sels.forEach(function (s) { s.addEventListener("change", calc); });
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
