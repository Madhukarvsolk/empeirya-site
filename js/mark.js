/* =====================================================================
   mark.js — the Empeirya logo: a thumbprint pressed on a stem
   ---------------------------------------------------------------------
   One stem rises from the ground and curls at its tip. A thumbprint sits
   on it: ridges arching round that curl. Two limbs lean out under the
   print like the ribs of an umbrella, roots let down from them, and the
   same limbs flare out along the ground. The print is the crown, so the
   whole reads as a banyan tree. Chosen on 1 January 2027 (look "T1").

   This file is the one drawing. Every line is a tapering shape worked
   out from the numbers below, not traced from any picture. The logo
   files (img/logo.svg, img/logo-full.svg, the Test Lab's
   public/empeirya.svg and src/flow/markPaths.js) are written from it by
   scripts/build-logo.mjs, and js/lifeprint.js grows the website's line
   of years into it.

   empeiryaTreePieces(o)  the pieces: { d: outline, c: middle line,
                          w: widest point, line: its points [x, y, width],
                          tone, order, part, k (a ridge's number) }
   empeiryaTreeSVG(o)     the tree as SVG text (works without a page)
   empeiryaTree(o)        the tree as an <svg> element
   o.grow: the pieces draw themselves from the ground up (each outline is
   uncovered by a mask that follows its middle line).
   o.accent: the parts drawn in gold, e.g. ["stem"].
   ===================================================================== */
let TREE_ID = 0;

function empeiryaTreePieces(o = {}){
  const P = Object.assign({ n:9, gx:16.2, gy:13.6, rx0:22, ry0:20, rw:7.6, core:[200, 178], breaks:1, seed:7, thick:1, simple:false,
    hang:[[58, 290], [84, 314], [112, 282], [142, 308], [338, 306], [310, 284], [282, 316], [254, 292]], hangW:3, uneven:0, accent:[] }, o);
  const [CX, CY] = P.core, K = P.thick;
  const rnd = n => { const x = Math.sin(n * 127.1 + P.seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  const f = v => Math.round(v * 10) / 10;

  // a smooth line through points [x, y, width]
  function smooth(pts, step = 2.5){
    const out = [], at = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
    for (let i = 0; i < pts.length - 1; i++){
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let j = 0; j < n; j++){ const t = j / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1, 2].map(k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3))); }
    }
    out.push(pts[pts.length - 1].slice());
    out.forEach(p => { p[2] = Math.max(.5, p[2]); });
    return out;
  }
  // the outline of a line whose width changes along it, with round ends where it is still thick
  function ribbon(line){
    const L = [], R = [], n = line.length, T = [];
    for (let i = 0; i < n; i++){ const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, h = line[i][2] / 2;
      T.push([tx, ty]); L.push([line[i][0] - ty * h, line[i][1] + tx * h]); R.push([line[i][0] + ty * h, line[i][1] - tx * h]); }
    const cap = (i, dir) => { const [x, y, w] = line[i], [tx, ty] = T[i], h = w / 2, out = []; if (w < 1.5) return out;
      for (let k = 1; k < 6; k++){ const a = Math.PI * k / 6, c = Math.cos(a) * dir, s = Math.sin(a) * dir; out.push([x + (-ty * c + tx * s) * h, y + (tx * c + ty * s) * h]); }
      return out; };
    const ring = L.concat(cap(n - 1, 1), R.reverse(), cap(0, -1));
    return "M" + ring.map(p => f(p[0]) + " " + f(p[1])).join("L") + "Z";
  }
  const middle = line => "M" + line.map(p => f(p[0]) + " " + f(p[1])).join("L");
  const mirror = pts => pts.map(p => [2 * CX - p[0], p[1], p[2]]);
  const wide = pts => pts.map(p => [p[0], p[1], p[2] * K]);

  const pieces = [], trunk = [];                 // trunk: the middle lines the print must keep clear of
  const add = (line, tone, order, part, k) => { pieces.push({ d:ribbon(line), c:middle(line), w:Math.max(...line.map(p => p[2])), line, tone, order, part, k }); return line; };
  const toneOf = part => P.accent.includes(part) ? "gold" : "ink";

  /* ---- the stem, curling at its tip into the core of the print ---- */
  const curl = []; for (let i = 0; i <= 26; i++){ const t = i / 26, a = t * 1.3 * 2 * Math.PI, r = 15 - 11 * t; curl.push([CX + r * Math.sin(a), CY + r * Math.cos(a), (5.8 - 3.2 * t) * K]); }
  const stem = smooth(wide([[200, 324, 13], [200, 294, 13], [199, 266, 10], [202, 240, 7.6], [198.5, 218, 6.2], [197, 204, 5.8]]).concat(curl), 2);
  add(stem, toneOf("stem"), 1, "stem"); trunk.push(stem);

  /* ---- the two limbs: out and up under the print, out and down along the ground ---- */
  const limbUp   = wide([[186, 296, 16], [182, 272, 15], [168, 244, 12], [144, 216, 9], [110, 197, 6.5], [74, 193, 4.2], [46, 206, 2.4], [30, 230, 1]]);
  const limbDown = wide([[186, 282, 16], [184, 304, 14], [172, 322, 10.5], [140, 334, 6.5], [92, 340, 3.4], [26, 343, .8]]);
  const twig     = wide([[176, 258, 9], [160, 222, 7], [140, 190, 5.4], [114, 166, 4], [88, 158, 2.8], [66, 166, 1]]);
  const root2    = wide([[192, 300, 8], [188, 322, 6.5], [170, 336, 4.2], [140, 343, 2.4], [112, 345, .8]]);
  const tine     = wide([[196, 318, 6], [192, 336, 3.5], [186, 346, .8]]);
  const limbs = [];
  [0, 1].forEach(s => { const side = pts => smooth(s ? mirror(pts) : pts);
    add(side(limbDown), "ink", 0, "root");
    const up = add(side(limbUp), "ink", 2, "limb"); trunk.push(up); limbs.push(up);
    if (!P.simple){ trunk.push(add(side(twig), "ink", 3, "twig")); add(side(root2), "ink", 1, "root"); add(side(tine), "ink", 1, "root"); } });

  /* ---- the print: ridges arching round the curl, each stopping short of the wood ---- */
  const near = (lines, x, y, room) => lines.some(line => line.some(p => Math.hypot(p[0] - x, p[1] - y) - p[2] / 2 < room));
  const wood = [stem].concat(limbs), twigs = trunk.filter(l => !wood.includes(l)), room = P.rw / 2 + 5;
  for (let i = 1; i <= P.n; i++){
    const rx = P.rx0 + P.gx * i, ry = P.ry0 + P.gy * i, most = 150 - 5 * (i - 1) * 9 / P.n + (rnd(i + 90) - .5) * 12, ph = rnd(i) * 6.28;
    const at = a => { const r = a * Math.PI / 180, m = 1 + .011 * Math.sin(3 * r + ph); return [CX + rx * m * Math.sin(r), CY - ry * m * Math.cos(r)]; };
    // a ridge runs down each side until it meets the stem or a limb; where a twig crosses it, it parts and carries on
    const end = s => { let a = 0; for (; a < most; a++){ const p = at(s * (a + 1)); if (near(wood, p[0], p[1], room)) break; } return a; };
    const a0 = -end(-1), a1 = end(1), per = 57.3 / ((rx + ry) / 2);              // degrees of turn per unit of length
    const runs = []; let open = null;
    for (let a = a0; a <= a1; a++){ const p = at(a), ok = !near(twigs, p[0], p[1], room);
      if (ok && open === null) open = a; if ((!ok || a === a1) && open !== null){ runs.push([open, ok ? a : a - 1]); open = null; } }
    // where it is broken besides, as a pressed print is: more often toward the outside
    const want = Math.round(P.breaks * (i < 3 ? 0 : i < 6 ? 1 : 2) + (P.breaks > 1 ? rnd(i + 40) * 1.4 : 0)), cuts = [];
    for (let k = 0, tries = 0; k < want && tries < 30; tries++){ const a = a0 + 14 + rnd(i * 13 + tries) * (a1 - a0 - 28);
      if (Math.abs(a) < 10 || cuts.some(c => Math.abs(c - a) < 26)) continue; cuts.push(a); k++; }
    cuts.sort((a, b) => a - b);
    const gap = 9 * per / 2, spans = [];
    runs.forEach(([s, e]) => { let from = s; cuts.filter(c => c > s + 8 && c < e - 8).forEach(c => { spans.push([from, c - gap]); from = c + gap; }); spans.push([from, e]); });
    spans.forEach(([s, e]) => { if ((e - s) / per < 13) return;
      const line = [], len = (e - s) / per, fade = Math.min(13, len * .32);
      for (let a = s; a <= e + .01; a += Math.max(.6, 2.4 * per)){ const p = at(a), d = (a - s) / per, u = Math.min(1, d / fade, (len - d) / fade);
        const swell = 1 + P.uneven * (rnd(i * 7 + Math.round(a / 9)) - .5);
        line.push([p[0], p[1], Math.max(.9, P.rw * Math.pow(Math.max(u, .02), .5) * swell)]); }
      if (line.length > 2) add(line, toneOf("print"), 3 + i, "print", i); });
  }

  /* ---- roots let down from the limbs ---- */
  P.hang.forEach(([x, bottom], k) => { const limb = limbs[x < CX ? 0 : 1], p = limb.reduce((a, b) => Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a), w = P.hangW * K;
    add(smooth([[x, p[1], w], [x + (rnd(k) - .5) * 3, (p[1] + bottom) / 2, w * .85], [x, bottom, .7]]), toneOf("hang"), 5 + P.n + (k % 4), "hang"); });

  return { pieces, box:[14, 20, 372, 336], seed:[CX, 334] };
}

function empeiryaTreeSVG(o = {}){
  const t = empeiryaTreePieces(o), tones = Object.assign({ ink:"#00565B", gold:"#B98A2E" }, o.tones), w = o.size || 400, h = Math.round(w * t.box[3] / t.box[2]), id = "tr" + (++TREE_ID);
  const shape = (p, k) => o.grow
    ? `<mask id="${id}m${k}" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="380"><path d="${p.c}" fill="none" stroke="#fff" stroke-width="${Math.ceil(p.w + 2)}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" style="--i:${p.order}"/></mask><path d="${p.d}" fill="${tones[p.tone]}" mask="url(#${id}m${k})" style="--i:${p.order}"/>`
    : `<path d="${p.d}" fill="${tones[p.tone]}"/>`;
  const rough = o.rough ? `<filter id="${id}r" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="${o.grain || .55}" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="${o.rough}" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  9 0 0 0 -5.6"/><feComposite in="d" operator="out"/></filter>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${t.box.join(" ")}" width="${w}" height="${h}" class="emark${o.grow ? " grow" : ""}" role="img" aria-label="A banyan tree whose crown is a thumbprint">` +
    rough + (o.grow ? `<circle cx="${t.seed[0]}" cy="${t.seed[1]}" r="9" fill="${tones.gold}"/>` : "") +
    `<g${o.rough ? ` filter="url(#${id}r)"` : ""}>` + t.pieces.map(shape).join("") + "</g></svg>";
}

function empeiryaTree(o = {}){ const d = document.createElement("div"); d.innerHTML = empeiryaTreeSVG(o); return d.firstChild; }

// the tree in full (the stem and its curl in gold), the look with more of a pressed print about it (not chosen, kept for
// the options page), and the plainer drawing for small sizes
const TREE_FULL  = { accent:["stem"] };
const TREE_PRINT = { breaks:2, uneven:.3, rough:1.5, grain:.3 };
const TREE_SMALL = { accent:["stem"], n:4, gx:36.5, gy:29.5, rx0:21, ry0:19, rw:15, breaks:0, thick:1.75, simple:true, hangW:3.8, hang:[[80, 300], [128, 284], [320, 288], [272, 304]] };

if (typeof module !== "undefined") module.exports = { empeiryaTreePieces, empeiryaTreeSVG, TREE_FULL, TREE_PRINT, TREE_SMALL };
