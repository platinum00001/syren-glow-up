// Upload & Glow: 100% client-side. The photo is read with an object URL, drawn to a canvas,
// and never uploaded, stored or sent anywhere. Mapping rules (edit here, DRAFT):
//  - contrast  -> agency     (crisper, high-contrast images read as more decisive)
//  - warmth + brightness -> communion (warm, light images read as more open)
//  - saturation -> expression (vivid color reads as more outward)
//  - aspect ratio: portrait nudges communion, landscape nudges agency
//  - dominant colors are compared with each archetype's look.palette swatches
//  - 'My vibe today' chips add data.vibes.bonus to their categories
(() => {
  const $ = id => document.getElementById(id);
  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  let data, features = null, url = null, chosen = null;
  const vibes = new Set();

  function analyze(img) {
    const max = 160, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * s)), h = Math.max(1, Math.round(img.naturalHeight * s));
    const cv = $('cv'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', {willReadFrequently: true});
    ctx.drawImage(img, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data;
    let n = 0, R = 0, G = 0, B = 0, L = 0, L2 = 0, S = 0, warm = 0;
    const buckets = new Map();
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 128) continue;
      const r = px[i], g = px[i + 1], b = px[i + 2];
      const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      n++; R += r; G += g; B += b; L += l; L2 += l * l; S += mx ? (mx - mn) / mx : 0; warm += (r - b) / 255;
      const k = (r >> 5) << 6 | (g >> 5) << 3 | (b >> 5);
      const e = buckets.get(k) || [0, 0, 0, 0]; e[0]++; e[1] += r; e[2] += g; e[3] += b; buckets.set(k, e);
    }
    n = n || 1;
    const bright = L / n, contrast = Math.sqrt(Math.max(0, L2 / n - bright * bright));
    const palette = [];
    [...buckets.values()].sort((a, b) => b[0] - a[0]).forEach(e => {
      const c = [e[1] / e[0], e[2] / e[0], e[3] / e[0]];
      if (palette.length < 5 && palette.every(p => Math.hypot(p.c[0] - c[0], p.c[1] - c[1], p.c[2] - c[2]) > 40)) palette.push({c, share: e[0] / n});
    });
    return {avg: [R / n, G / n, B / n], bright, contrast, sat: S / n, warmth: warm / n, aspect: img.naturalWidth / img.naturalHeight, palette};
  }

  function candidates() {
    const list = [{p: data.universal, c: {id: 'universal', name: 'Universal Adaptive', archetype: data.universal.archetype, color: '#f0d78c'}}];
    data.categories.forEach(c => c.patterns.forEach(p => list.push({p, c})));
    return list;
  }

  function rank(f) {
    const agency = clamp(25 + (f.contrast - 0.08) / 0.22 * 65 + (f.aspect > 1.15 ? 6 : 0));
    const communion = clamp(50 + f.warmth * 160 + (f.bright - 0.5) * 40 + (f.aspect < 0.87 ? 6 : 0));
    const expression = clamp(f.sat * 120 + (f.bright - 0.5) * 20);
    const target = {agency, communion, expression};
    const scored = candidates().map(({p, c}) => {
      const axis = Math.hypot(p.agency - agency, p.communion - communion, p.expression - expression);
      const sw = p.look.palette.map(hex);
      const pd = f.palette.reduce((t, d) => t + d.share * Math.min(...sw.map(s => Math.hypot(s[0] - d.c[0], s[1] - d.c[1], s[2] - d.c[2]))) / 441, 0)
        / (f.palette.reduce((t, d) => t + d.share, 0) || 1);
      let score = 100 - axis * 0.6 + (1 - pd) * 30;
      data.vibes.chips.forEach(v => { if (vibes.has(v.id) && v.categories.includes(c.id)) score += data.vibes.bonus; });
      return {p, c, score};
    }).sort((a, b) => b.score - a.score);
    const hi = scored[0].score, lo = scored[scored.length - 1].score;
    scored.forEach(x => x.pct = Math.round(62 + 35 * (x.score - lo) / ((hi - lo) || 1)));
    return {target, top: scored.slice(0, 3)};
  }

  const esc = s => SGU.esc(s);
  function renderCues(f, t) {
    const tone = f.warmth > 0.04 ? 'Warm' : f.warmth < -0.04 ? 'Cool' : 'Neutral';
    const shape = f.aspect > 1.15 ? 'Landscape' : f.aspect < 0.87 ? 'Portrait' : 'Square-ish';
    $('cues').innerHTML = `
      <div class="swatches" aria-label="Dominant colors in your photo">${f.palette.map(p => `<span class="sw" style="background:${toHex(p.c)}" title="${toHex(p.c)}"></span>`).join('')}<span class="sw avg" style="background:${toHex(f.avg)}" title="Average ${toHex(f.avg)}"></span></div>
      <ul class="cue-list">
        <li><b>Tone</b>${tone}</li><li><b>Brightness</b>${Math.round(f.bright * 100)}%</li>
        <li><b>Contrast</b>${f.contrast > 0.22 ? 'High' : f.contrast > 0.13 ? 'Medium' : 'Soft'}</li>
        <li><b>Color</b>${f.sat > 0.45 ? 'Vivid' : f.sat > 0.22 ? 'Balanced' : 'Muted'}</li><li><b>Shape</b>${shape}</li>
      </ul>
      <p class="tiny">Energy read: agency ${Math.round(t.agency)} · communion ${Math.round(t.communion)} · expression ${Math.round(t.expression)}</p>`;
  }

  function renderMatches() {
    const r = rank(features);
    renderCues(features, r.target);
    $('matches').innerHTML = r.top.map(({p, c, pct}, i) => {
      const name = p.name || p.archetype;
      return `<article class="card match" style="--c:${c.color}">
        <div class="match-head"><div><div class="tag">${esc(c.name)} · ${esc(c.archetype)}</div><h3>${esc(name)}</h3></div>
          <div class="pct" aria-label="${pct} percent vibe match"><b>${pct}%</b><span>vibe match</span></div></div>
        <p>${esc(p.description)}</p>
        <div class="swatches" aria-label="Palette: ${esc(p.look.colors.join(', '))}">${p.look.palette.map(h => `<span class="sw" style="background:${h}" title="${h}"></span>`).join('')}</div>
        <dl><dt>Palette</dt><dd>${esc(p.look.colors.join(', '))}</dd><dt>Silhouettes</dt><dd>${esc(p.look.silhouettes)}</dd>
        <dt>Textures</dt><dd>${esc(p.look.textures)}</dd><dt>Makeup direction</dt><dd>${esc(p.look.makeup)}</dd>
        <dt>Accessories</dt><dd>${esc(p.look.accessories)}</dd></dl>
        <p class="tip"><b>Glow-up tip:</b> ${esc(p.glowTip)}</p>
        <button class="btn ghost pick" type="button" data-i="${i}" aria-pressed="${i === 0}">${i === 0 ? '✓ Chosen for Story Mode' : 'Use for Story Mode'}</button>
      </article>`;
    }).join('');
    chosen = r.top[0];
    $('matches').querySelectorAll('.pick').forEach(b => b.onclick = () => {
      chosen = r.top[+b.dataset.i];
      $('matches').querySelectorAll('.pick').forEach(x => { const on = x === b; x.setAttribute('aria-pressed', on); x.textContent = on ? '✓ Chosen for Story Mode' : 'Use for Story Mode'; });
      renderPrompt();
    });
    renderPrompt();
  }

  function buildPrompt(x) {
    const p = x.p, name = p.name || p.archetype;
    return `Restyle the person in my uploaded photo (an adult, me, with my consent) as "${name}" from the Syren Glow Up ${x.c.name} family (${x.c.archetype}). ` +
      `Keep my face, features, skin tone and body exactly as they are; change only styling. ` +
      `Outfit: ${p.look.silhouettes}, in a palette of ${p.look.colors.join(', ')}. Textures: ${p.look.textures}. ` +
      `Makeup: ${p.look.makeup} Accessories: ${p.look.accessories} ` +
      `Setting: ${p.look.setting}. Tasteful, fully clothed, elegant editorial portrait, soft flattering light, subtle indigo and gold accents.`;
  }
  function renderPrompt() {
    if (!chosen) return;
    $('prompt').value = buildPrompt(chosen);
    $('story-name').textContent = chosen.p.name || chosen.p.archetype;
    $('story').hidden = false;
  }

  function setStatus(t) { $('status').textContent = t; }

  function handle(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { setStatus('That file is not an image. Please choose a JPG, PNG, WebP or HEIC photo.'); return; }
    if (!data) { setStatus('Loading…'); ready.then(() => handle(file)); return; }
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(file);
    const img = $('preview');
    img.onload = () => {
      $('stage').hidden = false; $('results').hidden = true; $('story').hidden = true;
      $('stage').classList.add('scanning');
      const steps = ['Reading light and contrast…', 'Finding your palette…', 'Checking warm vs cool tones…', 'Matching archetypes…'];
      let i = 0; setStatus(steps[0]);
      const t = setInterval(() => { i++; if (i < steps.length) setStatus(steps[i]); }, 450);
      features = analyze(img);
      setTimeout(() => {
        clearInterval(t); $('stage').classList.remove('scanning');
        setStatus('Your preview is ready.');
        $('results').hidden = false; renderMatches();
        $('results').scrollIntoView({behavior: 'smooth', block: 'start'});
      }, 1900);
    };
    img.onerror = () => setStatus('Sorry, this browser could not open that image. Try a JPG or PNG.');
    img.src = url;
  }

  // Drop-zone handlers are attached right away (not after archetypes.json loads) so the
  // keyboard/click/drag works immediately; analysis waits for the data if needed.
  const ready = SGU.load().then(d => { data = d; return d; });
  const dz = $('drop'), input = $('file');
    dz.addEventListener('click', () => input.click());
    dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', () => handle(input.files[0]));
    ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
    dz.addEventListener('drop', e => handle(e.dataTransfer.files[0]));
  ready.then(d => {
    $('clear').onclick = () => {
      if (url) URL.revokeObjectURL(url); url = null; features = null; input.value = '';
      $('preview').removeAttribute('src'); $('stage').hidden = true; $('results').hidden = true; $('story').hidden = true;
      setStatus('Photo removed.'); dz.focus();
    };
    $('vibes').innerHTML = d.vibes.chips.map(v => `<button type="button" class="vibe" aria-pressed="false" data-id="${v.id}">${esc(v.label)}</button>`).join('');
    $('vibes').addEventListener('click', e => {
      const b = e.target.closest('.vibe'); if (!b) return;
      vibes.has(b.dataset.id) ? vibes.delete(b.dataset.id) : vibes.add(b.dataset.id);
      b.setAttribute('aria-pressed', vibes.has(b.dataset.id));
      if (features) { renderMatches(); setStatus('Matches updated for your vibe.'); }
    });
    $('copy').onclick = async () => {
      const ta = $('prompt');
      try { await navigator.clipboard.writeText(ta.value); }
      catch (_) { ta.select(); document.execCommand('copy'); }
      $('copied').textContent = 'Copied! Paste it into Grok Imagine or send it to the Image Studio bot with your photo.';
    };
  });
})();
