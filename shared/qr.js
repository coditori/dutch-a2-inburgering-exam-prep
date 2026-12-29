// Een QR-code als plaatje (svg), zonder hulp van buiten: de code om in te loggen gaat zo naar geen enkele andere site.
//   QR.svg('https://...') -> een <svg> met zwarte blokjes op wit
// Alleen wat hier nodig is: tekst als bytes, foutherstel M (15% mag onleesbaar zijn), versie 1 tot en met 10 (hoogstens 213 tekens).
// De regels staan in ISO/IEC 18004. Nakijken: node tools/test_qr.js (leest de codes terug met zbarimg).
window.QR = (() => {
  // per versie bij foutherstel M: alle codewoorden, codewoorden voor herstel per blok, blokken, en de middens van de uitlijnblokjes
  const V = [null, [26, 10, 1, []], [44, 16, 1, [6, 18]], [70, 26, 1, [6, 22]], [100, 18, 2, [6, 26]], [134, 24, 2, [6, 30]], [172, 16, 4, [6, 34]],
    [196, 18, 4, [6, 22, 38]], [242, 22, 4, [6, 24, 42]], [292, 22, 5, [6, 26, 46]], [346, 26, 5, [6, 28, 50]]];
  // rekenen in GF(256), nodig voor Reed-Solomon
  const EXP = [], LOG = [];
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
  const maal = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
  function herstel(data, n) { // de n codewoorden voor het herstel van een blok
    let g = [1];
    for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((c, j) => { h[j + 1] ^= maal(c, EXP[i]); }); g = h; }
    const rest = [...data, ...Array(n).fill(0)];
    for (let i = 0; i < data.length; i++) { const f = rest[i]; if (f) g.forEach((c, j) => { rest[i + j] ^= maal(c, f); }); }
    return rest.slice(data.length);
  }
  function codewoorden(tekst) {
    const b = [...new TextEncoder().encode(tekst)];
    const versie = V.findIndex((v, i) => i && b.length + (i > 9 ? 3 : 2) <= v[0] - v[1] * v[2]);
    if (versie < 1) throw new Error('te lang voor een QR-code');
    const [alle, ec, blokken] = V[versie], plek = alle - ec * blokken;
    let bits = '0100' + b.length.toString(2).padStart(versie > 9 ? 16 : 8, '0') + b.map((x) => x.toString(2).padStart(8, '0')).join('');
    bits += '0'.repeat(Math.min(4, plek * 8 - bits.length)); bits += '0'.repeat((8 - bits.length % 8) % 8);
    const data = bits.match(/.{8}/g).map((x) => parseInt(x, 2));
    for (let i = 0; data.length < plek; i++) data.push(i % 2 ? 17 : 236);
    // in blokken: de laatste blokken zijn er een langer als het niet precies past
    const kort = Math.floor(plek / blokken), lang = plek % blokken, D = [], H = [];
    for (let i = 0, p = 0; i < blokken; i++) { const n = kort + (i >= blokken - lang ? 1 : 0); D.push(data.slice(p, p += n)); H.push(herstel(D[i], ec)); }
    const uit = [];
    for (let i = 0; i <= kort; i++) for (const d of D) if (i < d.length) uit.push(d[i]);
    for (let i = 0; i < ec; i++) for (const h of H) uit.push(h[i]);
    return { versie, uit };
  }
  const MASKER = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
    (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2]; // 0 = omdraaien
  const bch = (waarde, deler, graad) => { let r = waarde << graad; for (let i = 31; i >= graad; i--) if (r >>> i & 1) r ^= deler << i - graad; return waarde << graad | r; };
  function rooster(tekst) { // [rij][kolom] = 1 (zwart) of 0
    const { versie, uit } = codewoorden(tekst), n = versie * 4 + 17;
    const m = Array.from({ length: n }, () => Array(n).fill(0)), vast = Array.from({ length: n }, () => Array(n).fill(false));
    const zet = (x, y, z) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = z ? 1 : 0; vast[y][x] = true; } };
    for (let i = 0; i < n; i++) { zet(6, i, i % 2 === 0); zet(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); zet(cx + x, cy + y, r !== 2 && r !== 4); }
    const P = V[versie][3], eind = P[P.length - 1];
    for (const cx of P) for (const cy of P) if (!((cx === 6 && (cy === 6 || cy === eind)) || (cx === eind && cy === 6))) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) zet(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    const soort = (masker) => { // foutherstel M = 00, dan het masker
      const b = bch(masker, 0x537, 10) ^ 0x5412, bit = (i) => b >>> i & 1;
      for (let i = 0; i <= 5; i++) zet(8, i, bit(i));
      zet(8, 7, bit(6)); zet(8, 8, bit(7)); zet(7, 8, bit(8));
      for (let i = 9; i < 15; i++) zet(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) zet(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) zet(8, n - 15 + i, bit(i));
      zet(8, n - 8, 1);
    };
    soort(0);
    if (versie > 6) { const b = bch(versie, 0x1f25, 12); for (let i = 0; i < 18; i++) { const x = n - 11 + i % 3, y = Math.floor(i / 3); zet(x, y, b >>> i & 1); zet(y, x, b >>> i & 1); } }
    let i = 0; // de gegevens, van rechtsonder in banen van twee omhoog en omlaag
    for (let rechts = n - 1; rechts >= 1; rechts -= 2) {
      if (rechts === 6) rechts = 5;
      for (let v = 0; v < n; v++) for (let j = 0; j < 2; j++) {
        const x = rechts - j, y = (rechts + 1 & 2) === 0 ? n - 1 - v : v;
        if (!vast[y][x]) { m[y][x] = i < uit.length * 8 ? uit[i >>> 3] >>> 7 - (i & 7) & 1 : 0; i++; }
      }
    }
    // het masker met de minste strafpunten: geen lange rijen of vlakken van een kleur
    const straf = (r) => {
      let s = 0;
      const lijn = (h) => { for (let a = 0; a < n; a++) { let t = 0, vorig = -1, reeks = ''; for (let b = 0; b < n; b++) { const z = h(a, b); reeks += z; if (z === vorig) { t++; if (t === 5) s += 3; else if (t > 5) s++; } else { t = 1; vorig = z; } } for (const p of ['10111010000', '00001011101']) for (let q = reeks.indexOf(p); q >= 0; q = reeks.indexOf(p, q + 1)) s += 40; } };
      lijn((a, b) => r[a][b]); lijn((a, b) => r[b][a]);
      for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (r[y][x] === r[y - 1][x] && r[y][x] === r[y][x - 1] && r[y][x] === r[y - 1][x - 1]) s += 3;
      return s + 10 * Math.floor(Math.abs(r.flat().reduce((a, b) => a + b, 0) * 20 / (n * n) - 10));
    };
    let beste = null, minst = Infinity;
    MASKER.forEach((f, nr) => {
      soort(nr);
      const r = m.map((rij, y) => rij.map((z, x) => (vast[y][x] ? z : z ^ (f(x, y) ? 0 : 1)))), s = straf(r);
      if (s < minst) { minst = s; beste = r; }
    });
    return beste;
  }
  function svg(tekst) {
    const r = rooster(tekst), n = r.length + 8, S = 'http://www.w3.org/2000/svg'; // 4 blokjes wit eromheen: dat hoort zo
    const maak = (naam, eig) => { const e = document.createElementNS(S, naam); for (const [k, v] of Object.entries(eig)) e.setAttribute(k, v); return e; };
    const uit = maak('svg', { viewBox: `0 0 ${n} ${n}`, class: 'qr', role: 'img', 'aria-label': 'QR-code', 'shape-rendering': 'crispEdges' });
    uit.append(maak('rect', { width: n, height: n, fill: '#fff' }), maak('path', { fill: '#000', d: r.flatMap((rij, y) => rij.map((z, x) => (z ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('') }));
    return uit;
  }
  return { svg, rooster };
})();
