"""Generates the 4 HTML pages from one shared layout. Run: python3 build.py
Content (archetypes, quiz questions) lives in archetypes.json, not here."""
URL = "https://platinum00001.github.io/syren-glow-up/"
PAGES = {
 "index.html": ("Syren Glow Up | Feminine Archetypes, Energy & Look Matching",
   "Discover your feminine energy archetype: 16 patterns in 5 categories (Relational, Autonomous, Expressive, Inner Wisdom, Leadership), plus the Universal Adaptive blend, each with its own look.", "Home"),
 "quiz.html": ("Take the Quiz | Syren Glow Up",
   "A 13-question quiz that scores agency, communion and expression plus your style taste, then matches you to one of 16 Syren Glow Up archetype patterns.", "Quiz"),
 "archetypes.html": ("The Archetypes | Syren Glow Up",
   "All 5 categories and 16 feminine archetype patterns with energy keywords and style direction: colors, silhouettes and textures.", "Archetypes"),
 "gallery.html": ("Gallery | Syren Glow Up",
   "The Syren Glow Up look gallery: one mood board per archetype pattern. Coming soon.", "Gallery"),
}
NAV = [("index.html","Home"),("archetypes.html","Archetypes"),("quiz.html","Quiz"),("gallery.html","Gallery")]

BODY = {}
BODY["index.html"] = """
<section class="hero">
  <div class="eyebrow">Energy &middot; Archetype &middot; Look</div>
  <h1>Find your <em>glow</em>.</h1>
  <p class="lede">Syren Glow Up maps feminine energy into 16 patterns across five categories, then matches each one to a look: colors, silhouettes and textures that feel like you.</p>
  <a class="btn" href="quiz.html">Take the quiz</a><a class="btn ghost" href="archetypes.html">Explore archetypes</a>
</section>
<section>
  <h2>The hierarchy</h2>
  <p class="sub">One integrated blend at the top, five categories with a representative archetype each, and sixteen granular patterns underneath.</p>
  <div class="tree" id="tree"><p class="sub">Loading&hellip;</p></div>
</section>
<section>
  <h2>How it works</h2>
  <div class="grid g3">
    <div class="card"><div class="eyebrow">01 &middot; Energy</div><h3>Two core dimensions</h3><p>Every pattern sits somewhere on <b>agency</b> (drive, independence, taking charge) and <b>communion</b> (connection, care, belonging), plus a third dial for <b>expression</b>: how outward her energy shows.</p></div>
    <div class="card"><div class="eyebrow">02 &middot; Archetype</div><h3>Five categories</h3><p>Relational (The Muse), Autonomous (The Wild One), Expressive (The Siren), Inner Wisdom (The Sage) and Leadership (The Queen). Universal Adaptive is fluency across all five.</p></div>
    <div class="card"><div class="eyebrow">03 &middot; Look</div><h3>Style that matches</h3><p>Each pattern carries a style direction, so your energy and your wardrobe tell the same story. The gallery will hold a mood board for each one.</p></div>
  </div>
</section>
<script>
SGU.load().then(d => {
  const u = d.universal;
  const cats = d.categories.map(c => `<div class="card cat" style="--c:${c.color}">
      <div class="arch">${SGU.esc(c.archetype)}</div><h4>${SGU.esc(c.name)}</h4>
      <div class="chips">${c.patterns.map(p => `<a class="chip" style="--c:${c.color}" href="archetypes.html#${p.id}">${SGU.esc(p.name.replace(/^The /,''))}</a>`).join('')}</div></div>`).join('');
  document.getElementById('tree').innerHTML = `
    <div class="card crown"><div class="eyebrow">Top level</div><h3>${SGU.esc(u.name)}</h3><div class="serif" style="font-size:1.15rem">${SGU.esc(u.archetype)}</div><p style="color:var(--muted);margin:.4rem 0 0;font-size:.92rem">${SGU.esc(u.description)}</p></div>
    <div class="stem"></div><div class="rail"></div>
    <div class="cats">${cats}</div>`;
});
</script>
"""
BODY["archetypes.html"] = """
<section style="margin-top:1rem">
  <h2>The archetypes</h2>
  <p class="sub">Five categories, sixteen patterns and the Universal Adaptive blend. Filter by category or search by keyword.</p>
  <div class="filters" id="filters"></div>
  <div class="grid g3" id="list"></div>
</section>
<script>
SGU.load().then(d => {
  const f = document.getElementById('filters'), list = document.getElementById('list');
  let cur = 'all', q = '';
  const btns = [['all','All'], ...d.categories.map(c => [c.id, c.name]), ['universal','Universal Adaptive']];
  f.innerHTML = btns.map(([id,n]) => `<button data-id="${id}" class="${id==='all'?'on':''}">${SGU.esc(n)}</button>`).join('') + '<input id="search" type="search" placeholder="Search keywords&hellip;" aria-label="Search archetypes">';
  const meter = (label, v) => `<div class="meter"><span style="width:84px">${label}</span><i><b style="width:${v}%"></b></i><span>${v}</span></div>`;
  const card = (p, c) => `<article class="card pattern" id="${p.id}" style="--c:${c.color}">
      <div class="tag">${SGU.esc(c.name)} &middot; ${SGU.esc(c.archetype)}</div><h3>${SGU.esc(p.name || p.archetype)}</h3>
      <p>${SGU.esc(p.description)}</p>
      <div class="chips" style="justify-content:flex-start">${p.keywords.map(k => `<span class="chip" style="--c:${c.color}">${SGU.esc(k)}</span>`).join('')}</div>
      <dl><dt>Colors</dt><dd>${SGU.esc(p.look.colors.join(', '))}</dd><dt>Silhouettes</dt><dd>${SGU.esc(p.look.silhouettes)}</dd><dt>Textures</dt><dd>${SGU.esc(p.look.textures)}</dd></dl>
      ${meter('Agency', p.agency)}${meter('Communion', p.communion)}${meter('Expression', p.expression)}
    </article>`;
  function render() {
    const match = p => !q || JSON.stringify(p).toLowerCase().includes(q);
    let h = '';
    if (cur === 'all' || cur === 'universal') {
      const u = d.universal, uc = {name: 'Universal Adaptive', archetype: u.archetype, color: '#f0d78c'};
      if (match(u)) h += `<div class="cat-head" style="--c:#f0d78c"><h2>Universal Adaptive</h2><span>${SGU.esc(u.archetype)} &middot; the integrated blend</span></div>` + card({...u, name: u.archetype}, uc);
    }
    d.categories.forEach(c => {
      if (cur !== 'all' && cur !== c.id) return;
      const ps = c.patterns.filter(match);
      if (!ps.length) return;
      h += `<div class="cat-head" style="--c:${c.color}"><h2>${SGU.esc(c.name)}</h2><span>${SGU.esc(c.archetype)} &middot; ${SGU.esc(c.summary)}</span></div>` + ps.map(p => card(p, c)).join('');
    });
    list.innerHTML = h || '<p class="sub">No matches.</p>';
  }
  f.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cur = b.dataset.id; f.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); render(); });
  document.getElementById('search').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); render(); });
  render();
  if (location.hash) setTimeout(() => document.querySelector(location.hash)?.scrollIntoView(), 50);
});
</script>
"""
BODY["quiz.html"] = """
<section style="margin-top:1rem">
  <h2>The Glow Up quiz</h2>
  <p class="sub">Answer honestly; there are no wrong answers. Your result stays on this device.</p>
  <div id="last" class="sub"></div>
  <form id="quiz" class="card" novalidate><div class="progress"><b id="bar"></b></div><div id="qs"></div>
    <p class="err" id="err"></p><div style="text-align:center"><button class="btn" type="submit">See my archetype</button></div></form>
  <div id="result" class="card"></div>
</section>
<script src="quiz.js"></script>
"""
BODY["gallery.html"] = """
<section style="margin-top:1rem">
  <h2>The gallery</h2>
  <p class="sub">A mood board for every pattern is on the way: outfits, palettes and textures for each archetype.</p>
  <div class="tiles" id="tiles"></div>
</section>
<script>
SGU.load().then(d => {
  document.getElementById('tiles').innerHTML = SGU.allPatterns(d).map(p => `<a class="tile" href="archetypes.html#${p.id}" style="--c:${p.category.color};text-decoration:none">
    <small>${SGU.esc(p.category.name)} &middot; Coming soon</small><h3>${SGU.esc(p.name)}</h3></a>`).join('');
});
</script>
"""

def page(fn):
    title, desc, active = PAGES[fn]
    nav = "".join(f'<a href="{h}" class="{"active" if n==active else ""}">{n}</a>' for h,n in NAV)
    canon = URL + ("" if fn=="index.html" else fn)
    return f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{canon}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Syren Glow Up">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:url" content="{canon}"><meta property="og:image" content="{URL}og-image.png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{URL}og-image.png">
<meta name="theme-color" content="#1b1745">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Jost:wght@300;400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css">
<script src="common.js"></script>
</head><body>
<div class="draft-bar">Draft preview: archetype names and descriptions are a first draft for James to edit.</div>
<header class="site"><a class="brand" href="index.html"><img src="favicon.svg" alt=""><span>Syren <b>Glow Up</b></span></a><nav>{nav}</nav></header>
<main>{BODY[fn]}</main>
<footer>&copy; 2026 Syren Glow Up &middot; A self-discovery and style tool, not a psychological assessment. &middot; <a href="https://platinum00001.github.io/sites-hub/">More sites</a></footer>
</body></html>
"""
for fn in PAGES:
    open(fn, "w").write(page(fn))
print("built", list(PAGES))
