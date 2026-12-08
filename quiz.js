// Syren Glow Up quiz. Questions, axes and weights live in archetypes.json -> quiz.
// SCORING (edit here):
//  1. Each Likert answer is 1-5 (reverse items use 6 - value). Each axis score = average mapped to 0-100.
//  2. Distance from the user's (agency, communion, expression) point to every pattern's point.
//  3. Each style pick lowers the distance of patterns in that category by quiz.styleBonus.
//  4. Closest pattern wins. Universal Adaptive wins instead when the three axis scores are
//     within quiz.universalBand of each other AND the two style picks are different categories.
const LAST_KEY = 'syrenGlowUp.lastResult';
const LIKERT = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];

function score(d, answers, styles) {
  const axes = {agency: [], communion: [], expression: []};
  d.quiz.questions.forEach(q => {
    const v = answers[q.id];
    axes[q.axis].push(q.reverse ? 6 - v : v);
  });
  const s = {};
  for (const k in axes) s[k] = Math.round((axes[k].reduce((a, b) => a + b, 0) / axes[k].length - 1) / 4 * 100);
  const ranked = SGU.allPatterns(d).map(p => {
    let dist = Math.hypot(p.agency - s.agency, p.communion - s.communion, p.expression - s.expression);
    styles.forEach(cat => { if (cat === p.category.id) dist -= d.quiz.styleBonus; });
    return {p, dist};
  }).sort((a, b) => a.dist - b.dist);
  const vals = Object.values(s);
  const universal = Math.max(...vals) - Math.min(...vals) <= d.quiz.universalBand && new Set(styles).size > 1;
  return {scores: s, ranked, universal};
}

function render(d, r, saved) {
  const el = document.getElementById('result');
  const top = r.ranked[0].p, c = top.category;
  const head = r.universal
    ? `<div class="eyebrow">Your archetype</div><h2>${SGU.esc(d.universal.name)}</h2><div class="serif" style="font-size:1.4rem">${SGU.esc(d.universal.archetype)}</div><p>${SGU.esc(d.universal.description)}</p><p style="color:var(--muted)">Your strongest pattern is <a href="archetypes.html#${top.id}">${SGU.esc(top.name)}</a> (${SGU.esc(c.name)}).</p>`
    : `<div class="eyebrow">${SGU.esc(c.name)} &middot; ${SGU.esc(c.archetype)}</div><h2>${SGU.esc(top.name)}</h2><p>${SGU.esc(top.description)}</p>
       <p style="color:var(--muted)"><b style="color:var(--gold)">Your look:</b> ${SGU.esc(top.look.colors.join(', '))}. ${SGU.esc(top.look.silhouettes)}. ${SGU.esc(top.look.textures)}.</p>`;
  const bar = (l, v) => `<div class="meter" style="--c:var(--gold)"><span style="width:90px">${l}</span><i><b style="width:${v}%"></b></i><span>${v}</span></div>`;
  el.innerHTML = head + `<div class="bars">${bar('Agency', r.scores.agency)}${bar('Communion', r.scores.communion)}${bar('Expression', r.scores.expression)}</div>
    <p style="color:var(--muted)">Also close: ${r.ranked.slice(1, 3).map(x => `<a href="archetypes.html#${x.p.id}">${SGU.esc(x.p.name)}</a>`).join(' and ')}</p>
    ${saved ? `<p style="font-size:.85rem;color:var(--muted)">Saved on this device ${SGU.esc(saved)}.</p>` : ''}
    <button class="btn ghost" type="button" onclick="location.reload()">Retake</button> <a class="btn" href="archetypes.html">See all archetypes</a>`;
  el.style.display = 'block';
  el.scrollIntoView({behavior: 'smooth'});
}

SGU.load().then(d => {
  const qs = document.getElementById('qs'), form = document.getElementById('quiz'), bar = document.getElementById('bar');
  let n = 0;
  qs.innerHTML = d.quiz.questions.map(q => `<div class="q"><p>${++n}. ${SGU.esc(q.text)}</p><div class="likert">${LIKERT.map((l, i) =>
      `<label><input type="radio" name="${q.id}" value="${i + 1}" required><b>${i + 1}</b>${l}</label>`).join('')}</div></div>`).join('')
    + d.quiz.styleQuestions.map(q => `<div class="q"><p>${++n}. ${SGU.esc(q.text)}</p><div class="opts">${q.options.map(o =>
      `<label><input type="radio" name="${q.id}" value="${o.category}" required>${SGU.esc(o.label)}</label>`).join('')}</div></div>`).join('');
  const total = d.quiz.questions.length + d.quiz.styleQuestions.length;
  form.addEventListener('change', () => { bar.style.width = [...new FormData(form).keys()].length / total * 100 + '%'; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form);
    if ([...fd.keys()].length < total) { document.getElementById('err').textContent = 'Please answer every question.'; return; }
    document.getElementById('err').textContent = '';
    const answers = {}; d.quiz.questions.forEach(q => answers[q.id] = +fd.get(q.id));
    const styles = d.quiz.styleQuestions.map(q => fd.get(q.id));
    const r = score(d, answers, styles);
    const when = new Date().toLocaleString();
    localStorage.setItem(LAST_KEY, JSON.stringify({answers, styles, when}));
    render(d, r, when);
  });
  try {
    const last = JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
    if (last) {
      const r = score(d, last.answers, last.styles);
      const name = r.universal ? d.universal.name : r.ranked[0].p.name;
      document.getElementById('last').innerHTML = `Your last result: <b style="color:var(--gold-2)">${SGU.esc(name)}</b> (${SGU.esc(last.when)}). <a href="#" id="showlast">Show it</a>`;
      document.getElementById('showlast').onclick = ev => { ev.preventDefault(); render(d, r, last.when); };
    }
  } catch (_) {}
});
