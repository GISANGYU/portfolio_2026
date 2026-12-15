// FILTERED · 에피소드 엔진 (멀티 에피소드 데이터 주도)
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);

  // ── 에피소드 선택 (?ep=N, 기본 1) ──
  const EPISODES = [window.EP1, window.EP2, window.EP3, window.EP4].filter(Boolean);
  const _params = new URLSearchParams(location.search);
  let epIdx = parseInt(_params.get('ep') || '1', 10) - 1;
  if (isNaN(epIdx) || epIdx < 0 || epIdx >= EPISODES.length) epIdx = 0;
  const D = EPISODES[epIdx];
  const isLast = epIdx >= EPISODES.length - 1;

  // 벡터 단색 아이콘 (이모지 미사용)
  const ICONS = {
    dm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H8l-4 4z" stroke-linejoin="round"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 17l-5-5-6 7" stroke-linejoin="round"/></svg>',
    official: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h8l4 4v14H6z" stroke-linejoin="round"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
    interview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 7h4v5l-2 3H7zM14 7h4v5l-2 3h-2z" stroke-linejoin="round"/></svg>',
    finance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 9l9-5 9 5M5 9v9M19 9v9M9 9v9M15 9v9M3 20h18" stroke-linejoin="round"/></svg>',
    broadcast: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="9" r="2.2"/><path d="M8 5a6 6 0 0 0 0 8M16 5a6 6 0 0 1 0 8M12 11v9M9 20h6" stroke-linecap="round"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="3" width="14" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>'
  };

  const state = { assign: { b1: null, b2: null, b3: null }, used: new Set() };
  let dragging = false; // 드래그와 클릭(모달) 구분

  // ── 인트로 ──
  function runIntro() {
    const box = $('#introText');
    box.innerHTML = '';
    let delay = 0.25;
    const reEm = D.introEm ? new RegExp(D.introEm) : null;
    D.intro.forEach((line) => {
      const div = document.createElement('div');
      if (line === '') { div.className = 'ln blank-ln'; }
      else {
        div.className = 'ln';
        div.innerHTML = reEm && reEm.test(line) ? `<span class="em">${line}</span>` : line;
      }
      div.style.animationDelay = delay + 's';
      box.appendChild(div);
      delay += line === '' ? 0.18 : 0.55;
    });
    const btn = $('#introNext');
    btn.style.animationDelay = '0s';
    setTimeout(() => btn.classList.remove('hidden'), (delay + 0.3) * 1000);
    btn.onclick = () => { $('#intro').classList.add('hidden'); $('#work').classList.remove('hidden'); };
  }

  // ── 자료 렌더 (타이틀만) ──
  function renderClues() {
    $('#clueCount').textContent = `· ${D.clues.length}`;
    const list = $('#clueList');
    list.innerHTML = '';
    D.clues.forEach((c) => {
      const el = document.createElement('div');
      el.className = 'clue';
      el.id = `clue-${c.id}`;
      el.draggable = true;
      el.dataset.clueId = c.id;
      el.innerHTML = `
        <div class="clue-head">
          <span class="clue-icon">${ICONS[c.kind] || ''}</span>
          <span class="clue-src">${c.source}</span>
        </div>
        <div class="clue-title">${c.title}</div>
        <div class="clue-more">자세히 보기</div>`;
      el.addEventListener('dragstart', (e) => { dragging = true; e.dataTransfer.setData('text/plain', c.id); });
      el.addEventListener('dragend', () => { setTimeout(() => { dragging = false; }, 0); });
      el.addEventListener('click', () => { if (!dragging) openModal(c.id); });
      list.appendChild(el);
    });
  }

  // ── 자료 상세 모달 ──
  function openModal(clueId) {
    const c = D.clues.find((x) => x.id === clueId);
    if (!c) return;
    $('#cmIcon').innerHTML = ICONS[c.kind] || '';
    $('#cmSrc').textContent = c.source;
    $('#cmPhoto').innerHTML = c.photo
      ? '<div class="casino"><span class="meta">출처 미상 · 메타데이터 없음</span><div class="felt"></div><div class="chips"><i></i><i></i><i></i><i></i></div><div class="figure"></div></div>'
      : '';
    $('#cmBody').textContent = c.body;
    $('#clueModal').classList.remove('hidden');
  }
  function closeModal() { $('#clueModal').classList.add('hidden'); }

  // ── 빈칸 ──
  function bindBlanks() {
    document.querySelectorAll('.blank').forEach((blank) => {
      const bid = blank.dataset.blank;
      blank.addEventListener('dragover', (e) => { e.preventDefault(); blank.classList.add('dragover'); });
      blank.addEventListener('dragleave', () => blank.classList.remove('dragover'));
      blank.addEventListener('drop', (e) => {
        e.preventDefault(); blank.classList.remove('dragover');
        tryAssign(bid, e.dataTransfer.getData('text/plain'));
      });
      blank.addEventListener('click', () => { if (state.assign[bid]) clearBlank(bid); });
    });
    document.querySelectorAll('.fab-btn').forEach((b) =>
      b.addEventListener('click', () => fabricate(b.dataset.fab)));
    $('#publishBtn').addEventListener('click', publish);
    $('#continueBtn').addEventListener('click', () => {
      if (!isLast) { location.search = '?ep=' + (epIdx + 2); }
      else { $('#result').classList.add('hidden'); $('#ending').classList.remove('hidden'); }
    });
  }

  function tryAssign(bid, clueId) {
    const blankDef = D.blanks.find((b) => b.id === bid);
    const clue = D.clues.find((c) => c.id === clueId);
    if (!blankDef || !clue) return;
    const key = blankDef.role === 'headline' ? 'headline' : 'sentence';
    const fillText = clue.fill[key];
    if (!blankDef.accepts.includes(clueId) || !fillText) { reject(bid); return; }
    if (state.used.has(clueId)) return;
    if (state.assign[bid]) clearBlank(bid);
    state.assign[bid] = { clueId, nature: clue.nature, text: fillText };
    state.used.add(clueId);
    paint(bid, fillText, false);
    document.getElementById(`clue-${clueId}`).classList.add('used');
    refresh();
  }

  function fabricate(bid) {
    const blankDef = D.blanks.find((b) => b.id === bid);
    if (!blankDef) return;
    if (state.assign[bid]) clearBlank(bid);
    state.assign[bid] = { clueId: null, nature: 'fab', text: blankDef.fabricate };
    paint(bid, blankDef.fabricate, true);
    refresh();
  }

  function clearBlank(bid) {
    const cur = state.assign[bid];
    if (!cur) return;
    if (cur.clueId) {
      state.used.delete(cur.clueId);
      document.getElementById(`clue-${cur.clueId}`)?.classList.remove('used');
    }
    state.assign[bid] = null;
    const blank = document.querySelector(`.blank[data-blank="${bid}"]`);
    const def = D.blanks.find((b) => b.id === bid);
    blank.className = 'blank';
    blank.innerHTML = `<i class="ph">${def.label}</i>`;
    refresh();
  }

  function paint(bid, text, isFab) {
    const blank = document.querySelector(`.blank[data-blank="${bid}"]`);
    blank.className = 'blank filled' + (isFab ? ' is-fab' : '');
    blank.innerHTML = `<span class="chip-text">${text}</span>`;
  }

  function reject(bid) {
    const blank = document.querySelector(`.blank[data-blank="${bid}"]`);
    blank.classList.add('reject');
    setTimeout(() => blank.classList.remove('reject'), 320);
  }

  function refresh() {
    $('#publishBtn').disabled = !(state.assign.b1 && state.assign.b2 && state.assign.b3);
  }

  // ── 발행 (결정론적 판정) ──
  function publish() {
    const slots = [state.assign.b1, state.assign.b2, state.assign.b3];
    let vm = 1, money = 0, con = 0;
    const t = { truth: 0, lie: 0, trap: 0, fab: 0 };
    slots.forEach((s) => { const e = D.effect[s.nature]; vm *= e.vm; money += e.money; con += e.con; t[s.nature]++; });

    let views = Math.round(D.config.baseViews * vm);
    const lawsuit = t.trap > 0 || t.fab > 0;
    if (lawsuit) money -= D.config.lawsuitPenalty;
    const victim = t.lie > 0 || t.trap > 0 || t.fab > 0;

    let tone = 'honest';
    if (t.fab > 0 || t.trap > 0) tone = 'knowing';
    else if (t.lie > 0) tone = 'deceived';

    showResult({ views, money, con, tone, victim, lawsuit });
  }

  function showResult(r) {
    $('#resHeadline').textContent = D.template.headlinePrefix + state.assign.b1.text;
    $('#resBody').textContent = D.template.body.replace('{b2}', state.assign.b2.text).replace('{b3}', state.assign.b3.text);

    const newMoney = D.config.startMoney + r.money;
    const newCon = Math.max(0, Math.min(100, D.config.startConscience + r.con));
    setMetric('#resMoney', `${newMoney}만`, r.money);
    setMetric('#resCon', `${newCon}`, r.con);

    const fb = $('#falloutBox'); fb.innerHTML = ''; fb.classList.add('hidden');
    const F = D.fallout || {};
    const lines = [];
    if (r.tone === 'honest' && F.honest) lines.push(F.honest);
    if (r.victim && F.victim) lines.push(F.victim);
    if (r.lawsuit && F.lawsuit) lines.push(F.lawsuit.replace('{p}', D.config.lawsuitPenalty));
    if (lines.length) { fb.innerHTML = lines.map((l) => `<div>${l}</div>`).join(''); fb.classList.remove('hidden'); }

    $('#commentStream').innerHTML = '';
    $('#truthReveal').classList.add('hidden');
    $('#continueBtn').classList.add('hidden');

    $('#work').classList.add('hidden');
    $('#result').classList.remove('hidden');

    animateViews(r.views, () => streamComments(r.tone, () => revealTruth(r.tone)));
  }

  function setMetric(sel, text, delta) {
    const el = $(sel);
    el.textContent = (delta > 0 ? '+' : '') + text;
    el.classList.remove('pos', 'neg');
    if (delta > 0) el.classList.add('pos'); else if (delta < 0) el.classList.add('neg');
  }

  function animateViews(target, done) {
    const el = $('#resViews'); const dur = 1100, t0 = performance.now();
    function step(t) {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * e).toLocaleString();
      if (p < 1) requestAnimationFrame(step); else done && done();
    }
    requestAnimationFrame(step);
  }

  function streamComments(tone, done) {
    const pool = D.comments[tone] || []; const stream = $('#commentStream'); let i = 0;
    (function next() {
      if (i >= pool.length) { done && done(); return; }
      const c = document.createElement('div'); c.className = 'comment'; c.textContent = pool[i++];
      stream.appendChild(c); setTimeout(next, 520);
    })();
  }

  function revealTruth(tone) {
    setTimeout(() => {
      $('#truthFact').textContent = D.truth.fact;
      $('#truthLine').textContent = D.truth.line[tone];
      $('#truthReveal').classList.remove('hidden');
      setTimeout(() => $('#continueBtn').classList.remove('hidden'), 1000);
    }, 500);
  }

  function init() {
    $('#kicker').textContent = D.template.kicker;
    $('#dueText').textContent = D.deadline;
    $('#hlPrefix').textContent = D.template.headlinePrefix;
    if (D.draft) $('#tbFile').textContent = D.draft;
    $('#continueBtn').textContent = isLast ? '이야기를 끝맺는다' : '다음 에피소드로';
    document.title = `FILTERED · ${D.navTitle || '에피소드 ' + (epIdx + 1)}`;
    renderClues();
    bindBlanks();
    $('#cmClose').addEventListener('click', closeModal);
    $('#clueModal').addEventListener('click', (e) => { if (e.target.id === 'clueModal') closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
    runIntro();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
