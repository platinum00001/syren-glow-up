// Shared helpers. All content comes from archetypes.json so it is easy to edit.
const SGU = {
  data: null,
  async load() {
    if (this.data) return this.data;
    const r = await fetch('archetypes.json', {cache: 'no-cache'});
    this.data = await r.json();
    return this.data;
  },
  allPatterns(d) {
    return d.categories.flatMap(c => c.patterns.map(p => ({...p, category: c})));
  },
  esc(s) { return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
};
