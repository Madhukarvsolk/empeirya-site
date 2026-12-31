/* =====================================================================
   EMPEIRYA — website behaviour
   ---------------------------------------------------------------------
   Plain JavaScript, no libraries and no build step. Each block below
   powers one interactive part of index.html:

     1. Name switcher        – try Empeirya / Empeiria / Anubhav / ...
     2. Hero                 – the film, and a book that writes itself
     3. Flipbooks            – seven sample books with page turning
     4. How it works         – a film, six steps, a laptop and a phone
     5. Handwriting examples – five pages in four scripts, hand or typed

   The decorative QR codes are drawn by js/qr.js.
   ===================================================================== */

// If the visitor has asked their OS for less motion, we skip the
// automatic animations (page auto-turn, question cycling, spins).
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Two tiny helpers so the code below reads more easily.
const $  = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);


/* ---------------------------------------------------------------------
   1. NAME SWITCHER (prototype only)
   Any element marked data-brand shows the brand name, data-native shows
   the original-language word, data-initial shows the first letter (used
   on the wax seals). Clicking a name rewrites all of them at once.
   The choice is remembered in localStorage so a refresh keeps it.
   --------------------------------------------------------------------- */
const NAMES = {
  empeirya:  { brand:"Empeirya",  native:"ἐμπειρία", meaning:"From Greek empeiria · experience; knowledge gained by living it",
               gloss:"em·pay·rée·ya, from the Greek empeiria: knowledge gained by living and doing. The root of the word empirical." },
  empeiria:  { brand:"Empeiria",  native:"ἐμπειρία", meaning:"Greek · experience; knowledge gained by living it",
               gloss:"em·pei·ría, Greek: knowledge gained by living and doing. The root of the word empirical." },
  anubhav:   { brand:"Anubhav",   native:"anubhava", meaning:"Sanskrit · what you know because you lived through it",
               gloss:"a·nu·bhav, Sanskrit: what you know only because you lived through it." },
  phronesis: { brand:"Phronesis", native:"φρόνησις", meaning:"Greek · practical wisdom, knowing how to act well",
               gloss:"phro·né·sis, Greek: practical wisdom, knowing what to do in a real situation." },
  hindsight: { brand:"Hindsight", native:"hindsight", meaning:"English · understanding that comes after the event",
               gloss:"English: understanding a situation only after it has happened." }
};

function setName(key){
  const n = NAMES[key];
  $$("[data-brand]").forEach(el => el.textContent = n.brand);
  $$("[data-native]").forEach(el => el.textContent = n.native);
  $$("[data-initial]").forEach(el => el.textContent = n.brand[0]);
  if ($("#meaning")) $("#meaning").textContent = n.meaning;
  if ($("#gloss")) $("#gloss").textContent = n.gloss;
  $$("#names button").forEach(b => b.setAttribute("aria-pressed", b.dataset.n === key));
  document.title = n.brand + " · Know thyself";
  try { localStorage.setItem("emp-name-v2", key); } catch (e) { /* private mode: just don't remember */ }
}

if ($("#names")) $("#names").addEventListener("click", e => {
  const button = e.target.closest("button");
  if (button) setName(button.dataset.n);
});

let savedName = "empeirya";
try { const s = localStorage.getItem("emp-name-v2"); if (s && NAMES[s]) savedName = s; } catch (e) {}
setName(savedName);


/* ---------------------------------------------------------------------
   2. HERO — people telling something, and the book each becomes.
   One story plays at a time: its film behind the headline, the sentence
   being spoken under "Recording", and an open book (#hb) that writes the
   finished page a word at a time and turns its own sheet. Then the film
   fades and the next story takes over: a new mother, a young couple, a
   founder, a wedding, a grandmother.
   The book is built like the sample books: sheets hinged in the middle,
   turned by adding .flipped.
   With "reduce motion" on, nothing moves: the page as written in
   index.html (the grandmother, on a still photograph) simply stays.
   --------------------------------------------------------------------- */
// The hero fills exactly the screen below the nav bar: tell the CSS how
// much room the nav takes (styles.css reads --herotop).
(() => {
  const hero = $(".hero");
  const measure = () => hero.style.setProperty("--herotop", hero.offsetTop + "px");
  measure(); addEventListener("resize", measure); addEventListener("load", measure);
})();

const STORIES = [
  { shots:[["mother",0,15,.8]],
    head:"You will forget this night. It is making you a mother.",
    note:"The same night, a minute later, as a page.",
    alt:"An open book. On the left, a newborn’s hand around a parent’s finger. On the right, the night as the mother described it, set as a finished page.",
    heard:[["3:12", "“She finally slept. I’m scared to move. Her whole hand is around my finger.”"],
           ["3:14", "“I’m so tired. And I’d do it again tomorrow. I want her to know that.”"]],
    spreads:[
      { img:"hand", cap:"Day 9, 3:12 a.m.", kick:"Week two", h:"Her whole hand", text:"You slept at last, on my chest, at twelve past three. I did not dare move. Your whole hand was wrapped around one of my fingers." },
      { img:"clock", cap:"The bedside table, most nights", kick:"For you, at eighteen", h:"I would do it again", lesson:true, text:"I was more tired than I have ever been. I would do every one of those nights again. I wanted you to know that." } ] },
  { shots:[["couple",0,6.5],["l_scooter",0,5],["l_hill",0,5],["l_moon",0,5]],
    head:"The night neither of you went home. It made you two.",
    note:"The same story, a minute later, as pages.",
    alt:"An open book. On the left, a pencil drawing of a first meeting in a café. On the right, the story the couple just told, set as a finished page.",
    heard:[["1:48", "“We talked till two that night. Neither of us said why we weren’t going home.”"],
           ["9:20", "“Then the hill, the full moon. He was quiet for once. That’s when I knew.”"]],
    spreads:[
      { img:"cafe", cap:"Drawn from how they told it", kick:"Chapter one", h:"Till two in the morning", text:"We talked until two that night. Neither of us said why we were not going home. He ordered a second coffee so it would not end." },
      { img:"c_us", cap:"The night we stopped pretending", kick:"Chapter four", h:"The hill, the moon", lesson:true, text:"He was quiet for once, up on that hill. Nothing happened. That is how I knew." } ] },
  { shots:[["s_garage",0,15]],                       // one clip, three moments: worn out, at it again, the door up at first light
    head:"The nights nobody saw. They made you a founder.",
    note:"The same years, a minute later, as pages.",
    alt:"An open book. On the left, a comic panel of four founders in a garage doorway. On the right, the story the founder just told, set as a finished page.",
    heard:[["3:05", "“Five years, one garage, zero customers. Most nights I was the last one awake.”"],
           ["11:40", "“Then a stranger paid. We printed the receipt and taped it to the wall.”"]],
    spreads:[
      { img:"garagec", cap:"2019. Four founders, one garage", kick:"Year one", h:"We start Monday", text:"Four of us, one garage, zero customers. We had a whiteboard and a folding table, and we told each other we would start on Monday." },
      { img:"taped", cap:"Printed. Taped to the wall.", kick:"What it taught me", h:"One small yes", lesson:true, text:"A stranger found us, used the thing, and paid for it. Five years of maybe became one small yes. The receipt is still on the wall." } ] },
  { shots:[["w_haldi",0,2.05,1,"67% 30%"],["w_mehndi",.6,3.3,.9,"55% 50%"],["w_scooter_h",0,2.6,1,"70% 30%"],["w_fire",0,2.1,.8,"100% 15%"]],   // short cuts: two seconds of haldi, the walk to the fire in slow motion
    dwell:1700,
    head:"Three days you barely saw. They made you a family.",
    note:"The same wedding, a minute later, as pages.",
    alt:"An open book. On the left, a photograph from the first day of the wedding. On the right, the day as the bride told it, set as a finished page.",
    heard:[["0:52", "“Day one they covered me in turmeric. I couldn’t open my eyes and I couldn’t stop laughing.”"],
           ["7:15", "“Seven times round the fire. Somewhere around the fourth, I stopped being nervous.”"]],
    spreads:[
      { img:"haldi", cap:"Day one, in the courtyard", kick:"Day one", h:"I could not stop laughing", text:"Day one they covered me in turmeric. I could not open my eyes and I could not stop laughing." },
      { img:"pheras", cap:"Day three, a little after nine", kick:"Day three", h:"Seven times round the fire", lesson:true, text:"We walked round the fire seven times. Somewhere around the fourth I stopped being nervous. I looked across, and he had stopped too." } ] },
  { shots:[["memory",0,7.4],["g_laugh",0,5],["g_coffee",0,5],["g_rain",0,5]],
    head:"A borrowed bicycle in the rain. It taught her to go anyway.",
    note:"The same memory, a minute later, as a page.",
    alt:"An open book. On the left, a photograph of a grandmother on her verandah. On the right, the story she just told, set as a finished page.",
    heard:[["2:14", "“He came on a bicycle, you know, in the rain. Borrowed, not even his.”"],
           ["17:05", "“What did I learn? Just go. Even if you are late. Even if you are wet.”"]],
    spreads:[
      { img:"record", cap:"Ammamma, on the verandah", kick:"Chapter three", h:"The bicycle in the rain", text:"Your grandfather came to see me on a borrowed bicycle, in the June rain. He was soaked to the knees and behaved as if he had not noticed." },
      { img:"family", cap:"Read aloud, a year later", kick:"What it taught me", h:"Go anyway", lesson:true, text:"Late, wet, on a borrowed bicycle. Go. People forget the rain. They remember who came." } ] }
];

(() => {
  const hb = $("#hb"), film = $("#film"), hero = $(".hero");
  if (!hb || reduceMotion) return;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const photo = (s, cls) => `<div class="hbp ${cls} hb-photo"><img src="img/photos/${s.img}.jpg" alt=""><span>${s.cap}</span></div>`;
  const words = (s, cls) => `<div class="hbp ${cls} hb-text"><small>${s.kick}</small><h3>${s.h}</h3><p${s.lesson ? ' class="hb-lesson"' : ""}></p></div>`;

  // Lay the story's spreads out as a book: the first left page and the
  // last right page lie flat; every sheet between has the next right page
  // on its front and the following left page on its back.
  function build(story){
    const S = story.spreads, last = S.length - 1;
    hb.innerHTML = photo(S[0], "hb-left") + words(S[last], "hb-right") +
      S.slice(0, last).map((s, i) => `<div class="hb-leaf" style="z-index:${last - i}">${words(s, "hb-front")}${photo(S[i + 1], "hb-back")}</div>`).join("");
    hb.setAttribute("aria-label", story.alt);
    const leaves = [...hb.querySelectorAll(".hb-leaf")];
    const pages  = [...leaves.map(l => l.querySelector(".hb-text p")), hb.querySelector(".hb-right p")];
    return { leaves, pages };
  }
  const write = async (p, text) => { const w = text.split(" "); for (let n = 1; n <= w.length; n++){ p.textContent = w.slice(0, n).join(" "); await wait(85); } };

  // A story's film is a list of shots, each [file, from, to, speed, framing], played
  // once in order: no shot is seen twice. Two video layers take turns, so
  // the next shot is already loaded and showing its first frame when the
  // cut comes. playShots resolves when the last shot ends.
  const filmB = film.cloneNode(false); filmB.removeAttribute("id"); filmB.removeAttribute("poster");
  film.after(filmB);
  film.loop = filmB.loop = false;
  const layers = [film, filmB];
  // A shot whose file is a .jpg is a photograph from img/photos, held on
  // screen while the camera moves slowly across it: [file, 0, seconds,
  // where the people are in the picture]. Two layers take turns here too,
  // so one photograph dissolves into the next.
  const stills = [0, 1].map(() => { const d = document.createElement("div"); d.className = "hero-film hero-still"; d.setAttribute("aria-hidden", "true"); d.innerHTML = '<img alt="">'; filmB.after(d); return d; });
  const isStill = shot => /\.jpg$/.test(shot[0]);
  let stillN = 0;
  const showStill = (file, secs, n, at = "50% 30%") => new Promise(done => {
    const d = stills[stillN = 1 - stillN], img = d.firstChild;
    img.style.objectPosition = at;
    const go = () => { img.style.animation = "none"; void img.offsetWidth; img.style.animation = `${n % 2 ? "heroDrift" : "heroPush"} ${secs + 1.2}s linear forwards`; d.classList.add("on"); stills[1 - stillN].classList.remove("on"); layers.forEach(l => l.classList.remove("on")); done(); };
    img.onload = go; img.onerror = go; img.src = `img/photos/${file}`;
  });
  let run = 0;                                         // which story's shots are playing
  const cue = (v, [file, from, , , at]) => new Promise(done => {
    v.style.objectPosition = at || "";                 // a shot may say where its people are: it then keeps to the right of the headline, framed on them
    v.classList.toggle("side", !!at);
    v.src = `img/film/${file}.mp4#t=${from}`;
    v.addEventListener("loadeddata", done, { once:true });
    v.load(); setTimeout(done, 2500);
  });
  async function playShots(shots, onFirst){
    const mine = ++run;
    let cur = 0;
    if (!isStill(shots[0])) await cue(layers[0], shots[0]);
    for (let i = 0; i < shots.length && mine === run; i++){
      const v = layers[cur], [, from, to, speed = 1] = shots[i];
      if (isStill(shots[i])){
        await showStill(shots[i][0], to - from, i, shots[i][3]);
        if (i === 0) onFirst();
        if (shots[i + 1] && !isStill(shots[i + 1])) cue(layers[cur], shots[i + 1]);
        await wait((to - from) * 1000);
        continue;
      }
      stills.forEach(d => d.classList.remove("on"));
      v.playbackRate = speed;
      v.play().catch(() => {});                        // a browser may refuse autoplay: the dark hero stays
      layers[cur].classList.add("on"); layers[1 - cur].classList.remove("on");
      if (i === 0) onFirst();
      if (shots[i + 1]) cue(layers[1 - cur], shots[i + 1]);
      await new Promise(done => {
        const tick = () => { if (mine !== run || v.currentTime >= to - .05 || v.ended){ v.removeEventListener("timeupdate", tick); done(); } };
        v.addEventListener("timeupdate", tick); v.addEventListener("ended", tick, { once:true });
        setTimeout(done, ((to - from) / speed + 3) * 1000);
      });
      v.pause(); cur = 1 - cur;
    }
  }

  (async () => {
    for (let k = 0; ; k = (k + 1) % STORIES.length){
      const story = STORIES[k];
      hero.classList.add("swap");                    // fade the film, words and book out
      await wait(k === 0 ? 0 : 700);
      const { leaves, pages } = build(story);
      $("#hook").textContent = story.head;
      $(".hb-note").textContent = story.note;
      $("#clock").textContent = story.heard[0][0];
      $("#heard").textContent = story.heard[0][1];
      film.removeAttribute("poster");
      let filmDone;
      await new Promise(shown => { filmDone = playShots(story.shots, shown); });
      hero.classList.remove("swap");
      for (let s = 0; s < story.spreads.length; s++){
        $("#clock").textContent = story.heard[s][0];
        $("#heard").textContent = story.heard[s][1];
        await wait(900);
        await write(pages[s], story.spreads[s].text);
        await wait(story.dwell || 4200);             // a story with a short film turns its pages sooner
        if (leaves[s]){ leaves[s].style.zIndex = 9; leaves[s].classList.add("flipped"); await wait(1200); }
      }
      await Promise.race([filmDone, wait(12000)]);    // stay on the last page until the film's last shot ends
    }
  })();
})();


/* ---------------------------------------------------------------------
   3. FLIPBOOKS
   Each book is a stack of .leaf elements (one sheet = two pages).
   book.cur counts how many sheets have been turned:
     cur = 0          → closed, showing the front cover
     cur = N (all)    → closed, showing the back cover
     anything between → open at pages (cur*2) and (cur*2 + 1)

   z-index matters: unturned sheets stack with the first on top; turned
   sheets stack with the LAST turned on top. While a sheet is moving we
   lift it above everything so it never slides under its neighbours.
   --------------------------------------------------------------------- */
// Build one flipbook from the engine: page 2k is the front of sheet k,
// page 2k+1 its back. A book with a sound panel gets the panel built into
// its right-hand edge, as in print.
function buildFlipbook(el){
  loadBook(el.dataset.book);
  sampleOnly();          // the website shows a short sample of each book
  const face = i => `<div class="bpage book" data-mood="${state.f.mood}"${(() => { const p = state.plan[i], t = p.tone || (p.ci != null ? CHAPTERS[p.ci].tone : null); return t ? ` data-tone="${t}"` : ""; })()}>${renderPage(i)}</div>`;
  let html = "";
  for (let i = 0; i < state.plan.length; i += 2)
    html += `<div class="leaf"><div class="face front">${face(i)}</div><div class="face back">${i + 1 < state.plan.length ? face(i + 1) : ""}</div></div>`;
  if (state.f.voice === "strip" && state.strip.length)
    html += `<div class="strip fbpanel" style="--board:${BOARD[state.f.mood]}" aria-label="Sound panel, built into the book">${state.strip.map(id => `<button type="button" data-v="${id}" title="${esc(VOICES[id].label)}" aria-label="${esc(VOICES[id].label)}">${picEl(id)}</button>`).join("")}</div>`;
  el.innerHTML = html;
}
// A sample whose book the engine is holding back loses its tab and its place
// on the stage (the last ones in the list, so the tabs' numbers still match).
$$("#shelf button").forEach((chip, n) => { const el = $$(".fb[data-book]")[n]; if (!el || !BOOKS[el.dataset.book]) chip.dataset.drop = "1"; });
$$(".fb[data-book]").forEach(el => { if (!BOOKS[el.dataset.book]) el.remove(); });
$$("#shelf button[data-drop]").forEach(chip => chip.remove());
$$(".fb[data-book]").forEach(buildFlipbook);
if ($(".b-front")){ loadBook("eng"); $(".b-front").innerHTML = `<div class="bpage book" data-mood="${state.f.mood}">${renderPage(0)}</div>`; }
if (typeof drawQRCodes === "function") drawQRCodes();

// Anything on a page that opens, turns or plays is not a page turn.
const ON_PAGE = ".lid, .fclose, .wturn, .bpn, .mpin, .pk-pull, .fold, .scratchc, [data-v], .vflap, .callouts, .wheel, .pocket";

function makeBook(el){
  const book = { el, leaves: [...el.querySelectorAll(".leaf")], cur: 0 };
  book.N = book.leaves.length;
  book.leaves.forEach((leaf, i) => leaf.style.zIndex = book.N - i);

  book.next = () => {
    if (book.cur >= book.N) return;
    const leaf = book.leaves[book.cur], i = book.cur;
    leaf.style.zIndex = book.N + 1;              // on top while turning
    leaf.classList.add("flipped");
    book.cur++;
    setTimeout(() => { if (leaf.classList.contains("flipped")) leaf.style.zIndex = i + 1; }, reduceMotion ? 0 : 600);
    updateControls();
  };

  book.prev = () => {
    if (book.cur <= 0) return;
    book.cur--;
    const leaf = book.leaves[book.cur], i = book.cur;
    leaf.style.zIndex = book.N + 1;
    leaf.classList.remove("flipped");
    setTimeout(() => { if (!leaf.classList.contains("flipped")) leaf.style.zIndex = book.N - i; }, reduceMotion ? 0 : 600);
    updateControls();
  };

  // Click a right-hand page to go forward, a left-hand page to go back.
  book.leaves.forEach(leaf => leaf.addEventListener("click", e => {
    if (e.target.closest(ON_PAGE)) return;
    leaf.classList.contains("flipped") ? book.prev() : book.next();
  }));

  // Keyboard: focus the book (Tab) then use ← and →.
  el.addEventListener("keydown", e => {
    if (e.key === "ArrowRight"){ e.preventDefault(); book.next(); }
    if (e.key === "ArrowLeft"){  e.preventDefault(); book.prev(); }
  });

  return book;
}

const books = [...$$(".fb[data-book]")].map(makeBook);
let activeBook = books[0];

// Keep the arrows, the "Pages 4–5 of 10" label and the centring classes
// in step with whichever book is showing.
function updateControls(){
  books.forEach(b => {
    b.el.classList.toggle("closed", b.cur === 0);
    b.el.classList.toggle("ended",  b.cur === b.N);
  });
  const b = activeBook;
  $("#stage").classList.toggle("idle", b.cur === 0);
  $("#fbl").textContent = b.cur === 0 ? "Cover"
                        : b.cur === b.N ? "Back cover"
                        : `Pages ${b.cur * 2}–${b.cur * 2 + 1} of ${b.N * 2}`;
  setTimeout(() => typeof initScratch === "function" && initScratch(), 700);
  $("#prev").disabled = b.cur === 0;
  $("#next").disabled = b.cur === b.N;
}

$("#next").onclick = () => activeBook.next();
$("#prev").onclick = () => activeBook.prev();

// SHOWCASE: one sample book on the stage at a time. The chips name the
// kind of book; the round arrows (or waiting) bring the next one in.
// While a cover is closed the stage is "idle": the book sways and the
// showcase moves on by itself. Opening a book, or choosing one, stops it.
const stage = $("#stage"), chips = [...$$("#shelf button")];
let tourTimer = null;

function showBook(index, dir = 1){
  index = (index + books.length) % books.length;
  if (books[index] === activeBook) return;
  if (activeBook.cur !== 0){            // close the one that is leaving
    activeBook.leaves.forEach((leaf, i) => { leaf.classList.remove("flipped"); leaf.style.zIndex = activeBook.N - i; });
    activeBook.cur = 0;
  }
  chips.forEach((c, j) => c.setAttribute("aria-selected", j === index));
  const chip = chips[index];
  $("#nk").textContent = chip.textContent;
  $("#nt").textContent = `${chip.dataset.title}, by ${chip.dataset.by}`;
  if (chip.scrollIntoView && chip.parentElement.scrollWidth > chip.parentElement.clientWidth)
    chip.parentElement.scrollTo({ left: chip.offsetLeft - 24, behavior: reduceMotion ? "auto" : "smooth" });
  books.forEach((b, j) => { b.el.hidden = j !== index; b.el.classList.remove("show", "fromr", "froml"); });
  activeBook = books[index];
  void activeBook.el.offsetWidth;          // restart the arrival animation
  activeBook.el.classList.add("show", dir > 0 ? "fromr" : "froml");
  updateControls();
}
const bookIndex = () => books.indexOf(activeBook);
function stopTour(){ clearInterval(tourTimer); tourTimer = null; }

chips.forEach((c, j) => c.addEventListener("click", () => { stopTour(); showBook(j, j >= bookIndex() ? 1 : -1); }));
$("#bknext").onclick = () => { stopTour(); showBook(bookIndex() + 1, 1); };
$("#bkprev").onclick = () => { stopTour(); showBook(bookIndex() - 1, -1); };
stage.addEventListener("click", stopTour);
stage.addEventListener("keydown", stopTour);
$("#next").addEventListener("click", stopTour);

updateControls();

// The showcase only runs while it is on screen.
if (!reduceMotion && "IntersectionObserver" in window){
  let started = false;
  new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && !started){
      started = true;
      tourTimer = setInterval(() => { if (activeBook.cur === 0 && !document.hidden) showBook(bookIndex() + 1, 1); }, 4200);
    }
  }, { threshold: 0.4 }).observe(stage);
}


/* ---------------------------------------------------------------------
   4. HOW IT WORKS — the film, the six steps and the two devices.
   Each step has a clip (img/film/t_*.mp4), a line of caption, a laptop
   screen (.lv) and a phone screen (.pv). A step lasts as long as its
   clip; when the clip ends the next step begins. Clicking a step jumps
   to it. Nothing plays until the section is on screen.
   --------------------------------------------------------------------- */
const TOUR = [
  { clip:"t_trail",  line:"On the trail, she says it into her phone." },
  { clip:"t_tea",    line:"The people she met go in too, and the biographer asks about them." },
  { clip:"t_laptop", line:"Back home, her words have become pages." },
  { clip:"t_laptop", line:"On her laptop she edits the whole book on the Book board." },
  { clip:"t_laptop", line:"Covers are designed from her story, and she picks one." },
  { clip:"t_sofa",   line:"She keeps it as a digital book and reads it in the app." },
  { clip:"t_book",   line:"Later she prints it, and the hardcover comes home." }
];
const tvid = $("#tvid"), tsteps = [...$$("#tsteps li")], tbars = [...$$(".tbar i")];
let tcur = 0, tourOn = false, tourWait = null;

function setTour(i, play){
  tcur = i;
  tsteps.forEach((li, k) => k === i ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current"));
  tbars.forEach((bar, k) => bar.classList.toggle("on", k <= i));
  $$(".lv, .pv").forEach(v => v.classList.toggle("on", Number(v.dataset.s) === i));
  $("#tnum").textContent = i + 1;
  $("#tline").textContent = TOUR[i].line;
  $("#tdesc").textContent = tsteps[i].querySelector("p").textContent;
  clearTimeout(tourWait);
  if (!play){ tvid.poster = `img/photos/${TOUR[i].clip}.jpg`; tvid.removeAttribute("src"); tvid.load(); return; }
  const src = `img/film/${TOUR[i].clip}.mp4`;
  if (!tvid.src.endsWith(src)) tvid.src = src;
  tvid.currentTime = 0;
  tvid.play().catch(() => {});
  // If the film cannot play (data saver, a blocked autoplay), still move on.
  tourWait = setTimeout(() => { if (tourOn) setTour((tcur + 1) % TOUR.length, true); }, 9000);
}
tvid.addEventListener("ended", () => { if (tourOn) setTour((tcur + 1) % TOUR.length, true); });
tsteps.forEach(li => li.addEventListener("click", () => setTour(Number(li.dataset.s), !reduceMotion)));
setTour(0, false);

if (!reduceMotion && "IntersectionObserver" in window)
  new IntersectionObserver(entries => {
    const seen = entries[0].isIntersecting;
    if (seen && !tourOn){ tourOn = true; setTour(tcur, true); }
    if (!seen && tourOn){ tourOn = false; clearTimeout(tourWait); tvid.pause(); }
  }, { threshold: 0.25 }).observe($(".tour"));


/* ---------------------------------------------------------------------
   5. HANDWRITING EXAMPLES
   Five sample pages (English, Hindi, Kannada, Sanskrit, a child's hand).
   The picker chooses a page; the toggle flips it between the scan of
   the handwriting and the typed-up version. Left alone it flips, then
   moves to the next page, every 4 seconds; a click stops the automatic
   tour.
   --------------------------------------------------------------------- */
const hdemo = $("#hdemo");
const hbuttons = [...$$(".hseg button")];
const hpick = [...$$("#hpick button")];
const hpages = [...$$(".hpage")];
let hcur = 0;

function setHandMode(mode){
  hdemo.dataset.mode = mode;
  hbuttons.forEach(b => b.setAttribute("aria-pressed", b.dataset.m === mode));
}

function setHandPage(i){
  hcur = i;
  hpick.forEach(b => b.setAttribute("aria-selected", Number(b.dataset.h) === i));
  hpages.forEach(p => p.classList.toggle("on", Number(p.dataset.h) === i));
}

// Real handwriting is never uniform. Wrap each word in a span and give it
// a small, fixed (seeded, so it never changes on reload) rotation, drift,
// size and ink pressure, plus the slant of that script's pen.
function roughen(el){
  const slant = el.classList.contains("deva") ? -7 : el.classList.contains("knda") ? -2 : el.classList.contains("kid") ? 1 : -3;
  let seed = el.textContent.length;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const words = el.textContent.split(/(\s+)/);
  el.textContent = "";
  words.forEach(w => {
    if (!w.trim()){ el.append(w); return; }
    const span = document.createElement("span");
    span.textContent = w;
    span.style.transform = `skewX(${slant}deg) rotate(${((rnd() - .5) * 2.6).toFixed(2)}deg) translateY(${((rnd() - .5) * 2.4).toFixed(2)}px) scale(${(.965 + rnd() * .07).toFixed(3)})`;
    span.style.opacity = (.82 + rnd() * .18).toFixed(2);
    el.appendChild(span);
  });
}
$$(".hink, .pg .hn:not(.empty)").forEach(roughen);

let handTimer = null;
if (!reduceMotion) handTimer = setInterval(() => {
  if (hdemo.dataset.mode === "hand") setHandMode("typed");
  else { setHandPage((hcur + 1) % hpages.length); setHandMode("hand"); }
}, 4000);

hbuttons.forEach(b => b.addEventListener("click", () => {
  clearInterval(handTimer);
  setHandMode(b.dataset.m);
}));
hpick.forEach(b => b.addEventListener("click", () => {
  clearInterval(handTimer);
  setHandPage(Number(b.dataset.h));
  setHandMode("hand");
}));
