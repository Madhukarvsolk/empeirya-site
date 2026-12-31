/* =====================================================================
   lifeprint.js — "what made you": a line of years that grows into a tree
   ---------------------------------------------------------------------
   The picture under the first screen, for one invented life.

   THE WAVE. The years run along a wavy line: a success lifts it, a
   failure dips it. Every milestone adds one strand to the line (gold for
   a success, aqua for a failure), and that strand keeps running through
   every later year. So the line grows thicker as it goes: each quality,
   once built, stays and is carried into whatever comes next.

   THE TREE. The line runs in along the ground, its strands gather into
   one, and that one is the tip of a root of the Empeirya mark: a
   thumbprint pressed on a stem, which reads as a banyan tree (the
   drawing is js/mark.js, which must be loaded first). The tree is faint
   at first (the years nobody kept) and each milestone grows one part of
   it, from the ground up: the roots, the stem and its curl, the two
   limbs, the twigs and the heart of the print, the middle ridges, the
   outer ridges, and last the roots let down from the limbs. When all
   are in, the mark is whole: that is the person.

   Everything is drawn from numbers; there is no image file. To change
   the life shown, edit MILESTONES (seven of them: the tree is shared out in
   seven parts, see SHARE). On wide screens the wave runs left to right into the
   tree; on narrow ones it runs down the page and turns in under it.
   The styles are in css/styles.css (search "lifeprint").
   ===================================================================== */
(() => {
  const root = document.getElementById("lifeprint");
  if (!root) return;

  // One invented life, oldest first. Each line has to show the quality being earned.
  //   kind  "win" (a success) or "loss" (a failure)
  //   lift  how far the wave rises or dips there
  //   left  the quality it built; as = the same, as a word for the person
  const MILESTONES = [
    { year:"2017", kind:"loss", lift:50, left:"Patience",        as:"patient",            what:"You missed the entrance exam by four marks. You gave it one more year." },
    { year:"2019", kind:"win",  lift:44, left:"Responsibility",  as:"responsible",        what:"Your first salary. Half of it went home before you spent a rupee." },
    { year:"2020", kind:"loss", lift:58, left:"Care with money", as:"careful with money", what:"The company shut in March. You made two months of savings last five." },
    { year:"2021", kind:"win",  lift:34, left:"Independence",    as:"independent",        what:"A new city, two bags, nobody waiting at the station. You stayed." },
    { year:"2023", kind:"win",  lift:66, left:"Listening",       as:"a good listener",    what:"You got married. After the first real fight, you learned to listen before you answered." },
    { year:"2024", kind:"loss", lift:48, left:"Humility",        as:"humble",             what:"The shop you opened closed within the year. You went back and asked your old boss for work." },
    { year:"2026", kind:"win",  lift:56, left:"Tenderness",      as:"tender",             what:"Your daughter was born at 3:12 in the morning. You held her until it was light." }
  ];
  const KIND = { win:"a success", loss:"a failure" };
  const N = MILESTONES.length;

  const NS = "http://www.w3.org/2000/svg";
  const el = (name, attrs = {}, text) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; return n; };
  const f1 = n => n.toFixed(1);
  const listed = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];

  /* ------------------------------------------------------------------
     THE TREE: the Empeirya mark, in its own units (see js/mark.js). Its
     pieces are tapering shapes; each sits behind a mask whose line runs
     along the piece, and drawing that line uncovers it.
     SHARE says which pieces each milestone grows.
     ORDER says where each milestone's strand lies in the finished line
     of years, counted from one edge (0) to the other (6). It is chosen
     so that every new strand comes out in the middle of the ones already
     running, which part to let it in: no strand ever crosses another.
     ------------------------------------------------------------------ */
  const TREE = empeiryaTreePieces(TREE_FULL);
  const SHARE = [
    p => p.part === "root",
    p => p.part === "stem",
    p => p.part === "limb",
    p => p.part === "twig" || (p.part === "print" && p.k <= 2),
    p => p.part === "print" && p.k >= 3 && p.k <= 5,
    p => p.part === "print" && p.k >= 6,
    p => p.part === "hang"
  ];
  const ORDER = [6, 0, 5, 1, 4, 2, 3];
  const SPEED = 380;                                 // how fast a piece of the tree is drawn, in its own units a second
  const line = pts => "M" + pts.map(p => f1(p[0]) + " " + f1(p[1])).join("L");
  const lengthOf = pts => pts.reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
  const endOf = p => p.line[p.line.length - 1];
  // the root the line of years becomes: the one whose tip lies furthest out to the left
  const FIRST = TREE.pieces.filter(p => p.part === "root").reduce((a, b) => endOf(b)[0] < endOf(a)[0] ? b : a);
  const TIP = endOf(FIRST);
  // The tree is a group inside the wave's own drawing, so the strands can run into it exactly.
  const printG = el("g", { class:"lp-print" });
  const masks = el("defs"), ghost = el("g", { class:"lp-ghost" }), ink = el("g", { class:"lp-ink" });
  printG.append(masks, ghost, ink);
  let maskN = 0;
  const groups = MILESTONES.map((m, i) => {
    const g = el("g", { class:"lp-g " + m.kind });
    g.ways = [];
    // one piece: when its line starts (seconds after its milestone) and how it moves; back = drawn from its far end inwards
    const put = (p, at, ease, back) => {
      const pts = back ? p.line.slice().reverse() : p.line, len = lengthOf(pts), took = Math.max(.3, len / SPEED), id = "lp-m" + maskN++;
      const mask = el("mask", { id, maskUnits:"userSpaceOnUse", x:0, y:0, width:400, height:380 });
      const way = el("path", { class:"lp-m", d:line(pts), "stroke-width":Math.ceil(p.w + 2) });
      way.dataset.at = at.toFixed(2); way.dataset.took = took.toFixed(2); way.dataset.ease = ease; way.dataset.len = f1(len);
      mask.append(way); masks.append(mask); g.ways.push(way);
      ghost.append(el("path", { d:p.d })); g.append(el("path", { d:p.d, mask:`url(#${id})` }));
      return took;
    };
    const mine = TREE.pieces.filter(SHARE[i]);
    if (!i){                                                                 // the roots: first the one the line became, tip to trunk, then the rest outwards
      const t = put(FIRST, 0, "both", true) * .7;
      mine.filter(p => p !== FIRST).sort((a, b) => b.w - a.w).forEach((p, n) => put(p, t + n * .1, "out"));
    } else {
      const k0 = Math.min(...mine.filter(p => p.k).map(p => p.k));           // wood first, then ridge after ridge, each from the top of the print outwards
      const wood = mine.filter(p => !p.k), late = wood.length && wood[0].part === "twig" ? .35 : 0;
      wood.forEach((p, n) => put(p, p.part === "hang" ? n * .09 : 0, "both"));
      mine.filter(p => p.k).forEach((p, n) => put(p, late + (p.k - k0) * .3 + (n % 3) * .06, "both", (p.line[0][0] + endOf(p)[0]) / 2 < 200));
    }
    g.addEventListener("click", () => pick(i));
    ink.append(g);
    return g;
  });

  /* ------------------------------------------------------------------
     THE WAVE. Worked out along the line (m = how far along, c = how far
     off the middle), then laid flat (left to right) or tall (top to bottom).
     ------------------------------------------------------------------ */
  const STEPS = 22;                                  // points worked out between two milestones
  let strands = [], nodes = [], flat = true;

  function buildWave(){
    const box = root.querySelector(".lp-wave");
    box.textContent = "";
    // sizes: where the years sit, and how the tree sits (tx,ty = its corner, ps = its scale); out = how the line leaves
    // the last year, pull = how far back it is already running level towards the root; sw = how thick a strand is, gap = the room between two
    const G = flat ? { w:950, h:254, first:52, step:88, mid:126, lift:.72, tx:702, ty:15, ps:.63, out:[40, 0], pull:50, sw:2.8, gap:5.6 }
                   : { w:340, h:624, first:30, step:56, mid:62,  lift:.5,  tx:110, ty:412, ps:.57, out:[0, 44], pull:70, sw:2.6, gap:5 };
    const GAP = G.gap;
    const place = p => [G.tx + G.ps * p[0], G.ty + G.ps * p[1]];
    const at = (m, c) => flat ? [m, G.mid + c] : [G.mid - c, m];          // a success rises (flat) or swings right (tall)
    // the middle of the line: the start, then each milestone
    const stops = [[0, 0]].concat(MILESTONES.map((ms, i) => [G.first + i * G.step, (ms.kind === "win" ? -1 : 1) * ms.lift * G.lift]));
    const mid = [];
    for (let s = 0; s < stops.length - 1; s++){
      const [m0, c0] = stops[s], [m1, c1] = stops[s + 1], h = (m1 - m0) / 2;
      for (let t = 0; t < STEPS; t++){                                      // a smooth S between two stops, level at both
        const u = t / STEPS, a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u * u, d = u ** 3;
        mid.push(at(a * m0 + b * (m0 + h) + c * (m1 - h) + d * m1, a * c0 + b * c0 + c * c1 + d * c1));
      }
    }
    // the last stretch: the line comes in level, from the side, along the ground the tree stands on, to the tip of its root
    const end = place(TIP);
    { const p0 = at(...stops[N]), p1 = [p0[0] + G.out[0], p0[1] + G.out[1]], p2 = [end[0] - G.pull, end[1]];
      for (let t = 0; t <= STEPS; t++){
        const u = t / STEPS, a = (1 - u) ** 3, b = 3 * (1 - u) ** 2 * u, c = 3 * (1 - u) * u * u, d = u ** 3;
        mid.push([a * p0[0] + b * p1[0] + c * p2[0] + d * end[0], a * p0[1] + b * p1[1] + c * p2[1] + d * end[1]]); } }
    const idx = i => (i + 1) * STEPS, last = mid.length - 1;                // where milestone i sits in `mid`
    const side = k => { const p = mid[Math.max(0, k - 1)], q = mid[Math.min(last, k + 1)], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / L, (q[0] - p[0]) / L]; };
    // The strands lie side by side and the line stays middled on the years. placeOf = where strand j lies, in
    // strand-widths off the middle, once strands 0..i are running; a new one starts in the middle of the year's dot.
    const ease = u => u * u * (3 - 2 * u);
    const placeOf = (j, i) => ORDER.slice(0, i + 1).filter(f => f < ORDER[j]).length - i / 2;

    const svg = el("svg", { viewBox:`0 0 ${G.w} ${G.h}`, class: flat ? "flat" : "tall", role:"img",
      "aria-label":"A line of years, lifted by each success and dipped by each failure, gathers one strand for every quality. The strands run in along the ground and gather into the root of a banyan tree whose crown is a thumbprint." });
    svg.append(el("path", { class:"lp-way", d:line(mid) }));                // the faint line of the years, kept or not
    printG.setAttribute("transform", `translate(${G.tx} ${G.ty}) scale(${G.ps})`);
    box.style.setProperty("--sw", G.sw);
    svg.append(printG);

    // one strand per milestone: it leaves that milestone and runs on to the tree, where all of them gather into the root's tip
    strands = MILESTONES.map((ms, j) => {
      const pts = [], reach = [0]; let len = 0, prev = null;
      for (let k = idx(j); k <= last; k++){
        const n = side(k);
        const i = Math.min(N - 1, Math.floor(k / STEPS) - 1), was = i === j ? 0 : placeOf(j, i - 1);   // i = the latest year passed
        const gather = 1 - ease(Math.max(0, Math.min(1, ((k - idx(N - 1)) / STEPS - .22) / .78)));     // past the last year they close up, to nothing at the root
        const off = (was + (placeOf(j, i) - was) * ease(Math.min(1, (k - idx(i)) / 15))) * GAP * gather;  // the line parts as each new strand joins
        const p = [mid[k][0] + n[0] * off, mid[k][1] + n[1] * off];
        if (prev) len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
        pts.push(p); prev = p;
        if ((k - idx(j)) % STEPS === 0 && k > idx(j)) reach.push(len);       // how long it is by each later milestone, then the end
      }
      const path = el("path", { class:"lp-strand " + ms.kind, d:line(pts) });
      path.style.strokeDasharray = `${f1(len)} ${f1(len + 40)}`;
      svg.append(path);
      return { path, len, reach, to(i, animate){                             // i = the milestone it has got to (N = the tree)
        const got = i >= N ? len : i > j ? reach[i - j] : 0;
        path.style.transition = (animate ? "stroke-dashoffset 1.15s cubic-bezier(.45,0,.25,1), " : "") + "opacity .5s";
        path.style.strokeDashoffset = f1(len - got + (got ? 0 : 14));         // parked past its start until it sets out
      } };
    });

    nodes = MILESTONES.map((ms, i) => {
      const [x, y] = at(...stops[i + 1]), up = ms.kind === "win";
      const g = el("g", { class:"lp-node " + ms.kind, tabindex:0, role:"button", "aria-label":`${ms.year}, ${KIND[ms.kind]}: ${ms.left}` });
      g.append(el("circle", { class:"lp-hit", cx:f1(x), cy:f1(y), r:26 }), el("circle", { class:"lp-pip", cx:f1(x), cy:f1(y), r:7.5 }));
      if (flat) g.append(el("text", { class:"lp-y", x:f1(x), y:f1(y + (up ? -25 : 37)), "text-anchor":"middle" }, ms.year),
                         el("text", { class:"lp-q", x:f1(x), y:f1(y + (up ? -46 : 59)), "text-anchor":"middle" }, ms.left));
      else      g.append(el("text", { class:"lp-y", x:126, y:f1(y - 5) }, ms.year),
                         el("text", { class:"lp-q", x:126, y:f1(y + 17) }, ms.left));
      g.addEventListener("click", () => pick(i));
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); pick(i); } });
      svg.append(g);
      return g;
    });
    box.append(svg);
  }

  /* ------------------------------------------------------------------
     THE WORDS under the picture: one milestone at a time.
     ------------------------------------------------------------------ */
  const cap = root.querySelector(".lp-cap");
  const capK = root.querySelector(".lp-cap-k"), capW = root.querySelector(".lp-cap-w"), capH = root.querySelector(".lp-cap-h");
  function caption(i){
    cap.classList.remove("win", "loss", "end");
    if (i < 0 || i >= N){                                                    // the whole life
      cap.classList.add("end");
      capK.textContent = `${MILESTONES[0].year} to ${MILESTONES[N - 1].year}`;
      capW.textContent = "This is what made you.";
      const all = listed(MILESTONES.map(m => m.as));
      capH.textContent = all[0].toUpperCase() + all.slice(1) + ".";
      return;
    }
    const m = MILESTONES[i], had = MILESTONES.slice(0, i).map(x => x.left.toLowerCase());
    cap.classList.add(m.kind);
    capK.textContent = `${m.year}, ${KIND[m.kind]}`;
    capW.textContent = m.what;
    capH.innerHTML = `It built <b>${m.left.toLowerCase()}</b>` + (had.length ? `, on top of ${listed(had)}.` : ".");
  }

  /* ------------------------------------------------------------------
     PLAYING IT
     ------------------------------------------------------------------ */
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wide = matchMedia("(min-width: 720px)");
  let open = -1, timer = 0, token = 0, io = null;
  const wait = ms => new Promise(r => { timer = setTimeout(r, ms); });

  const EASE = { both:"cubic-bezier(.4,0,.2,1)", in:"cubic-bezier(.4,0,1,1)", out:"cubic-bezier(0,0,.2,1)", even:"linear" };
  function inkGroup(i, animate){
    const g = groups[i];
    g.classList.add("inked");
    g.ways.forEach(p => {
      if (!animate){ p.style.transition = "none"; p.style.strokeDasharray = "none"; return; }
      const len = +p.dataset.len;
      // parked well past the start, so the round end does not uncover a dot before the line is drawn
      p.style.transition = "none"; p.style.strokeDasharray = `${len} ${len + 60}`; p.style.strokeDashoffset = len + 24;
      p.getBoundingClientRect();                       // let the browser take the start position in
      p.style.transition = `stroke-dashoffset ${p.dataset.took}s ${EASE[p.dataset.ease]} ${p.dataset.at}s`;
      p.style.strokeDashoffset = 0;
    });
  }
  // Everything as it stands once milestone i has happened (-1 = nothing yet, N = the whole life).
  function stand(i, animate){
    strands.forEach(s => s.to(i, animate));
    nodes.forEach((n, k) => n.classList.toggle("inked", k <= i));
    groups.forEach((g, k) => { if (k > i) g.classList.remove("inked"); else if (!g.classList.contains("inked")) inkGroup(k, animate); });
    root.classList.toggle("done", i >= N);
  }
  // Which milestone is being looked at (-1 = none: the whole life).
  function show(i){
    open = i;
    root.classList.toggle("focus", i >= 0);
    groups.forEach((g, k) => g.classList.toggle("on", k === i));
    nodes.forEach((n, k) => n.classList.toggle("on", k === i));
    strands.forEach((s, k) => s.path.classList.toggle("on", k === i));
    caption(i);
  }
  function stop(){ token++; clearTimeout(timer); root.classList.remove("playing"); cap.classList.remove("hold"); }
  // A tap on a year or a part of the tree: stop the film, show the whole life, open that year.
  function pick(i){ if (io) io.disconnect(); stop(); stand(N, false); show(i === open ? -1 : i); }

  async function play(){
    stop(); const mine = token;
    root.classList.add("playing"); cap.classList.add("hold");
    stand(-1, false); show(-1);
    await wait(600);
    for (let i = 0; i < N; i++){
      if (mine !== token) return;
      strands.forEach(s => s.to(i, true));                                   // the line travels on to this year…
      await wait(i ? 950 : 250);
      if (mine !== token) return;
      cap.classList.remove("hold");
      nodes[i].classList.add("inked"); inkGroup(i, true); show(i);           // …where the year, its quality and its part of the tree appear
      await wait(3000);
    }
    if (mine !== token) return;
    stand(N, true); show(-1);
    root.classList.remove("playing");
  }

  function layout(){ flat = wide.matches; buildWave(); }
  layout();
  wide.addEventListener("change", () => { stop(); layout(); stand(N, false); show(-1); });

  if (reduce || !("IntersectionObserver" in window)){ stand(N, false); show(-1); return; }
  stand(-1, false); caption(-1); cap.classList.add("hold");
  io = new IntersectionObserver(es => {
    if (es.some(e => e.isIntersecting)){ io.disconnect(); play(); }
  }, { threshold:.3 });
  io.observe(root);
})();
