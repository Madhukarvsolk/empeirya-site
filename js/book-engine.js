/* =====================================================================
   EMPEIRYA — the book engine
   ---------------------------------------------------------------------
   One engine makes every book, wherever it is shown:
     - app/index.html   the phone prototype (app/app.js adds the screens)
     - index.html       the website's "Look inside" flipbooks (js/main.js)

     1. Material: the sample books, their pictures and voices
     2. State: the book that is open and the features it uses
     3. The composer: features + material + context -> a page plan
     4. The renderer: one page of the plan -> HTML
     5. Interaction: flaps, drawers, wheels, callouts, scratch panels
     6. Voice playback

   Styles for every page are in css/book-pages.css and css/book-engine.css.
   ===================================================================== */

const _q  = s => document.querySelector(s);
const _qq = s => document.querySelectorAll(s);
const _reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Where the voice recordings live, relative to the page using the engine.
const AUDIO_BASE = window.EMPEIRYA_AUDIO || "audio/";
// Short films kept inside a book (img/film/<name>.mp4, with <name>.jpg as its still).
const FILM_BASE = window.EMPEIRYA_FILM || "img/film/";

// The art treatments (pencil, blueprint, watercolour) are SVG filters;
// the engine adds them to whatever page uses it.
document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <!-- Pencil sketch: grey tones plus traced edges, slightly wobbled, like graphite on paper. -->
  <filter id="pencil" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feColorMatrix in="SourceGraphic" type="saturate" values="0" result="g"/>
    <feConvolveMatrix in="g" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true" result="e1"/>
    <feConvolveMatrix in="g" order="3" kernelMatrix="1 1 1 1 -8 1 1 1 1" preserveAlpha="true" result="e2"/>
    <feComposite in="e1" in2="e2" operator="arithmetic" k2="1" k3="1" result="e"/>
    <feColorMatrix in="e" type="matrix" values="-6 0 0 0 1  -6 0 0 0 1  -6 0 0 0 1  0 0 0 1 0" result="lines"/>
    <feComponentTransfer in="g" result="shade"><feFuncR type="linear" slope=".45" intercept=".55"/><feFuncG type="linear" slope=".45" intercept=".55"/><feFuncB type="linear" slope=".43" intercept=".56"/></feComponentTransfer>
    <feTurbulence type="fractalNoise" baseFrequency=".03 .75" numOctaves="2" seed="7" result="t"/>
    <feColorMatrix in="t" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="t1"/>
    <feComponentTransfer in="t1" result="n"><feFuncR type="table" tableValues="0 0 .15 .9 1"/><feFuncG type="table" tableValues="0 0 .15 .9 1"/><feFuncB type="table" tableValues="0 0 .15 .9 1"/></feComponentTransfer>
    <feComposite in="shade" in2="n" operator="arithmetic" k1=".95" k2="1" k3="-.95" k4="0" result="hatched"/>
    <feBlend in="lines" in2="hatched" mode="multiply" result="drawn"/>
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="wob"/>
    <feDisplacementMap in="drawn" in2="wob" scale="1.6" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <!-- Blueprint: the drawing's edges as white lines, laid over blueprint paper by CSS. -->
  <filter id="blueprint" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feColorMatrix in="SourceGraphic" type="saturate" values="0" result="g"/>
    <feConvolveMatrix in="g" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true" result="e1"/>
    <feConvolveMatrix in="g" order="3" kernelMatrix="1 1 1 1 -8 1 1 1 1" preserveAlpha="true" result="e2"/>
    <feComposite in="e1" in2="e2" operator="arithmetic" k2="1" k3="1" result="e"/>
    <feColorMatrix in="e" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  7 0 0 0 0"/>
  </filter>
  <!-- Watercolour: soft wobbling edges, a little bleed, paler colour. -->
  <filter id="watercolour" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="2" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feGaussianBlur in="d" stdDeviation=".9" result="b"/>
    <feComponentTransfer in="b" result="w"><feFuncR type="linear" slope=".82" intercept=".17"/><feFuncG type="linear" slope=".82" intercept=".17"/><feFuncB type="linear" slope=".82" intercept=".17"/></feComponentTransfer>
    <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="11" result="grain"/>
    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 .5  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .12 0" result="paper"/>
    <feComposite in="paper" in2="w" operator="atop"/>
  </filter>
</svg>`);


/* ---------------------------------------------------------------------
   1. PLACEHOLDER MATERIAL
   In the real app this comes from the person's entries. Here it is the
   website's first-year sample, so the composer has something to lay out.
   --------------------------------------------------------------------- */
const PHOTOS = {
  hand: '<svg viewBox="0 0 200 140" role="img" aria-label="A newborn’s hand holding an adult finger"><rect width="200" height="140" fill="#F3E6DA"/><path d="M0 30 Q50 20 100 32 T200 28 M0 70 Q60 60 110 72 T200 66 M0 112 Q50 100 100 114 T200 108" stroke="#E8D5C3" stroke-width="7" fill="none"/><rect x="88" y="56" width="130" height="32" rx="16" fill="#D9A27E"/><ellipse cx="100" cy="72" rx="8" ry="11" fill="#E9C0A4"/><rect x="66" y="96" width="44" height="44" fill="#F2C4A6"/><rect x="62" y="104" width="52" height="11" rx="4" fill="#FFFFFF" stroke="#9DB4C8" stroke-width="1.5"/><rect x="80" y="107" width="16" height="5" rx="1" fill="#9DB4C8"/><ellipse cx="88" cy="90" rx="25" ry="19" fill="#F2C4A6"/><ellipse cx="66" cy="82" rx="7" ry="11" fill="#F2C4A6" stroke="#E0A887" stroke-width="1" transform="rotate(25 66 82)"/><ellipse cx="80" cy="66" rx="6" ry="10" fill="#F2C4A6" stroke="#E0A887" stroke-width="1"/><ellipse cx="91" cy="64" rx="6" ry="10.5" fill="#F2C4A6" stroke="#E0A887" stroke-width="1"/><ellipse cx="102" cy="65" rx="6" ry="10" fill="#F2C4A6" stroke="#E0A887" stroke-width="1"/><ellipse cx="112" cy="68" rx="5" ry="8.5" fill="#F2C4A6" stroke="#E0A887" stroke-width="1"/></svg>',
  clock: '<svg viewBox="0 0 200 140" role="img" aria-label="A clock at 3:12 a.m. beside a milk bottle"><rect width="200" height="140" fill="#2E3A55"/><rect x="128" y="10" width="62" height="48" rx="3" fill="#3B4A6B"/><circle cx="170" cy="28" r="10" fill="#F4E9C8"/><circle cx="176" cy="24" r="9" fill="#3B4A6B"/><circle cx="140" cy="20" r="1.3" fill="#F4E9C8"/><circle cx="152" cy="44" r="1" fill="#F4E9C8"/><rect x="0" y="112" width="200" height="28" fill="#26304A"/><circle cx="58" cy="74" r="32" fill="#F4EEDF" stroke="#C9B48E" stroke-width="3"/><circle cx="58" cy="74" r="2.5" fill="#2E3A55"/><line x1="58" y1="74" x2="76" y2="76" stroke="#2E3A55" stroke-width="3.5" stroke-linecap="round"/><line x1="58" y1="74" x2="82.7" y2="66" stroke="#2E3A55" stroke-width="2.2" stroke-linecap="round"/><rect x="128" y="70" width="30" height="46" rx="8" fill="#DCE4EC"/><rect x="128" y="88" width="30" height="28" rx="6" fill="#FFFFFF"/><rect x="132" y="60" width="22" height="12" rx="3" fill="#E9A6A6"/><ellipse cx="143" cy="55" rx="6" ry="7" fill="#F1C9A5"/></svg>',
  feet: '<svg viewBox="0 0 200 140" role="img" aria-label="Small footprints across a wooden floor"><rect width="200" height="140" fill="#EADFCB"/><path d="M0 35H200M0 70H200M0 105H200M60 0V35M150 35V70M40 70V105M120 105V140" stroke="#DCCDB2" stroke-width="2"/><use href="#foot" x="16" y="88" width="18" height="30" transform="rotate(62 25 103)"/><use href="#foot" x="46" y="66" width="18" height="30" transform="rotate(70 55 81)"/><use href="#foot" x="80" y="78" width="18" height="30" transform="rotate(62 89 93)"/><use href="#foot" x="112" y="56" width="18" height="30" transform="rotate(72 121 71)"/><rect x="152" y="58" width="28" height="28" rx="3" fill="#E9A6A6"/><rect x="160" y="66" width="12" height="12" rx="2" fill="#F7EFE2"/></svg>',
  cake: '<svg viewBox="0 0 200 140" role="img" aria-label="A small birthday cake with one candle"><rect width="200" height="140" fill="#F6E3E3"/><rect x="0" y="112" width="200" height="28" fill="#EBCFCF"/><ellipse cx="100" cy="112" rx="62" ry="8" fill="#FFFFFF"/><rect x="56" y="70" width="88" height="40" rx="6" fill="#F7EFE2"/><path d="M56 78Q66 88 76 78T96 78T116 78T136 78T144 76V70H56Z" fill="#E9A6A6"/><rect x="97" y="44" width="6" height="26" rx="2" fill="#9DB4C8"/><path d="M100 30C95 37 96 42 100 43C104 42 105 37 100 30Z" fill="#F2B544"/><circle cx="72" cy="96" r="2.5" fill="#E9A6A6"/><circle cx="100" cy="98" r="2.5" fill="#9DB4C8"/><circle cx="128" cy="96" r="2.5" fill="#E9A6A6"/></svg>'
};

// Each recording: what it's called, who speaks, and its words. The audio
// files in app/audio/ (<id>.m4a) are stand-in recordings made with macOS
// voices; the browser's speech engine is only a fallback.
const VOICES = {
  v_cry:   { label:"Your first cry",        len:"0:05", who:"Rohan", pitch:1,   seed:5,  text:"She's here. Four fifty-two in the morning, and she is so loud. Hello, Kiara." },
  v_night: { label:"The 3 a.m. lullaby",    len:"0:04", who:"Ananya", pitch:1.15, seed:9,  text:"Sleep now, little one. The moon is up, and so am I." },
  v_fever: { label:"The night of the fever", len:"0:06", who:"Rohan", pitch:1,   seed:13, text:"Thirty-nine point five. We're writing it all down. Feed at one ten, medicine at one forty." },
  v_steps: { label:"First steps", kind:"Video", film:"k_steps", note:"Month eleven. She let go of the table and took three steps into waiting hands.", len:"0:05", who:"Filmed by Rohan", pitch:1.15, seed:21, text:"Come on, come on. One, two, three! Rohan, are you filming this?" },
  v_bday:  { label:"Happy first birthday",  len:"0:09", who:"The family", pitch:1, seed:33, text:"Happy birthday, dear Kiara. Happy birthday to you!" },
  v_laugh: { label:"Her first laugh",       len:"0:04", who:"Kiara", pitch:1.7, seed:17, text:"Ha! Ha ha! Again! Again!" },
  v_dadi:  { label:"Dadi’s blessing",       len:"0:07", who:"Dadi", pitch:.9,  seed:25, text:"Kiara beta, may you always be brave, and kind, and a little bit stubborn. Like your mother." },
  v_hello: { label:"Welcome",               len:"0:05", who:"Ananya", pitch:1.15, seed:3,  text:"Hello, Kiara. This is the story of the year you taught us. Turn the page." },
  v_nana:  { label:"Nana’s blessing",       len:"0:04", who:"Nana", pitch:.8,  seed:29, text:"Little one, read every day, and never stop asking why." },
  // What Engineering Taught Me
  v_e_hello:{ label:"Start here",           len:"0:04", who:"Arjun", pitch:1, seed:7,  text:"Hi. This is everything engineering taught me. Start with the goal." },
  v_e_goal: { label:"Every semester",       len:"0:06", who:"Arjun", pitch:1, seed:11, text:"Every semester, ask yourself: what can I do today that I couldn't do six months ago?" },
  v_e_run:  { label:"The run that worked", kind:"Video", film:"e_robot", len:"0:05", who:"Filmed by Kiran", pitch:1.05, seed:13, text:"It is following the line. Do not touch it. Nobody touch it.", note:"Second year, the hostel floor, after three weeks and two burnt motor drivers: the first run that stayed on the line." },
  v_e_kiran:{ label:"The 3 a.m. fix",       len:"0:05", who:"Kiran", pitch:1.05, seed:19, text:"Remember the three a.m. fix? I still use that print statement trick. Every single week." },
  v_e_prof: { label:"Show me something you made", len:"0:04", who:"Prof. Shah", pitch:1.1, seed:23, text:"Busy is not the same as building. Show me something you made." },
  // The Company We Built
  v_c_sofia:{ label:"A no is a free lesson", len:"0:05", who:"Sofía", pitch:1.1, seed:37, text:"A no is a free lesson. Collect enough of them, and they become the plan." },
  v_c_inv:  { label:"The twelfth question", len:"0:04", who:"The twelfth investor", pitch:1, seed:41, text:"Before I say no. Who is your customer, really?" },
  // Ten Thousand Miles From Home
  v_l_liam: { label:"The first voicemail home", len:"0:08", who:"Liam", pitch:1, seed:43, text:"Hi Mum, it's me. I've landed. It's thirty degrees, and nobody here knows my name. I'm fine. I'll ring on Sunday." },
  v_l_mum:  { label:"Mum, every Sunday", len:"0:05", who:"Mum", pitch:.9, seed:47, text:"Did you eat properly? Ring on Sunday. And come home whenever you like." },
  // The Beginning of Us
  v_us_hello:{ label:"The beginning", len:"0:05", who:"Camille", pitch:1.15, seed:53, text:"This is us, at the very beginning. Don't skip the small parts." },
  v_n_taxi: { label:"From the taxi home", kind:"Video", film:"u_taxi", note:"11:40 p.m. He filmed the harbour going past the window so he would not forget which night it was.", len:"0:05", who:"Filmed by Noah", pitch:1, seed:59, text:"Okay. I'm in the taxi. I think that was the best night of my life. Don't be weird. Write it down." },
  v_c_cam:  { label:"Pay attention", len:"0:03", who:"Camille", pitch:1.15, seed:61, text:"Pay attention. You will want this later." },
  // Seven Steps and One Missing Shoe
  v_w_hello:{ label:"Start here", len:"0:06", who:"Ishita", pitch:1.15, seed:67, text:"This is our wedding. The horse sat down, the shoes went missing, and we got married anyway." },
  v_w_ajji: { label:"Ajji’s blessing", len:"0:07", who:"Ajji", pitch:.9, seed:71, text:"Ishita, Kabir. Fight about small things, never about big ones. And always eat together." },
  v_w_dada: { label:"Dadaji’s blessing", len:"0:06", who:"Dadaji", pitch:.8, seed:73, text:"Beta, I also arrived late to my own wedding. She still reminds me. Be on time for everything else." },
  v_w_kabir:{ label:"From the scooter", kind:"Video", film:"w_scooter", len:"0:05", who:"Kabir", pitch:1, seed:79, text:"The horse has sat down. I repeat, the horse has sat down. I am coming on Sameer’s scooter." },
  // Show Up Anyway
  v_h_dev:  { label:"Day one, from the changing room", len:"0:07", who:"Dev", pitch:1, seed:83, text:"Day one. Empty bar. Five squats and I am finished. I will come back on Tuesday. I think." },
  v_h_amma: { label:"Amma, every morning", len:"0:04", who:"Amma", pitch:1.1, seed:89, text:"Eat the fourth egg. Then go. You will be late for your own muscles." },
  v_h_set:  { label:"The last set, month nine", kind:"Video", film:"h_curl", len:"0:05", who:"Filmed by Imran sir", pitch:.85, seed:101, text:"Last one. Slow. Do not drop them.", note:"Month nine, the last set of the morning. Imran sir filmed it so Dev could see his own elbows." },
  v_h_imran:{ label:"Imran sir, at the door", len:"0:04", who:"Imran sir", pitch:.85, seed:97, text:"Do not look at the mirror. Look at the notebook. Same time tomorrow." },
  v_e_hack: { label:"Second place!",        len:"0:04", who:"The team", pitch:1.1, seed:31, text:"Second place! Second place! And they want to talk to us about an internship!" }
};

// The small picture on each sound-panel button: a face or a moment
// instead of a number.
const PICS = {
  v_cry:{ photo:"hand" }, v_night:{ photo:"clock" }, v_steps:{ photo:"feet" }, v_bday:{ photo:"cake" },
  v_fever:{ text:"39°", bg:"#B3261E" }, v_laugh:{ heart:true, bg:"#D9A0A8" },
  v_dadi:{ text:"D", bg:"#8E4B52" }, v_nana:{ text:"N", bg:"#3C4F5C" }, v_hello:{ heart:true, bg:"#C9A45C" },
  v_c_sofia:{ text:"S", bg:"#2B2E33" }, v_c_inv:{ text:"?", bg:"#B3261E" }, v_l_liam:{ photo:"suitcase" }, v_l_mum:{ text:"M", bg:"#2F4A5C" },
  v_us_hello:{ heart:true, bg:"#8E3B52" }, v_n_taxi:{ text:"N", bg:"#3C4F5C" }, v_c_cam:{ text:"C", bg:"#C26A6A" },
  v_e_hello:{ text:"M", bg:"#4E5A32" }, v_e_goal:{ photo:"robot" }, v_e_run:{ photo:"robot" }, v_e_kiran:{ text:"K", bg:"#14A39B" }, v_e_prof:{ text:"S", bg:"#3C4F5C" }, v_e_hack:{ photo:"hack4" },
  v_w_hello:{ photo:"c_wedding" }, v_w_ajji:{ text:"A", bg:"#8E3B52" }, v_w_dada:{ text:"D", bg:"#3C4F5C" }, v_w_kabir:{ photo:"scooter" },
  v_h_dev:{ photo:"h_bar" }, v_h_amma:{ text:"A", bg:"#B3541E" }, v_h_imran:{ text:"I", bg:"#2B2E33" }, v_h_set:{ photo:"h_bench" }
};
function picEl(id){
  const pc = PICS[id] || { text:"♪", bg:"#5E6050" };
  if (pc.photo) return pictureOf(pc.photo).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
  return `<span class="pic-t" style="background:${pc.bg}">${pc.heart ? '<svg><use href="#heart"/></svg>' : pc.text}</span>`;
}
// Small pictures printed on the flaps that open to the next layer.
const ICONS = {
  head:  '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M52 12C33 12 20 25 20 43c0 10 4 17 9 22v23h31V78h9c5 0 8-3 8-8V60l7-3-7-12C77 26 67 12 52 12z"/><circle cx="54" cy="40" r="9" fill="none" stroke="#1B2350" stroke-width="4" stroke-dasharray="4 4"/></svg>',
  heart: '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#heart"/></svg>',
  cross: '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M40 16h20v24h24v20H60v24H40V60H16V40h24z"/></svg>'
};
const ART = {
  notebook: '<svg viewBox="0 0 200 140" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A small notebook with Fever log written on it"><rect width="200" height="140" fill="#1B2350"/><circle cx="30" cy="24" r="1.4" fill="#FFF7E8"/><circle cx="170" cy="112" r="1.2" fill="#FFF7E8"/><circle cx="160" cy="20" r="1" fill="#FFF7E8"/><rect x="58" y="16" width="86" height="110" rx="5" fill="#FFF7E8" transform="rotate(-4 100 70)"/><rect x="58" y="16" width="14" height="110" rx="3" fill="#E2533B" transform="rotate(-4 100 70)"/><g transform="rotate(-4 100 70)" stroke="#C9CFE8" stroke-width="2"><path d="M80 52h54M80 64h54M80 76h54M80 88h54M80 100h40"/></g><text x="106" y="40" transform="rotate(-4 100 70)" text-anchor="middle" font-family="Caveat, cursive" font-size="17" fill="#1B2350">Fever log</text></svg>'
};
const PANEL_POS = { right:"down the right edge", left:"down the left edge", bottom:"along the bottom edge", inside:"hidden inside the back cover" };

const KIARA_CHAPTERS = [
  { num:"0",   when:"Month 0",    title:"The day you arrived", sub:"Nobody hands you a manual", photo:"hand", cap:"4:52 a.m. · 2.9 kg · holding on already", voice:"v_cry", tone:"sun",
    behind:"Rohan took this with shaking hands. Just out of the frame: Dadi, already on the phone telling the whole family.",
    story:[["What happened","Kiara arrived at 4:52 in the morning after nineteen hours of labour, much louder than anyone expected."],["What I felt","Love, yes. And terror. The nurse showed me how to hold her head, then left the room. I didn’t move for an hour."]],
    lesson:"You don’t need to know everything on day one. You only need to show up for the next feed." },
  { num:"1–3", when:"Months 1–3", title:"The nights", sub:"Sleeping in two-hour pieces", photo:"clock", cap:"3:12 a.m., again", voice:"v_night", tone:"night",
    inside:{ title:"Inside a 3 a.m. feed", kind:"mind", lid:{ photo:"clock", label:"Lift" }, layers:[
      { h:"What you could see", t:"A quiet room. A warm bottle. A mother who looked calm.", lid:{ icon:"head", label:"Open my head" } },
      { h:"What I was thinking", t:"Is she breathing? Is she eating enough? Did I wash the bottle? Is this normal?", lid:{ icon:"heart", label:"Underneath" } },
      { h:"What I felt, underneath it all", t:"That I would do this a thousand more times. And I did." } ] },
    story:[["What happened","For eleven weeks we slept in two-hour pieces. I cried in the bathroom more than once, then went back in."],["What we tried","Rohan took the 2 a.m. feed. Everything changed that week."]],
    lesson:"Ask for help before you’re desperate." },
  { num:"8",   when:"Month 8",    title:"The fever", sub:"Two in the morning", photo:null, cap:"", voice:"v_fever", tone:"berry",
    scene:{ art:"drive", said:"We drove to the hospital in our night clothes, the thermometer still in my hand.", by:"Ananya" },
    inside:{ title:"Open the notebook", kind:"record", lid:{ photo:"write", label:"Pull" }, layers:[
      { h:"What we wrote down", t:"01:10 feed, 90 ml · 01:40 paracetamol · 02:05 39.5° · 02:20 left for the hospital", mono:true, lid:{ icon:"cross", label:"The doctor" } },
      { h:"What the doctor said", t:"“These notes are the most useful thing you brought.”", lid:{ icon:"heart", label:"What it taught us" } },
      { h:"What it taught us", t:"Write things down. In a panic, your notes remember what you can’t." } ] },
    story:[["What happened","103°F at two in the morning. We drove to the hospital in our night clothes."],["What we tried","We had written down every feed and every temperature with the time. The doctor said it was the most useful thing we brought."]],
    lesson:"Write things down. In a panic, your notes remember what you can’t." },
  { num:"11",  when:"Month 11",   title:"First steps", sub:"Three of them, then the sofa", photo:"feet", cap:"Three steps, then straight into the sofa", voice:"v_steps", tone:"teal",
    behind:"Ananya dusted Kiara’s feet with talc so the floor would remember the exact path. It took an hour to clean.",
    story:[["What happened","She let go of the table, took three steps and fell into my arms."],["What I felt","Eleven months of tired nights, and this was the payoff."]],
    lesson:"She doesn’t need a perfect parent. She needs the same tired one, again and again." },
  { num:"12",  when:"Month 12",   title:"One year", sub:"And a letter for later", photo:"cake", cap:"Day 365", voice:"v_bday", tone:"pink",
    comic:{ title:"The party", layout:"grid", panels:[
      { art:"crowd", wide:true, cap:"10 a.m. The house fills up.", say:"Happy birthday, Kiara!" },
      { art:"gifts", cap:"Dadi brings three boxes. Kiara only wants the ribbon." },
      { art:"cakec", cap:"Cake. Both hands. No regrets." },
      { art:"dog",   cap:"Bruno takes the balloon.", say:"Bruno, NO!" },
      { art:"sleep", cap:"Asleep before the candle is out." } ] },
    behind:"Out of the frame: eleven relatives, one very excited dog, and Kiara with both hands already in the icing.",
    story:[["What happened","A small cake, one candle, and the whole family singing slightly off-key."]],
    lesson:"The year went slowly and then all at once. Write it down while it’s still slow." }
];


// Scene drawings: comic panels, drawings from memory and the engineering
// book's photos. In the real app these are generated from the person's
// photos and words; here they are simple flat drawings with ink outlines,
// so the colour / black-and-white / pencil treatments can be compared.
const INK = 'stroke="#22223A" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
function person(x, y, shirt, o = {}){
  const s = o.s || 1, skin = o.skin || "#D9A27E", hair = o.hair || "#2B2118";
  const arms = o.arms === "up" ? `<path d="M-12 -20L-24 -42M12 -20L24 -42" fill="none" ${INK}/>`
             : o.arms === "head" ? `<path d="M-12 -22L-17 -46M12 -22L17 -46" fill="none" ${INK}/>` : "";
  const mouth = o.sad ? '<path d="M-4 -34q4 -3 8 0" fill="none" stroke="#22223A" stroke-width="1.2"/>'
              : o.open ? '<ellipse cy="-35" rx="3" ry="2.4" fill="#22223A"/>'
              : '<path d="M-4 -36q4 3 8 0" fill="none" stroke="#22223A" stroke-width="1.2"/>';
  return `<g transform="translate(${x} ${y}) scale(${s})">${arms}<path d="M-15 0v-20a15 15 0 0 1 30 0V0z" fill="${shirt}" ${INK}/><circle cy="-40" r="10" fill="${skin}" ${INK}/><path d="M-10.5 -41a10.5 10.5 0 0 1 21 0c-5 -4 -15 -5 -21 0z" fill="${hair}" ${INK}/><circle cx="-3.5" cy="-39.5" r="1.1" fill="#22223A"/><circle cx="3.5" cy="-39.5" r="1.1" fill="#22223A"/>${mouth}</g>`;
}
const scene = (label, body) => `<svg viewBox="0 0 200 140" role="img" aria-label="${label}">${body}</svg>`;
const stars = '<g fill="#FFF7E8"><circle cx="20" cy="18" r="1.3"/><circle cx="58" cy="10" r="1"/><circle cx="96" cy="24" r="1.2"/><circle cx="132" cy="12" r="1"/><circle cx="74" cy="40" r=".9"/></g>';
Object.assign(ART, {
  crowd: scene("Family crowding into a room with balloons and bunting",
    `<rect width="200" height="140" fill="#FFE7B0"/><rect y="112" width="200" height="28" fill="#E8C48A"/><path d="M0 12Q100 34 200 12" fill="none" stroke="#22223A" stroke-width="1.2"/><path d="M20 16l7 12 7-10zM56 22l7 12 7-11zM93 24l7 12 7-12zM130 23l7 12 7-11zM166 18l7 12 7-10z" fill="#E2533B" ${INK}/><path d="M184 62v50M14 66v46" stroke="#22223A" stroke-width="1"/><ellipse cx="184" cy="52" rx="10" ry="12" fill="#5BB5E0" ${INK}/><ellipse cx="14" cy="56" rx="10" ry="12" fill="#FFC845" ${INK}/>${person(44, 122, "#E2533B", { arms:"up", open:1 })}${person(80, 122, "#14A39B", { hair:"#5A3A22" })}${person(118, 122, "#7C5CFF", { arms:"up", open:1, skin:"#C68B65" })}${person(156, 122, "#FFAE57", { hair:"#9A9A9A" })}`),
  gifts: scene("Three wrapped gift boxes and a baby reaching for the ribbon",
    `<rect width="200" height="140" fill="#F6E3E3"/><rect y="112" width="200" height="28" fill="#EBCFCF"/><rect x="40" y="72" width="50" height="40" fill="#5BB5E0" ${INK}/><rect x="61" y="72" width="8" height="40" fill="#FFF7E8" ${INK}/><rect x="88" y="84" width="36" height="28" fill="#FFC845" ${INK}/><rect x="102" y="84" width="7" height="28" fill="#E2533B" ${INK}/><rect x="52" y="46" width="30" height="26" fill="#E2533B" ${INK}/><rect x="64" y="46" width="6" height="26" fill="#FFC845" ${INK}/><path d="M67 46c-8-10-16-4-8 0M67 46c8-10 16-4 8 0" fill="none" ${INK}/><path d="M70 46C100 30 130 96 150 92" fill="none" stroke="#E2533B" stroke-width="3"/>${person(160, 122, "#FFAE57", { s:.75, arms:"up", open:1 })}`),
  dog: scene("A dog running off with a red balloon",
    `<rect width="200" height="140" fill="#DDEFF6"/><rect y="108" width="200" height="32" fill="#BFDCEA"/><path d="M58 92q-16-10-12-24" fill="none" ${INK}/><rect x="66" y="96" width="7" height="18" fill="#A0713F" ${INK}/><rect x="104" y="96" width="7" height="18" fill="#A0713F" ${INK}/><ellipse cx="88" cy="94" rx="32" ry="14" fill="#A0713F" ${INK}/><circle cx="124" cy="80" r="13" fill="#A0713F" ${INK}/><ellipse cx="118" cy="74" rx="5" ry="9" fill="#6E4A26" ${INK} transform="rotate(25 118 74)"/><circle cx="128" cy="78" r="1.6" fill="#22223A"/><circle cx="137" cy="83" r="2.4" fill="#22223A"/><path d="M134 86C150 70 150 50 160 36" fill="none" stroke="#22223A" stroke-width="1"/><ellipse cx="160" cy="24" rx="11" ry="13" fill="#E2533B" ${INK}/><path d="M157 37l3 3 3-3z" fill="#E2533B" ${INK}/>`),
  sleep: scene("A baby asleep in a cot under the moon",
    `<rect width="200" height="140" fill="#1B2350"/>${stars}<circle cx="170" cy="26" r="12" fill="#FFE7B0"/><circle cx="176" cy="22" r="10" fill="#1B2350"/><path d="M26 64h148M26 120h148" stroke="#FFE7B0" stroke-width="3"/><path d="M38 64v56M58 64v56M140 64v56M160 64v56" stroke="#FFE7B0" stroke-width="2"/><ellipse cx="74" cy="96" rx="24" ry="10" fill="#FFF7E8" ${INK}/><circle cx="74" cy="88" r="12" fill="#F2C4A6" ${INK}/><path d="M67 88q3 2 6 0M77 88q3 2 6 0" fill="none" stroke="#22223A" stroke-width="1.2"/><path d="M84 92Q120 76 152 92V112H84Z" fill="#FF8FB1" ${INK}/><text x="104" y="58" font-family="Fredoka, sans-serif" font-size="14" font-weight="700" fill="#FFC845">z z z</text>`),
  drive: scene("A car driving through the night towards a hospital",
    `<rect width="200" height="140" fill="#1B2350"/>${stars}<circle cx="40" cy="30" r="10" fill="#FFE7B0"/><rect y="104" width="200" height="36" fill="#2E3A5E"/><path d="M0 122h200" stroke="#FFE7B0" stroke-width="2" stroke-dasharray="12 10"/><rect x="132" y="38" width="58" height="68" fill="#DDE3F0" ${INK}/><rect x="152" y="46" width="18" height="18" fill="#E2533B"/><rect x="158" y="49" width="6" height="12" fill="#fff"/><rect x="155" y="52" width="12" height="6" fill="#fff"/><g fill="#FFC845"><rect x="138" y="72" width="8" height="8"/><rect x="176" y="72" width="8" height="8"/><rect x="138" y="88" width="8" height="8"/></g><path d="M112 90L146 80V108Z" fill="#FFE7B0" opacity=".45"/><path d="M22 104V90q0-6 6-7l14-2 10-12h32l12 12 14 2q4 1 4 7v14z" fill="#E2533B" ${INK}/><path d="M56 72h26l9 10H52z" fill="#9FC3E6" ${INK}/><circle cx="44" cy="105" r="8" fill="#22223A"/><circle cx="96" cy="105" r="8" fill="#22223A"/>`),
  robot: scene("A small line-following robot on a workbench",
    `<rect width="200" height="140" fill="#E9E4D8"/><rect y="86" width="200" height="54" fill="#C9B48E"/><path d="M6 124Q70 94 118 114T200 102" fill="none" stroke="#22223A" stroke-width="7"/><rect x="66" y="70" width="64" height="30" rx="4" fill="#14A39B" ${INK}/><rect x="74" y="60" width="34" height="12" fill="#F4F1E8" ${INK}/><path d="M80 60c0-10 18-12 22-2M90 60c2-8 14-6 14 2" fill="none" stroke="#E2533B" stroke-width="1.6"/><path d="M110 70c6-8 14-6 16 0" fill="none" stroke="#FFC845" stroke-width="1.6"/><circle cx="118" cy="66" r="3" fill="#E2533B" ${INK}/><circle cx="72" cy="102" r="9" fill="#22223A"/><circle cx="124" cy="102" r="9" fill="#22223A"/><rect x="128" y="94" width="16" height="6" fill="#3C4F5C" ${INK}/>`),
  hack1: scene("Three friends at a long table with laptops, a clock at six",
    `<rect width="200" height="140" fill="#E8EEF7"/><circle cx="174" cy="24" r="12" fill="#fff" ${INK}/><path d="M174 24v8M174 24v-8" stroke="#22223A" stroke-width="1.6"/>${person(50, 100, "#14A39B")}${person(100, 100, "#E2533B", { arms:"up", open:1 })}${person(150, 100, "#7C5CFF", { hair:"#5A3A22" })}<g fill="#B8C2D6" ${INK}><rect x="38" y="78" width="26" height="18"/><rect x="88" y="78" width="26" height="18"/><rect x="138" y="78" width="26" height="18"/></g><rect x="8" y="96" width="184" height="44" fill="#C9B48E" ${INK}/>`),
  hack2: scene("A laptop screen showing ERROR and two worried friends",
    `<rect width="200" height="140" fill="#2B2E44"/><rect x="52" y="18" width="96" height="62" rx="3" fill="#E2533B" ${INK}/><text x="100" y="56" text-anchor="middle" font-family="monospace" font-weight="700" font-size="16" fill="#fff">ERROR</text><path d="M40 80h120l8 12H32z" fill="#B8C2D6" ${INK}/>${person(26, 140, "#7C5CFF", { sad:1, s:.9 })}${person(176, 140, "#14A39B", { arms:"head", sad:1, s:.9 })}`),
  hack3: scene("A glass of chai beside a laptop at 3 a.m. with code on the screen",
    `<rect width="200" height="140" fill="#3B2F2A"/><rect x="84" y="24" width="96" height="62" rx="3" fill="#10151F" ${INK}/><g fill="#5BE08A"><rect x="92" y="34" width="40" height="4"/><rect x="100" y="44" width="54" height="4"/><rect x="100" y="54" width="30" height="4"/></g><text x="92" y="76" font-family="monospace" font-size="9" fill="#FFC845">print("here")</text><path d="M72 86h120l8 12H64z" fill="#B8C2D6" ${INK}/><path d="M24 64h34l-4 50H28z" fill="#C77B30" ${INK}/><path d="M24 64h34" stroke="#F4E3C9" stroke-width="4"/><path d="M34 56q-4-8 0-14M44 56q-4-8 0-14" fill="none" stroke="#F4E3C9" stroke-width="1.6"/><text x="160" y="118" text-anchor="middle" font-family="monospace" font-size="12" fill="#F4E3C9">3:00</text>`),
  hack4: scene("Friends cheering beside a second-place trophy",
    `<rect width="200" height="140" fill="#FFC845"/><path d="M100 60L0 0M100 60L60 0M100 60L140 0M100 60L200 0M100 60L0 80M100 60L200 80" stroke="#FFE08A" stroke-width="10"/><rect y="108" width="200" height="32" fill="#E2533B" ${INK}/><path d="M80 30h40v14q0 22-20 26q-20-4-20-26z" fill="#F4D06F" ${INK}/><path d="M80 36q-12 0-10 12q2 8 12 8M120 36q12 0 10 12q-2 8-12 8" fill="none" ${INK}/><rect x="94" y="70" width="12" height="14" fill="#F4D06F" ${INK}/><rect x="84" y="84" width="32" height="10" fill="#8C6F56" ${INK}/><text x="100" y="52" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="14" fill="#1B2350">2nd</text>${person(40, 116, "#14A39B", { arms:"up", open:1 })}${person(160, 116, "#7C5CFF", { arms:"up", open:1, hair:"#5A3A22" })}`),
  hack5: scene("Three old friends at a café table, years later",
    `<rect width="200" height="140" fill="#F4E3C9"/><path d="M0 18Q100 34 200 18" fill="none" stroke="#22223A" stroke-width="1"/><g fill="#FFC845"><circle cx="30" cy="23" r="3"/><circle cx="70" cy="28" r="3"/><circle cx="110" cy="29" r="3"/><circle cx="150" cy="26" r="3"/><circle cx="185" cy="21" r="3"/></g>${person(50, 104, "#14A39B", { hair:"#8A8A8A" })}${person(100, 104, "#E2533B")}${person(150, 104, "#7C5CFF", { hair:"#5A3A22" })}<rect x="20" y="100" width="160" height="10" fill="#8C6F56" ${INK}/><path d="M40 110v30M160 110v30" ${INK}/><g fill="#FFF7E8" ${INK}><rect x="62" y="88" width="10" height="12"/><rect x="112" y="88" width="10" height="12"/><rect x="136" y="88" width="10" height="12"/></g>`),
  room: scene("A hostel room at 2 a.m., a game on the laptop and a phone glowing",
    `<rect width="200" height="140" fill="#2E3A55"/><rect x="142" y="12" width="46" height="36" fill="#1B2350" ${INK}/><path d="M165 12v36M142 30h46" stroke="#22223A" stroke-width="1.4"/><circle cx="154" cy="22" r="5" fill="#FFE7B0"/><rect x="146" y="62" width="40" height="18" fill="#10151F" ${INK}/><text x="166" y="76" text-anchor="middle" font-family="monospace" font-size="12" fill="#E2533B">2:00</text><path d="M44 64L84 58 88 84 48 90z" fill="#FFE7B0" opacity=".25"/><rect x="8" y="88" width="118" height="30" fill="#8E9CC4" ${INK}/><rect x="12" y="78" width="30" height="12" rx="4" fill="#FFF7E8" ${INK}/><rect x="46" y="62" width="38" height="24" fill="#9FE3FF" ${INK}/><path d="M42 86h46l4 4H38z" fill="#B8C2D6" ${INK}/><rect x="96" y="76" width="10" height="16" rx="2" fill="#FFE7B0" ${INK}/><g ${INK}><rect x="144" y="112" width="40" height="8" fill="#E2533B"/><rect x="148" y="104" width="34" height="8" fill="#14A39B"/><rect x="146" y="96" width="36" height="8" fill="#FFC845"/></g>`),
  interview: scene("An interview: two interviewers across a desk from a candidate in a blazer",
    `<rect width="200" height="140" fill="#EDE7DA"/><rect x="0" y="0" width="200" height="16" fill="#D9D0BE"/>${person(42, 92, "#3C4F5C", { hair:"#8A8A8A" })}${person(78, 92, "#2B2E33")}${person(152, 92, "#1B2350", { skin:"#C68B65" })}<path d="M150 72l2 4 2-4 0 14-2 3-2-3z" fill="#E2533B"/><rect x="14" y="90" width="172" height="12" fill="#8C6F56" ${INK}/><path d="M24 102v38M176 102v38" ${INK}/><rect x="56" y="84" width="22" height="6" fill="#fff" ${INK}/>`),
  grad: scene("Graduates throwing their caps in the air",
    `<rect width="200" height="140" fill="#BFE0F2"/><rect y="112" width="200" height="28" fill="#8CC084"/><g fill="#1B2350" ${INK}><path d="M34 26l12-6 12 6-12 6z"/><path d="M90 14l12-6 12 6-12 6z"/><path d="M146 24l12-6 12 6-12 6z"/><path d="M118 40l10-5 10 5-10 5z"/></g><path d="M58 26v8M114 14v8" stroke="#FFC845" stroke-width="1.4"/>${person(50, 124, "#1B2350", { arms:"up", open:1 })}${person(100, 124, "#1B2350", { arms:"up", open:1, skin:"#C68B65" })}${person(150, 124, "#1B2350", { arms:"up", open:1, hair:"#5A3A22" })}`)
});
// Any picture by name: a placeholder photo or a drawing.
// Each copy of a drawing gets its own ids: the same picture can appear on
// several pages (and hidden screens), and shared ids would break its
// gradients and masks.
let _uid = 0;
function uniq(svg){
  if (!svg || svg.indexOf('id="') < 0) return svg;
  const n = ++_uid, ids = [...svg.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
  ids.forEach(id => { svg = svg.split(`id="${id}"`).join(`id="${id}_${n}"`).split(`url(#${id})`).join(`url(#${id}_${n})`); });
  return svg;
}
// Pictures kept as image files (img/photos/<name>.jpg): photographs, comic
// panels, pencil sketches and watercolours. Each is wrapped in an <svg> so
// every page that lays out a drawing lays these out the same way.
// [width, height, background behind it, what it shows]
const IMG_BASE = window.EMPEIRYA_IMG || "img/photos/";

/* Back covers. Each kind of book closes in its own way: a letter, a list of
   lessons, a few numbers, a postcard, one line, seven promises. The maker's
   mark sits small in the bottom corner. */
const BACKS = {
  baby:       { img:"bk_baby",   top:"A first year, kept", tag:"You will not remember this year.", sub:"That is why we wrote it down.", bill:["365 days", "1,100 night feeds", "four teeth", "three first steps", "one first laugh", "written by Mumma and Papa"] },
  engineering:{ img:"bk_grad",   top:"Four years, four lessons", tag:"Busy is not the same as building.", sub:"What I would tell my first-year self.", bill:["A goal you stop looking at is a goal you lose", "Pick friends who are building something", "Ask the question, everyone else is wondering too"] },
  business:   { img:"bk_garage", top:"Five years, told honestly", tag:"Eleven nos. One yes.", sub:"We are still building it.", bill:["11 investors said no", "one stranger paid us", "the first sale was ₹2,400", "two laptops", "one folding table", "Mamá’s empanadas"] },
  migration:  { img:"bk_wing",   top:"Dublin to Melbourne, one way", tag:"Nobody here knows my name yet.", sub:"Mum, I landed. I will ring on Sunday.", bill:["Two flights", "one bench", "two sunrises", "twenty-three kilos", "the 86 tram", "one first winter"] },
  love:       { img:"bk_coffee", top:"One first date, kept", tag:"We only meant to stay for one coffee.", sub:"To be continued.", bill:["One evening", "one harbour", "one napkin with a drawing on it", "two people who did not go home"] },
  wedding:    { img:"bk_steps",  top:"Three days in December", tag:"Seven steps.", sub:"And one shoe, still not returned.", bill:["Food on the table", "strength for the hard days", "enough, and gratitude for it", "joy in small things", "a home with room in it", "every season together", "friendship, first and last"] },
  habit:      { img:"bk_habit",  top:"One year, one line a day", tag:"Did not want to go. Went.", sub:"That is the whole method.", bill:["365 lines in a notebook", "one empty bar", "four eggs a day", "two weeks lost to a fever", "five weeks of nothing", "one new boy at the door"] }
};
function backCover(){
  const m = BOOK.meta || {};
  const b = BACKS[BOOK.genre] || { top:"", tag:m.about || "", sub:"", bill:[m.by || ""] };
  const pic = b.img ? ` style="background-image:url('${IMG_BASE}${b.img}.jpg')"` : "";
  return `<div class="backcover full poster${b.img ? " pic" : ""}"${pic}>
    <p class="bp-top">${esc(b.top)}</p>
    <section><h6>${esc(b.tag)}</h6>${b.sub ? `<p class="bp-sub">${esc(b.sub)}</p>` : ""}</section>
    <p class="bp-bill">${b.bill.map(t => `<span>${esc(t)}</span>`).join("")}</p>
    <footer><span><i role="img" aria-label="Empeirya"></i></span></footer></div>`;
}

const RASTER = {
  // photographs
  hand:[1400,788,"#E9DCCB","A newborn’s hand holding a parent’s finger"], clock:[1400,788,"#1A2238","A bedside clock and a milk bottle in a dark room"],
  feet:[1400,788,"#C99A63","A baby’s first steps across a wooden floor"], cake:[1400,788,"#5A3A2A","A one-year-old reaching for her birthday cake"],
  interview:[1400,788,"#EFE8DA","A pencil sketch of a first job interview: a candidate facing two interviewers across a desk"],
  robot:[1400,788,"#4A3A2C","A small line-follower robot on a hostel desk"], grad:[1400,788,"#7E9A6A","A graduate between his parents on convocation day"],
  garage:[1400,788,"#6B6A63","Two founders at a folding table in a garage"], firstsale:[1400,788,"#3A3A40","A small team celebrating in a garage"],
  suitcase:[1400,788,"#7A6A58","A suitcase standing on a bathroom scale in a hallway"],
  haldi:[1400,788,"#D9A23A","A bride laughing, covered in turmeric, at her haldi"], mehndi:[1400,788,"#B8475A","A bride’s hands covered in mehndi"],
  pheras:[1400,788,"#7A2A1E","A bride and groom walking around the fire"], vidaai:[1400,788,"#8A7A78","A bride hugging her father as she leaves"],
  shoes:[1400,788,"#B98A5A","Cousins running off with the groom’s shoes"],
  c_kiara:[1000,1414,"#E8DDD2","Two new parents looking down at their newborn"],
  c_eng:[1000,1414,"#8A7A66","A student on stone steps, holding a small robot"], c_miles:[1000,1414,"#3A4A66","A man with a suitcase at an airport window at sunrise"],
  c_us:[1000,1414,"#2A1E1A","Two people laughing at a candlelit table by a window"], c_wedding:[1000,1414,"#7A3A1E","A bride and groom laughing under marigolds"],
  write:[1400,788,"#5A4632","A handwritten notebook, photographed with a phone"],
  // pencil sketches
  drive:[1400,788,"#EDE6D8","Pencil sketch: a night drive to the hospital"], room:[1400,788,"#EDE6D8","Pencil sketch: a hostel room at two in the morning"],
  cafe:[1400,788,"#EDE6D8","Pencil sketch: a first meeting at a café, the parents watching"],
  // watercolours
  tram:[1400,788,"#3A4A66","Watercolour: waiting alone at a tram stop at dusk"], train:[1400,788,"#D98A6A","Watercolour: two people by a train window at sunset"],
  harbour:[1400,788,"#2A2F52","Watercolour: a harbour at night, a couple walking past the lamps"],
  // comic panels
  crowd:[1400,788,"#E8C27A","Comic: the house fills up with family"], hack1:[1400,788,"#888888","Comic: six students set up for a hackathon"],
  garagec:[1400,788,"#D9A23A","Comic: four founders in the garage doorway"],
  gifts:[760,760,"#E8C27A","Comic: Dadi with three boxes, the baby with the ribbon"], cakec:[760,760,"#E8C9A8","Comic: both hands in the cake"],
  dog:[760,760,"#C98A4A","Comic: the dog runs off with the balloon"], sleep:[760,760,"#3A4A66","Comic: asleep on Papa’s shoulder"],
  hack2:[760,760,"#888888","Comic: the demo crashes at midnight"], hack3:[760,760,"#444444","Comic: fixing it at 3 a.m. with chai"],
  hack4:[760,760,"#999999","Comic: second place, arms in the air"], hack5:[760,760,"#777777","Comic: the same friends, ten years on"],
  smoke:[760,760,"#D9A23A","Comic: the laptop dies in a cloud of smoke"], mama:[760,760,"#2A3A5A","Comic: Mamá arrives with empanadas"],
  argue:[760,760,"#3A4A5A","Comic: arguing at the whiteboard"], demo:[760,760,"#D9A23A","Comic: the first demo, to empty chairs"],
  salec:[760,760,"#2A6A9A","Comic: a notification lights up the phone"], who:[760,760,"#2A3A6A","Comic: the team squints at one laptop"],
  taped:[760,760,"#C9A46A","Comic: the receipt taped to the wall"], pizza:[760,760,"#2A3A5A","Comic: one pizza, four forks"],
  horse:[760,760,"#D9A23A","Comic: the wedding horse sits down in the street"], band:[760,760,"#C98A7A","Comic: the band marches down the wrong lane"],
  scooter:[760,760,"#D9A23A","Comic: the groom arrives on a scooter"], nagin:[760,760,"#B8324A","Comic: an uncle does the snake dance"],
  cooker:[760,760,"#D9C9A8","Comic: the pressure cooker smokes"], blanket:[760,760,"#2A3A6A","Comic: a tug of war over the blanket"],
  relatives:[760,760,"#C96A4A","Comic: hiding behind the sofa from the relatives"], sofa:[760,760,"#C96A4A","Comic: asleep on the sofa under the garlands"],
  // Show Up Anyway
  h_bar:[1400,788,"#2A2F38","An empty barbell on a squat rack in a small gym at dawn"], h_notebook:[1400,788,"#3A3F48","A worn dark blue notebook, thick with a year of use, closed on a gym bench with a pen on top"],
  c_habit:[1000,1414,"#1E2A3A","A thin young man at the door of a small gym before sunrise, seen from behind"],
  h_bench:[1400,788,"#EDE6D8","Pencil sketch: sitting alone on a gym bench with a towel over his head"],
  h_alarm:[1400,788,"#2A3A5A","Comic: a hand comes out of the blanket to stop the alarm"], h_stairs:[760,760,"#D9C9A8","Comic: coming down the stairs sideways"],
  h_eggs:[760,760,"#E8C27A","Comic: Amma adds a fourth egg"], h_form:[760,760,"#888888","Comic: the trainer, arms folded, beside the empty bar while Dev points at one small plate"],
  h_went:[760,760,"#3A4A66","Comic: asleep in his gym clothes, the notebook beside him"]
};
const rasterSvg = k => { const [w, h, bg, alt] = RASTER[k];
  return `<svg class="ras" viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt}"><rect width="${w}" height="${h}" fill="${bg}"/><image href="${IMG_BASE}${k}.jpg" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/></svg>`; };
const pictureOf = k => RASTER[k] ? rasterSvg(k) : uniq(PHOTOS[k] || ART[k]);

const ENG_CHAPTERS = [
  { num:"I", when:"Years 1–4", title:"The goal I nearly lost", sub:"Skills", photo:"robot", cap:"Second year · the line-follower that finally followed the line", voice:"v_e_run", tone:"sun",
    behind:"Built from a ₹600 kit and parts from the scrap room. It took three weeks and two burnt motor drivers.",
    story:[["What happened","Engineering gives you four years and a hundred reasons to spend them on something else: marks for their own sake, trends, whatever everyone around you is doing."],["What I tried","I kept coming back to one question: what can I build that a real company would need?"]],
    lesson:"Never divert from the goal. Use the four years to build real industry skills." },
  { num:"II", when:"Year 2", title:"Friends with a vision", sub:"People", photo:null, voice:"v_e_kiran", tone:"teal",
    comic:{ title:"36 hours in Hall B", layout:"splash", voice:"v_e_hack", panels:[
      { art:"hack1", wide:true, cap:"Friday, 6 p.m. Six of us, one idea, no sleep planned.", say:"We build it tonight." },
      { art:"hack2", cap:"Midnight. The demo crashes.", say:"It worked an hour ago!" },
      { art:"hack3", cap:"3 a.m. Kiran fixes it with chai and one print statement." },
      { art:"hack4", cap:"Sunday. Second place, and an internship offer." },
      { art:"hack5", cap:"Ten years on, we still meet every December." } ] },
    story:[["What happened","In second year I found five people who wanted to build things, not just pass exams. We entered every hackathon we could find."],["What I felt","For the first time, the work felt like ours."]],
    lesson:"Build a network of good friends who have a vision and actually work for it." },
  { num:"III", when:"Year 3", title:"Busy is not the same as building", sub:"Distractions", photo:null, voice:"v_e_prof", tone:"night",
    scene:{ art:"room", said:"Two in the morning: a game on the laptop, reels on the phone, and an assignment due at nine.", by:"Arjun" },
    story:[["What happened","Third year was the year of almost. Almost started the project, almost applied, almost finished the course."],["What changed it","Prof. Shah handed back my assignment with one line on it: show me something you made."]],
    lesson:"Busy is not the same as building." },
  { num:"IV", when:"Final year", title:"What I’d tell my first-year self", sub:"Hindsight", photo:"grad", cap:"Convocation · four years in one photo", voice:null, tone:"pink",
    inside:{ title:"Inside my first interview", kind:"mind", points:[[17, 30], [64, 30], [87, 34]], lid:{ art:"interview", label:"Lift" }, layers:[
      { h:"What they could see", t:"A calm candidate in a borrowed blazer, answering clearly.", lid:{ icon:"head", label:"Open my head" } },
      { h:"What I was thinking", t:"Don’t say “I don’t know”. Was that the right complexity? Is my résumé printed straight?", lid:{ icon:"heart", label:"Underneath" } },
      { h:"What I felt, underneath it all", t:"For the first time, that four years had actually added up to something." } ] },
    story:[["What I’d do differently","Start building real things in the first year, not the last one."],["If you’re starting now","Every semester, ask yourself: what can I do today that I couldn’t do six months ago?"]],
    lesson:"There’s less time than you think, and it’s enough if you start now." }
];

// More drawings for the other sample books.
const scene2 = (w, h, label, body) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
Object.assign(ART, {
  garage: scene("Four founders around a folding table in a garage",
    `<rect width="200" height="140" fill="#D9D4C7"/><g stroke="#B9B2A2" stroke-width="2"><path d="M0 14h200M0 28h200M0 42h200M0 56h200M0 70h200"/></g><rect x="150" y="16" width="34" height="22" fill="#FFF7E8" ${INK}/><text x="167" y="31" text-anchor="middle" font-family="monospace" font-size="7" fill="#22223A">v0.1</text>${person(40, 104, "#2B2E33")}${person(80, 104, "#B3261E", { arms:"up", open:1 })}${person(120, 104, "#14A39B", { hair:"#5A3A22" })}${person(160, 104, "#7C5CFF", { skin:"#C68B65" })}<g fill="#B8C2D6" ${INK}><rect x="60" y="84" width="24" height="16"/><rect x="112" y="84" width="24" height="16"/></g><rect x="14" y="100" width="172" height="8" fill="#8C6F56" ${INK}/><path d="M30 108l-10 32M170 108l10 32M30 108l10 32M170 108l-10 32" ${INK}/>`),
  payslip: scene("A payroll sheet on a desk at night, a phone showing the bank balance",
    `<rect width="200" height="140" fill="#2B2E33"/><rect x="34" y="14" width="96" height="118" fill="#FAFAF8" ${INK} transform="rotate(-4 82 73)"/><g transform="rotate(-4 82 73)"><text x="44" y="32" font-family="monospace" font-size="8" font-weight="700" fill="#22223A">PAYROLL · MARCH</text><g stroke="#C9CCD3" stroke-width="2"><path d="M44 44h76M44 56h76M44 68h76M44 80h76M44 92h76M44 104h52"/></g><text x="44" y="122" font-family="monospace" font-size="8" fill="#B3261E">DUE: FRIDAY</text></g><rect x="138" y="54" width="40" height="70" rx="6" fill="#10151F" ${INK}/><text x="158" y="84" text-anchor="middle" font-family="monospace" font-size="7" fill="#E2533B">9 days</text><text x="158" y="96" text-anchor="middle" font-family="monospace" font-size="6" fill="#B8C2D6">of cash</text>`),
  firstsale: scene("A laptop showing a payment from a stranger, confetti around it",
    `<rect width="200" height="140" fill="#F1EFEA"/><g fill="#E2533B"><rect x="20" y="20" width="5" height="5" transform="rotate(20 22 22)"/><rect x="170" y="30" width="5" height="5" transform="rotate(40 172 32)"/></g><g fill="#14A39B"><rect x="40" y="110" width="5" height="5"/><rect x="176" y="96" width="5" height="5" transform="rotate(15 178 98)"/></g><g fill="#FFC845"><circle cx="30" cy="70" r="3"/><circle cx="160" cy="16" r="3"/></g><rect x="46" y="22" width="108" height="70" rx="4" fill="#2B2E33" ${INK}/><rect x="56" y="38" width="88" height="36" rx="4" fill="#fff" ${INK}/><circle cx="68" cy="56" r="6" fill="#14A39B"/><path d="M65 56l2 2 4-4" fill="none" stroke="#fff" stroke-width="1.6"/><text x="78" y="52" font-family="Commissioner, sans-serif" font-size="7" font-weight="700" fill="#22223A">Payment received</text><text x="78" y="63" font-family="Commissioner, sans-serif" font-size="6.5" fill="#55585F">₹2,400 · from a stranger</text><path d="M34 92h132l10 14H24z" fill="#B8C2D6" ${INK}/>`),
  suitcase: scene("A packed suitcase with a luggage tag in an airport",
    `<rect width="200" height="140" fill="#E6E9EC"/><rect y="104" width="200" height="36" fill="#CDD3D8"/><path d="M0 104h200" stroke="#B4BCC3"/><rect x="62" y="40" width="76" height="70" rx="8" fill="#2F4A5C" ${INK}/><path d="M84 40v-10h32v10" fill="none" ${INK}/><path d="M74 46v58M126 46v58" stroke="#22303A" stroke-width="3"/><circle cx="76" cy="114" r="5" fill="#22223A"/><circle cx="124" cy="114" r="5" fill="#22223A"/><rect x="98" y="58" width="22" height="14" rx="2" fill="#E2533B" transform="rotate(-8 109 65)" ${INK}/><rect x="70" y="80" width="16" height="16" rx="8" fill="#FFC845" ${INK}/><path d="M138 52q14 4 18 18" fill="none" stroke="#22223A" stroke-width="1"/><rect x="146" y="68" width="24" height="16" rx="2" fill="#FFF7E8" ${INK} transform="rotate(12 158 76)"/><text x="158" y="80" text-anchor="middle" font-family="monospace" font-size="7" font-weight="700" fill="#22223A" transform="rotate(12 158 76)">23 kg</text>`),
  tram: scene("A tram stop at four in the afternoon, already dark, one person under a streetlight",
    `<rect width="200" height="140" fill="#1F2A3A"/><g stroke="#3A4A63" stroke-width="1"><path d="M10 0l-6 140M40 0l-6 140M70 0l-6 140M100 0l-6 140M130 0l-6 140M160 0l-6 140M190 0l-6 140"/></g><rect y="110" width="200" height="30" fill="#151D29"/><path d="M0 116h200" stroke="#4A5A73" stroke-width="2"/><rect x="18" y="56" width="110" height="46" rx="8" fill="#2E7D5B" ${INK}/><g fill="#FFE7B0"><rect x="28" y="64" width="18" height="16" rx="2"/><rect x="52" y="64" width="18" height="16" rx="2"/><rect x="76" y="64" width="18" height="16" rx="2"/><rect x="100" y="64" width="18" height="16" rx="2"/></g><text x="30" y="96" font-family="monospace" font-size="8" fill="#FFE7B0">86</text><path d="M160 30v80" stroke="#8A93A6" stroke-width="2"/><path d="M150 30h20l-4 6h-12z" fill="#FFE7B0"/><path d="M146 36L174 36 190 110H130z" fill="#FFE7B0" opacity=".18"/>${person(160, 112, "#E2533B", { s:.8 })}`),
  train: scene2(296, 210, "Two seats by a train window at golden hour, two coffees on the sill",
    `<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9EEF4"/><stop offset=".6" stop-color="#F6DCCB"/><stop offset="1" stop-color="#F9E9D6"/></linearGradient></defs><rect width="296" height="210" fill="#F4ECE6"/><rect x="18" y="16" width="260" height="150" rx="20" fill="url(#dusk)"/><circle cx="214" cy="112" r="17" fill="#FBE3C2"/><circle cx="214" cy="112" r="30" fill="#FBE3C2" opacity=".35"/><path d="M18 134Q80 116 140 128T278 122V166H18z" fill="#E6D3D6"/><path d="M18 150Q100 138 170 148T278 146V166H18z" fill="#D9C3C9"/><g stroke="#CDB9BD" stroke-width="1"><path d="M70 166V120M190 166V116"/><path d="M70 122Q130 132 190 118" fill="none"/></g><rect x="18" y="16" width="260" height="150" rx="20" fill="none" stroke="#E2D4CC" stroke-width="7"/><path d="M148 16v150" stroke="#E2D4CC" stroke-width="7"/><rect x="0" y="166" width="296" height="44" fill="#EADCD3"/><rect x="0" y="166" width="296" height="4" fill="#F4EAE3"/><g stroke="#B9A29A" stroke-width="1.2"><path d="M96 150h16l-2 16h-12z" fill="#FFFFFF"/><path d="M184 150h16l-2 16h-12z" fill="#FFFFFF"/></g><path d="M100 144q2-5 0-9M188 144q2-5 0-9" fill="none" stroke="#C7B3AC" stroke-width="1.2"/>`),
  harbour: scene2(600, 200, "The harbour at blue hour: lamps along the wall, the city across the water, two people walking",
    `<defs><linearGradient id="hb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDE3EF"/><stop offset=".6" stop-color="#EFE0E4"/><stop offset="1" stop-color="#F7E6DC"/></linearGradient><radialGradient id="hl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F6CF9A" stop-opacity=".7"/><stop offset="1" stop-color="#F6CF9A" stop-opacity="0"/></radialGradient></defs><rect width="600" height="200" fill="url(#hb)"/><circle cx="520" cy="44" r="12" fill="#FFF8EC"/><path d="M0 104Q60 90 120 98T260 92T400 96T600 90V114H0z" fill="#CFC6D6"/><g fill="#E8B98A"><rect x="40" y="96" width="2" height="3"/><rect x="150" y="95" width="2" height="3"/><rect x="250" y="92" width="2" height="3"/><rect x="360" y="94" width="2" height="3"/><rect x="470" y="91" width="2" height="3"/></g><rect y="112" width="600" height="46" fill="#D8DCE7"/><g stroke="#E9C49C" stroke-width="1.6" opacity=".7"><path d="M80 118v24M200 118v20M320 118v26M440 118v20M560 118v24"/></g><rect y="156" width="600" height="44" fill="#EDE3DE"/><path d="M0 156h600" stroke="#D8C9C2" stroke-width="2"/><g stroke="#A89A9E" stroke-width="1.6"><path d="M80 156V112M200 156V112M320 156V112M440 156V112M560 156V112"/></g><g fill="url(#hl)"><circle cx="80" cy="110" r="20"/><circle cx="200" cy="110" r="20"/><circle cx="320" cy="110" r="20"/><circle cx="440" cy="110" r="20"/><circle cx="560" cy="110" r="20"/></g><g fill="#F2C88E"><circle cx="80" cy="110" r="3.5"/><circle cx="200" cy="110" r="3.5"/><circle cx="320" cy="110" r="3.5"/><circle cx="440" cy="110" r="3.5"/><circle cx="560" cy="110" r="3.5"/></g><path d="M250 142l40-4 6 8h-52z" fill="#B8ACB4"/><path d="M270 138v-20l14 16z" fill="#FFFFFF" stroke="#B8ACB4"/><g fill="#6E5A64"><circle cx="376" cy="139" r="4.6"/><path d="M370.5 156v-11q5.5-5.5 11 0v11z"/><circle cx="392" cy="137" r="5"/><path d="M386 156v-12q6-6 12 0v12z"/></g>`)
});

/* Portraits for family trees. In the real app each medallion holds the
   person's own photo; here a drawn portrait stands in: face, hair by age
   and style, clothes, glasses or a bindi where the family chose them. */
let _pid = 0;
function portrait(f = {}){
  const id = "pt" + (++_pid);
  const skin = f.skin || "#D9A27E", age = f.age || "adult", g = f.g || "f";
  const hair = f.hair || (age === "old" ? "#D8D4CC" : age === "elder" ? "#9A948A" : "#2B2118");
  const shirt = f.shirt || (g === "f" ? "#B4566E" : "#3C4F5C"), bg = f.bg || "#EFE4D2";
  const shade = "rgba(0,0,0,.12)";
  let back = "", front = "";
  if (g === "f"){
    if (f.style === "bun") front = `<circle cx="50" cy="24" r="10" fill="${hair}"/><path d="M28 46q0-24 22-24t22 24q-6-12-22-12t-22 12z" fill="${hair}"/>`;
    else if (f.style === "short") front = `<path d="M27 48q-2-28 23-28t23 28q-4-14-23-15q-19 1-23 15z" fill="${hair}"/>`;
    else { back = `<path d="M24 50q-4 30 6 40h40q10-10 6-40q-2-30-26-30t-26 30z" fill="${hair}"/>`; front = `<path d="M27 47q0-26 23-26t23 26q-8-14-23-14t-23 14z" fill="${hair}"/>`; }
  } else {
    if (age === "old" && f.style !== "full") front = `<path d="M28 44q2-8 6-10M72 44q-2-8-6-10" stroke="${hair}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
    else front = `<path d="M28 44q-1-24 22-24t22 24q-4-10-22-11q-18 1-22 11z" fill="${hair}"/>`;
  }
  const baby = age === "baby";
  const head = baby ? `<ellipse cx="50" cy="50" rx="19" ry="18" fill="${skin}"/>` : `<ellipse cx="50" cy="48" rx="20" ry="23" fill="${skin}"/>`;
  const eyes = baby ? `<path d="M41 50q3 2 6 0M53 50q3 2 6 0" stroke="#3A2A22" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
                    : `<circle cx="42" cy="47" r="1.9" fill="#2A1E18"/><circle cx="58" cy="47" r="1.9" fill="#2A1E18"/><path d="M38 41q4-2 8 0M54 41q4-2 8 0" stroke="${age === "old" ? "#B8B2A8" : "#3A2A22"}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
  const mouth = `<path d="M44 ${baby ? 58 : 59}q6 ${baby ? 4 : 4} 12 0" stroke="#8E3B3B" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  const extra = (f.glasses ? `<g fill="none" stroke="#3A2A22" stroke-width="1.4"><circle cx="42" cy="47" r="5.5"/><circle cx="58" cy="47" r="5.5"/><path d="M47.5 47h5"/></g>` : "")
              + (f.bindi ? `<circle cx="50" cy="38" r="1.6" fill="#B3261E"/>` : "")
              + (age === "old" ? `<path d="M36 55q3 3 6 3M64 55q-3 3-6 3" stroke="${shade}" stroke-width="1.2" fill="none"/>` : "")
              + (f.beard ? `<path d="M31 52q2 22 19 24q17-2 19-24q-6 10-19 10t-19-10z" fill="${hair}"/>` : "");
  const body = `<path d="M14 100q2-26 36-28q34 2 36 28z" fill="${shirt}"/><path d="M43 68h14v8q-7 5-14 0z" fill="${skin}"/>`
             + (f.pallu ? `<path d="M50 74q22-2 34 26H66q-4-14-16-20z" fill="${f.pallu}"/>` : "");
  return `<svg viewBox="0 0 100 100" class="portrait" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath><radialGradient id="${id}g" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#${id})"><rect width="100" height="100" fill="${bg}"/><rect width="100" height="100" fill="url(#${id}g)"/>${back}${body}${head}${eyes}${mouth}${front}${extra}</g></svg>`;
}

// Comic-book panels for The Company We Built.
Object.assign(ART, {
  smoke: scene("A laptop smoking on a folding table, a founder with hands on her head",
    `<rect width="200" height="140" fill="#FFD23F"/><path d="M100 70L20 0M100 70L80 0M100 70L140 0M100 70L200 10M100 70L200 70M100 70L0 60" stroke="#FFE680" stroke-width="12"/><rect x="40" y="96" width="120" height="10" fill="#8C6F56" ${INK}/><path d="M66 66h68v30H66z" fill="#2B2E33" ${INK}/><path d="M58 96h84l6 8H52z" fill="#B8C2D6" ${INK}/><g fill="#6E6E7A" opacity=".85"><circle cx="96" cy="52" r="9"/><circle cx="108" cy="40" r="11"/><circle cx="96" cy="26" r="8"/><circle cx="112" cy="18" r="6"/></g>${person(168, 132, "#B3261E", { arms:"head", open:1 })}`),
  mama: scene("Mamá arriving at the garage at night with a plate of empanadas",
    `<rect width="200" height="140" fill="#1D5FD8"/><g fill="#FFF6DC" opacity=".9"><circle cx="20" cy="20" r="1.4"/><circle cx="60" cy="12" r="1.2"/><circle cx="170" cy="26" r="1.4"/></g><rect x="120" y="20" width="70" height="110" fill="#E9D8B0" ${INK}/><rect x="128" y="30" width="54" height="70" fill="#FFE7B0"/>${person(70, 136, "#E2262E", { hair:"#8A8A8A", open:1 })}<ellipse cx="96" cy="94" rx="22" ry="6" fill="#fff" ${INK}/><g fill="#E7A94B" ${INK}><path d="M80 92q8-10 16 0z"/><path d="M92 90q8-10 16 0z"/><path d="M86 86q8-10 16 0z"/></g><path d="M100 70q4-8 0-14M108 70q4-8 0-14" fill="none" stroke="#fff" stroke-width="1.6"/>`),
  argue: scene("Two founders arguing across a whiteboard full of crossed-out names at 3 a.m.",
    `<rect width="200" height="140" fill="#F2F2F2"/><rect x="44" y="12" width="112" height="62" fill="#fff" ${INK}/><g font-family="Bangers, Impact, sans-serif" font-size="11" fill="#14141C"><text x="54" y="30">ORBIT</text><text x="104" y="30">NIDO</text><text x="54" y="48">KASA</text><text x="104" y="48">PAGO</text><text x="76" y="66" fill="#E2262E">???</text></g><path d="M52 26h40M100 26h40M52 44h40M100 44h40" stroke="#E2262E" stroke-width="2"/>${person(36, 140, "#1D5FD8", { arms:"up", open:1 })}${person(164, 140, "#E2262E", { arms:"up", open:1, hair:"#5A3A22" })}`),
  demo: scene("The first demo on a screen, four founders cheering",
    `<rect width="200" height="140" fill="#E2262E"/><path d="M100 50L0 0M100 50L60 0M100 50L140 0M100 50L200 0M100 50L0 90M100 50L200 90" stroke="#F0504F" stroke-width="12"/><rect x="58" y="14" width="84" height="54" rx="3" fill="#14141C" ${INK}/><text x="100" y="47" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="20" fill="#FFD23F">IT WORKS</text>${person(34, 140, "#FFD23F", { arms:"up", open:1 })}${person(78, 140, "#1D5FD8", { arms:"up", open:1, hair:"#5A3A22" })}${person(122, 140, "#14A39B", { arms:"up", open:1 })}${person(166, 140, "#7C5CFF", { arms:"up", open:1, skin:"#C68B65" })}`),
  who: scene("Two founders staring at a name on a screen, shrugging",
    `<rect width="200" height="140" fill="#FFF6DC"/><rect x="66" y="16" width="68" height="44" rx="3" fill="#fff" ${INK}/><text x="100" y="36" text-anchor="middle" font-family="Commissioner, sans-serif" font-size="8" font-weight="700" fill="#14141C">From: R. Kulkarni</text><text x="100" y="50" text-anchor="middle" font-family="Commissioner, sans-serif" font-size="7" fill="#55585F">Pune · ₹2,400</text>${person(48, 140, "#E2262E", { arms:"up" })}${person(152, 140, "#1D5FD8", { arms:"up", hair:"#5A3A22" })}`),
  taped: scene("The first payment, printed and taped to the garage wall above the folding table",
    `<rect width="200" height="140" fill="#D9D4C7"/><g stroke="#B9B2A2" stroke-width="2"><path d="M0 20h200M0 40h200M0 60h200M0 80h200"/></g><rect x="64" y="18" width="72" height="54" fill="#fff" ${INK} transform="rotate(-3 100 45)"/><g transform="rotate(-3 100 45)"><text x="100" y="40" text-anchor="middle" font-family="Commissioner, sans-serif" font-size="8" font-weight="700" fill="#14A39B">Payment received</text><text x="100" y="54" text-anchor="middle" font-family="Commissioner, sans-serif" font-size="8" fill="#14141C">₹2,400</text></g><g fill="rgba(240,220,150,.85)"><rect x="56" y="12" width="20" height="8" transform="rotate(-30 66 16)"/><rect x="124" y="12" width="20" height="8" transform="rotate(25 134 16)"/></g><rect x="20" y="104" width="160" height="10" fill="#8C6F56" ${INK}/>`),
  pizza: scene("Four founders sharing a pizza on the folding table",
    `<rect width="200" height="140" fill="#14141C"/><circle cx="100" cy="44" r="26" fill="#FFD23F" opacity=".2"/>${person(36, 112, "#E2262E", { open:1 })}${person(78, 112, "#1D5FD8", { hair:"#5A3A22" })}${person(122, 112, "#14A39B", { open:1 })}${person(164, 112, "#7C5CFF", { skin:"#C68B65" })}<rect x="14" y="108" width="172" height="10" fill="#8C6F56" ${INK}/><ellipse cx="100" cy="106" rx="34" ry="8" fill="#E7A94B" ${INK}/><g fill="#E2262E"><circle cx="88" cy="105" r="2.5"/><circle cx="104" cy="103" r="2.5"/><circle cx="114" cy="107" r="2.5"/></g>`)
});

// Cover art: painted, lit, layered — the cover is the first thing anyone sees.
const sparkle = (x, y, r, o = 1) => `<path d="M${x} ${y - r}C${x + r * .15} ${y - r * .15} ${x + r * .15} ${y - r * .15} ${x + r} ${y}C${x + r * .15} ${y + r * .15} ${x + r * .15} ${y + r * .15} ${x} ${y + r}C${x - r * .15} ${y + r * .15} ${x - r * .15} ${y + r * .15} ${x - r} ${y}C${x - r * .15} ${y - r * .15} ${x - r * .15} ${y - r * .15} ${x} ${y - r}Z" fill="#FFF4D6" opacity="${o}"/>`;
const starfield = (n, w, h, seed) => { let x = seed, out = ""; for (let i = 0; i < n; i++){ x = (x * 9301 + 49297) % 233280; const px = x / 233280 * w; x = (x * 9301 + 49297) % 233280; const py = x / 233280 * h; x = (x * 9301 + 49297) % 233280; out += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(.4 + x / 233280 * 1.1).toFixed(2)}" fill="#FFF7E0" opacity="${(.35 + x / 233280 * .6).toFixed(2)}"/>`; } return out; };
Object.assign(ART, {
  moonCradle: `<svg viewBox="0 0 300 420" role="img" aria-label="A baby asleep in the curve of a glowing crescent moon among clouds and stars"><defs><linearGradient id="kSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1236"/><stop offset=".55" stop-color="#1F2A66"/><stop offset="1" stop-color="#4A4C96"/></linearGradient><radialGradient id="kGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".55"/><stop offset=".6" stop-color="#FFE7A3" stop-opacity=".12"/><stop offset="1" stop-color="#FFE7A3" stop-opacity="0"/></radialGradient><linearGradient id="kMoon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6D2"/><stop offset=".6" stop-color="#F6D58A"/><stop offset="1" stop-color="#E3A94E"/></linearGradient><mask id="kCres"><rect width="300" height="420" fill="#000"/><circle cx="150" cy="268" r="96" fill="#fff"/><circle cx="186" cy="238" r="84" fill="#000"/></mask><linearGradient id="kCloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9E6FF"/><stop offset="1" stop-color="#A9A6DE"/></linearGradient><linearGradient id="kBlanket" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC9D6"/><stop offset="1" stop-color="#E88AA4"/></linearGradient></defs><rect width="300" height="420" fill="url(#kSky)"/>${starfield(90, 300, 300, 7)}${sparkle(52, 196, 7, .9)}${sparkle(250, 170, 9)}${sparkle(232, 92, 5, .8)}${sparkle(70, 120, 4, .7)}<circle cx="150" cy="268" r="150" fill="url(#kGlow)"/><circle cx="150" cy="268" r="96" fill="url(#kMoon)" mask="url(#kCres)"/><g transform="translate(96 300) rotate(-28)"><ellipse cx="34" cy="10" rx="40" ry="14" fill="url(#kBlanket)"/><path d="M-2 10q36 -22 74 0" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><circle cx="-6" cy="2" r="13" fill="#F3C7A5"/><path d="M-12 1q3 2 6 0" stroke="#5A3A2A" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M-18 -6q6 -12 18 -6" fill="#3A2A22"/><circle cx="-9" cy="8" r="2" fill="#F2A3A3" opacity=".7"/></g><g opacity=".95"><path d="M-20 392q30-40 70-26q16-30 54-18q24-26 60-8q30-20 64 4q34-4 92 20v56H-20z" fill="url(#kCloud)"/><path d="M-20 410q40-26 90-14q30-18 70-4q40-14 80 2q40-10 100 8v18H-20z" fill="#C8C4F2"/></g><text x="196" y="330" font-family="Fredoka, sans-serif" font-size="14" font-weight="600" fill="#FFF4D6" opacity=".8">z</text><text x="210" y="314" font-family="Fredoka, sans-serif" font-size="10" font-weight="600" fill="#FFF4D6" opacity=".6">z</text></svg>`,
  harbourCover: `<svg viewBox="0 0 300 420" role="img" aria-label="Two people walking along a harbour at night, lamps glowing on the water"><defs><linearGradient id="hSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A1030"/><stop offset=".45" stop-color="#4A2347"/><stop offset=".7" stop-color="#9A4A5C"/><stop offset=".82" stop-color="#E7A27E"/></linearGradient><linearGradient id="hSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A2040"/><stop offset="1" stop-color="#140B1E"/></linearGradient><radialGradient id="hLamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD9A0" stop-opacity=".9"/><stop offset=".35" stop-color="#FFB870" stop-opacity=".35"/><stop offset="1" stop-color="#FFB870" stop-opacity="0"/></radialGradient><radialGradient id="hMoon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF3DA"/><stop offset=".5" stop-color="#FFF3DA" stop-opacity=".25"/><stop offset="1" stop-color="#FFF3DA" stop-opacity="0"/></radialGradient></defs><rect width="300" height="420" fill="url(#hSky)"/>${starfield(50, 300, 150, 13)}<circle cx="226" cy="118" r="40" fill="url(#hMoon)"/><circle cx="226" cy="118" r="13" fill="#FFF3DA"/><path d="M0 262q30-14 60-8t70-10 80 6 90-6v26H0z" fill="#2A1530"/><g fill="#FFCF8A"><rect x="18" y="252" width="2" height="3"/><rect x="40" y="249" width="2" height="3"/><rect x="66" y="254" width="2" height="3"/><rect x="110" y="246" width="2" height="3"/><rect x="150" y="250" width="2" height="3"/><rect x="190" y="248" width="2" height="3"/><rect x="232" y="251" width="2" height="3"/><rect x="270" y="247" width="2" height="3"/></g><rect y="270" width="300" height="150" fill="url(#hSea)"/><g fill="#FFC98A"><rect x="222" y="278" width="8" height="2" opacity=".7"/><rect x="216" y="290" width="20" height="1.6" opacity=".5"/><rect x="220" y="302" width="12" height="1.6" opacity=".45"/><rect x="212" y="316" width="28" height="1.4" opacity=".35"/><rect x="58" y="300" width="4" height="60" opacity=".22"/><rect x="128" y="296" width="4" height="70" opacity=".2"/></g><circle cx="60" cy="282" r="44" fill="url(#hLamp)"/><circle cx="130" cy="276" r="40" fill="url(#hLamp)"/><path d="M60 360V284M130 360V280" stroke="#1A0F1F" stroke-width="3"/><circle cx="60" cy="282" r="5" fill="#FFE2B0"/><circle cx="130" cy="278" r="5" fill="#FFE2B0"/><path d="M0 360h300v60H0z" fill="#120A18"/><path d="M0 356h300" stroke="#3A2440" stroke-width="3"/><g stroke="#2A1A30" stroke-width="2"><path d="M0 344h300M20 344v12M70 344v12M120 344v12M170 344v12M220 344v12M270 344v12"/></g><g fill="#0A060E"><circle cx="186" cy="320" r="6"/><path d="M179 360v-28q7-7 14 0v28z"/><circle cx="203" cy="317" r="6.4"/><path d="M196 360v-30q7-7 14 0v30z"/><path d="M192 336h5" stroke="#0A060E" stroke-width="3"/></g></svg>`,
  garageHero: `<svg viewBox="0 0 300 260" role="img" aria-label="Four founders silhouetted in the open door of a lit garage at dusk, the city behind them"><defs><linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D3FA8"/><stop offset=".6" stop-color="#E2262E"/><stop offset="1" stop-color="#FF9A3C"/></linearGradient><linearGradient id="gLight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4B8"/><stop offset="1" stop-color="#FFD23F" stop-opacity=".2"/></linearGradient></defs><rect width="300" height="260" fill="url(#gSky)"/><g fill="#14141C" opacity=".85"><rect x="0" y="120" width="26" height="80"/><rect x="24" y="96" width="20" height="104"/><rect x="44" y="132" width="30" height="68"/><rect x="230" y="90" width="22" height="110"/><rect x="252" y="118" width="26" height="82"/><rect x="276" y="104" width="24" height="96"/></g><path d="M70 200V96l80-44 80 44v104z" fill="#2B2E33" stroke="#14141C" stroke-width="4"/><path d="M96 200V120h108v80z" fill="url(#gLight)"/><g stroke="#14141C" stroke-width="2" opacity=".35"><path d="M96 132h108M96 144h108"/></g><path d="M96 200L40 260h220l-56-60z" fill="#FFD23F" opacity=".35"/><g fill="#14141C"><circle cx="118" cy="160" r="7"/><path d="M110 200v-30q8-8 16 0v30z"/><circle cx="140" cy="156" r="7.5"/><path d="M132 200v-32q8-8 16 0v32z"/><circle cx="162" cy="158" r="7"/><path d="M154 200v-31q8-8 16 0v31z"/><circle cx="184" cy="161" r="6.8"/><path d="M176 200v-29q8-8 16 0v29z"/></g><rect y="200" width="300" height="60" fill="#14141C"/><path d="M110 200l-30 60M132 200l-22 60M154 200l-6 60M176 200l12 60" stroke="#FFD23F" stroke-width="2" opacity=".25"/></svg>`,
  emblemCompass: `<svg viewBox="0 0 200 200" class="emblem" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="100" cy="100" r="88" stroke-width="1.4"/><circle cx="100" cy="100" r="80" stroke-width=".8" stroke-dasharray="1 4"/><path d="M100 30l7 9h-14zM100 170l7-9h-14zM30 100l9 7v-14zM170 100l-9 7v-14z" fill="currentColor" stroke="none"/><path d="M100 46l12 54-12 54-12-54z" stroke-width="1.6"/><path d="M100 46l12 54h-24z" fill="currentColor" stroke="none" opacity=".9"/><circle cx="100" cy="100" r="5" stroke-width="1.6"/><path d="M58 58q-14 14-14 42M142 142q14-14 14-42M58 142q14 14 42 14M142 58q-14-14-42-14" stroke-width="1"/><g stroke-width="1.1"><path d="M100 12v8M188 100h-8M100 188v-8M12 100h8"/><path d="M160 40l-5 5M40 160l5-5M160 160l-5-5M40 40l5 5"/></g><path d="M64 128h-14v14M136 72h14V58M64 72H50V58M136 128h14v14" stroke-width="1"/><circle cx="50" cy="142" r="2.2" fill="currentColor"/><circle cx="150" cy="58" r="2.2" fill="currentColor"/><circle cx="50" cy="58" r="2.2" fill="currentColor"/><circle cx="150" cy="142" r="2.2" fill="currentColor"/></g></svg>`,
  emblemUs: `<svg viewBox="0 0 200 200" class="emblem" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="100" cy="100" r="86" stroke-width="1"/><circle cx="100" cy="100" r="80" stroke-width=".6"/><path d="M60 64v86M56 64h8M58 58q2-8 4 0" stroke-width="1.3"/><path d="M52 64q8-14 16 0" stroke-width="1.3"/><circle cx="60" cy="70" r="3" stroke-width="1"/><path d="M60 70m-12 0a12 12 0 1 0 24 0a12 12 0 1 0 -24 0" stroke-width=".5" stroke-dasharray="1 3"/><path d="M30 150h140" stroke-width="1.2"/><path d="M30 158q20-4 40 0t40 0 40 0 30 0" stroke-width=".7"/><path d="M30 166q20-4 40 0t40 0 40 0 30 0" stroke-width=".5"/><circle cx="112" cy="104" r="6" stroke-width="1.2"/><path d="M112 110v22l-5 18M112 132l5 18M112 116l10 6" stroke-width="1.2"/><circle cx="132" cy="101" r="6.4" stroke-width="1.2"/><path d="M132 108v24l-5 18M132 132l5 18M132 116l-10 6" stroke-width="1.2"/><path d="M122 82c-3-5-10-3-8 3c1 3 8 7 8 7s7-4 8-7c2-6-5-8-8-3z" stroke-width="1"/><path d="M150 62l2 4 4 1-4 2-2 4-2-4-4-2 4-1z" stroke-width=".8"/></g></svg>`,
  emblemGlobe: `<svg viewBox="0 0 200 200" class="emblem" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="100" cy="104" r="70" stroke-width="1.6"/><ellipse cx="100" cy="104" rx="30" ry="70" stroke-width="1"/><ellipse cx="100" cy="104" rx="56" ry="70" stroke-width=".8"/><path d="M30 104h140M38 70h124M38 138h124M54 46h92M54 162h92" stroke-width=".8"/><path d="M58 72q40-40 92 4" stroke-width="1.8" stroke-dasharray="2 5"/><circle cx="58" cy="72" r="4" fill="currentColor" stroke="none"/><path d="M150 76l-2-10 10 6z" fill="currentColor" stroke="none"/><circle cx="148" cy="150" r="4" fill="currentColor" stroke="none"/><path d="M150 76q14 40-2 74" stroke-width="1.8" stroke-dasharray="2 5"/><path d="M100 14v12M100 182v12" stroke-width="1"/><path d="M100 8l4 8h-8z" fill="currentColor" stroke="none"/></g></svg>`
});

// Covers drawn from what is inside each book (see docs/cover-design-guide.md).
Object.assign(ART, {
  // What Engineering Taught Me: the line-follower robot from chapter I, as an engineering drawing.
  coverBlueprint: `<svg viewBox="0 0 300 420" role="img" aria-label="An engineering drawing of a small line-following robot, white lines on blueprint blue"><defs><linearGradient id="bpBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1F5394"/><stop offset="1" stop-color="#173F73"/></linearGradient><pattern id="bpGrid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="rgba(255,255,255,.07)" stroke-width=".6"/></pattern><pattern id="bpGrid5" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="rgba(255,255,255,.13)" stroke-width=".8"/></pattern></defs><rect width="300" height="420" fill="url(#bpBg)"/><rect width="300" height="420" fill="url(#bpGrid)"/><rect width="300" height="420" fill="url(#bpGrid5)"/><rect x="12" y="12" width="276" height="396" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.2"/><rect x="16" y="16" width="268" height="388" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".5"/><g transform="translate(0 20)"><g fill="none" stroke="#F2F7FF" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><rect x="96" y="176" width="108" height="96" rx="10"/><rect x="78" y="192" width="14" height="56" rx="3"/><rect x="208" y="192" width="14" height="56" rx="3"/><path d="M78 202h14M78 212h14M78 222h14M78 232h14M208 202h14M208 212h14M208 222h14M208 232h14" stroke-width=".7"/><rect x="122" y="160" width="56" height="12" rx="2"/><circle cx="130" cy="166" r="2.2"/><circle cx="140" cy="166" r="2.2"/><circle cx="150" cy="166" r="2.2"/><circle cx="160" cy="166" r="2.2"/><circle cx="170" cy="166" r="2.2"/><path d="M150 172v4"/><rect x="114" y="190" width="72" height="40" rx="2"/><g stroke-width=".8"><path d="M120 198h60M120 206h60M120 214h60M120 222h60"/></g><rect x="126" y="238" width="48" height="22" rx="2"/><path d="M140 249h8M144 245v8M156 249h8"/><circle cx="150" cy="282" r="6"/><path d="M150 276v-4"/><path d="M186 204q22 -6 22 18" stroke-dasharray="3 3"/><path d="M114 216q-14 6 -22 2" stroke-dasharray="3 3"/></g><g fill="none" stroke="rgba(242,247,255,.8)" stroke-width=".8"><path d="M96 142v-8M204 142v-8M96 138h108"/><path d="M96 138l6 -2v4zM204 138l-6 -2v4z" fill="rgba(242,247,255,.8)"/><path d="M236 176h8M236 272h8M240 176v96"/><path d="M240 176l-2 6h4zM240 272l-2 -6h4z" fill="rgba(242,247,255,.8)"/><path d="M122 166L50 184M84 220L44 236M182 210L254 196M174 250L254 286"/></g><g font-family="Commissioner, sans-serif" fill="#F2F7FF"><text x="150" y="132" text-anchor="middle" font-size="7.5" letter-spacing=".1em">148</text><text x="252" y="228" font-size="7.5" letter-spacing=".1em" transform="rotate(90 252 228)">96</text><g font-size="7" font-weight="600"><circle cx="42" cy="186" r="7" fill="none" stroke="#F2F7FF"/><text x="42" y="188.5" text-anchor="middle">1</text><circle cx="38" cy="238" r="7" fill="none" stroke="#F2F7FF"/><text x="38" y="240.5" text-anchor="middle">2</text><circle cx="262" cy="194" r="7" fill="none" stroke="#F2F7FF"/><text x="262" y="196.5" text-anchor="middle">3</text><circle cx="262" cy="288" r="7" fill="none" stroke="#F2F7FF"/><text x="262" y="290.5" text-anchor="middle">4</text></g></g></g></svg>`,
  // Ten Thousand Miles From Home: the letters home, as an airmail envelope from Dublin to Melbourne.
  coverAirmail: `<svg viewBox="0 0 300 420" role="img" aria-label="An airmail envelope with two stamps and two postmarks, Dublin and Melbourne"><defs><pattern id="amStripe" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="28" fill="#B3261E"/><rect x="7" width="7" height="28" fill="#F7F1E3"/><rect x="14" width="7" height="28" fill="#2F4A8C"/><rect x="21" width="7" height="28" fill="#F7F1E3"/></pattern><linearGradient id="amPaper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBF6EA"/><stop offset="1" stop-color="#F1E8D4"/></linearGradient></defs><rect width="300" height="420" fill="url(#amStripe)"/><rect x="12" y="12" width="276" height="396" fill="url(#amPaper)"/><g transform="translate(30 34)"><rect width="104" height="30" fill="#2F4A8C"/><text x="52" y="13" text-anchor="middle" font-family="Commissioner, sans-serif" font-size="8.5" font-weight="700" letter-spacing=".14em" fill="#fff">PAR AVION</text><text x="52" y="24" text-anchor="middle" font-family="Commissioner, sans-serif" font-size="7" letter-spacing=".16em" fill="#fff">BY AIR MAIL</text></g><g transform="translate(192 30) rotate(4)"><rect width="50" height="62" fill="#fff"/><rect x="3" y="3" width="44" height="56" fill="#2E6B4E"/><g fill="#9FD3A8"><circle cx="20" cy="24" r="6"/><circle cx="30" cy="24" r="6"/><circle cx="25" cy="16" r="6"/></g><path d="M25 28q2 10 -4 16" stroke="#9FD3A8" stroke-width="2" fill="none"/><text x="25" y="54" text-anchor="middle" font-family="Commissioner, sans-serif" font-size="6.5" font-weight="700" fill="#fff">€1.10</text><rect width="50" height="62" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1.5 2.5"/></g><g transform="translate(232 56) rotate(-6)"><rect width="44" height="54" fill="#fff"/><rect x="3" y="3" width="38" height="48" fill="#2F4A8C"/><rect x="9" y="22" width="26" height="12" rx="3" fill="#FFE7B0"/><g fill="#2F4A8C"><rect x="12" y="25" width="5" height="5"/><rect x="20" y="25" width="5" height="5"/><rect x="28" y="25" width="4" height="5"/></g><path d="M22 22v-8M18 14h8" stroke="#FFE7B0" stroke-width="1.2"/><text x="22" y="46" text-anchor="middle" font-family="Commissioner, sans-serif" font-size="6.5" font-weight="700" fill="#fff">$2.20</text><rect width="44" height="54" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1.5 2.5"/></g><g fill="none" stroke="#3A3A44" stroke-opacity=".55"><circle cx="186" cy="96" r="22" stroke-width="1.4"/><circle cx="186" cy="96" r="17" stroke-width=".7"/><path d="M120 86q12 -5 24 0t24 0M118 96q12 -5 24 0t24 0M120 106q12 -5 24 0t24 0" stroke-width="1.2"/></g><g font-family="Commissioner, sans-serif" font-size="5.5" font-weight="700" fill="#3A3A44" fill-opacity=".6" text-anchor="middle"><text x="186" y="93">DUBLIN</text><text x="186" y="102">03 MAR</text></g><g transform="rotate(-14 66 352)"><rect x="24" y="336" width="88" height="30" rx="3" fill="none" stroke="#B3261E" stroke-width="2.2" opacity=".8"/><text x="68" y="357" text-anchor="middle" font-family="Commissioner, sans-serif" font-size="13" font-weight="800" letter-spacing=".16em" fill="#B3261E" opacity=".8">ONE WAY</text></g><g fill="none" stroke="#3A3A44" stroke-opacity=".45"><circle cx="238" cy="356" r="21" stroke-width="1.3"/></g><g font-family="Commissioner, sans-serif" font-size="5" font-weight="700" fill="#3A3A44" fill-opacity=".55" text-anchor="middle"><text x="238" y="353">MELBOURNE</text><text x="238" y="362">05 MAR</text></g><g stroke="#CBBFA6" stroke-width=".8"><path d="M40 222h220M40 300h220"/></g></svg>`,
  // The Beginning of Us: Noah's napkin map of the walk back, a train ticket tucked behind, on pale linen.
  coverNapkin: `<svg viewBox="0 0 300 420" role="img" aria-label="A paper napkin with a hand-drawn map of a harbour walk, a train ticket tucked behind it"><defs><pattern id="nkLinen" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0h4M0 2h4" stroke="rgba(255,255,255,.45)" stroke-width=".6"/><path d="M0 0v4M2 0v4" stroke="rgba(150,110,100,.05)" stroke-width=".6"/></pattern><filter id="nkShadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs><rect width="300" height="420" fill="#F3E7E1"/><rect width="300" height="420" fill="url(#nkLinen)"/><g transform="rotate(8 196 330)"><rect x="128" y="300" width="132" height="54" rx="3" fill="#FBF4EC" stroke="#E4D2C8"/><path d="M226 302v50" stroke="#D8C2B6" stroke-dasharray="2 2.5"/><g font-family="Commissioner, sans-serif" fill="#9A7F78"><text x="138" y="318" font-size="6.5" font-weight="700" letter-spacing=".14em">HARBOUR LINE</text><text x="138" y="332" font-size="9" font-weight="600" fill="#7A5E58">Sat · 18:40</text><text x="138" y="344" font-size="6" letter-spacing=".08em">ONE WAY · SEAT 14A</text><text x="243" y="333" font-size="9" font-weight="700" text-anchor="middle" fill="#B0745A">2</text></g></g><rect x="62" y="134" width="176" height="176" fill="rgba(110,70,60,.22)" filter="url(#nkShadow)" transform="rotate(-4 150 222) translate(4 8)"/><g transform="rotate(-4 150 222)"><rect x="62" y="134" width="176" height="176" fill="#FFFFFF"/><rect x="70" y="142" width="160" height="160" fill="none" stroke="#F1E6E1" stroke-width="2" stroke-dasharray="1 3"/><g fill="none" stroke="#2F4E8C" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M76 252q20 -8 40 -2t40 -4 40 4 34 -4"/><path d="M84 266q8 -3 16 0M120 270q8 -3 16 0M160 266q8 -3 16 0M196 270q8 -3 16 0" stroke-width=".9"/><rect x="88" y="166" width="22" height="12"/><path d="M110 172q30 4 36 26t30 30 38 6" stroke-dasharray="3 3.5"/><g><path d="M124 230v-12M121 218h6"/><path d="M146 236v-12M143 224h6"/><path d="M168 240v-12M165 228h6"/><path d="M190 242v-12M187 230h6"/><path d="M210 238v-12M207 226h6"/></g><path d="M206 228l10 10M216 228l-10 10" stroke-width="1.6"/><path d="M150 280l18 -2 3 4h-24z"/><path d="M158 278v-10l8 9"/></g><g font-family="Caveat, cursive" fill="#2F4E8C"><text x="86" y="160" font-size="11">station</text><text x="196" y="222" font-size="10">here ♡</text><text x="148" y="296" font-size="9">Patience</text><text x="98" y="210" font-size="10" transform="rotate(-12 98 210)">the long way →</text></g></g></svg>`
});

// A route on a real map. LAND is the world's coastline (Natural Earth,
// public domain, 1:110m) from 25°W to 160°E and 68°N to 50°S, already
// projected: 300 units wide, 1.62 units to a degree. A stop is placed by
// its longitude and latitude, so the map is true and any route can be drawn.
const LAND = "M154.5 190.9L152 191L152 190.1L152.2 189.5L152.3 189.1L153.4 189.6L154.9 189.8L155 190.1L154.5 190.9ZM276.3 176.4L277.9 177L278.8 176.8L280 176.4L281 176.6L281.1 178.5L280.6 179L280.4 180.3L279.8 179.9L278.7 181L278.4 180.9L277.4 180.9L276.4 179.5L276.2 178.4L275.2 177L275.3 176.3L276.3 176.4ZM121.7 132.3L122 134.2L122.4 135L122.2 135.7L121.9 136.2L121.4 135.3L121.1 135.7L121.4 136.9L121.3 137.6L120.8 138L120.7 139.4L120.1 141.3L119.3 143.5L118.3 146.6L117.6 148.8L116.9 150.7L115.6 151.1L114.2 151.8L113.2 151.4L112 150.8L111.5 149.9L111.4 148.5L110.8 147.2L110.7 146L111 144.9L111.7 144.6L111.7 144L112.5 142.8L112.6 141.8L112.3 141L112 140L111.8 138.5L112.4 137.6L112.6 136.6L113.4 136.5L114.3 136.2L114.9 135.9L115.6 135.9L116.6 134.9L117.9 133.9L118.4 133.1L118.2 132.4L118.9 132.6L119.7 131.5L119.8 130.5L120.3 129.8L120.9 130.5L121.3 131.2L121.7 132.3ZM273.3 132.6L273.9 133.9L275 133.3L275.5 133.9L276.3 134.6L276.1 135.3L276.5 136.7L276.7 137.5L277.1 137.7L277.6 139.1L277.4 139.9L277.9 141L279.7 141.9L280.8 142.6L281.9 143.3L281.7 143.7L282.6 144.7L283.3 146.5L283.9 146.1L284.6 146.8L285 146.6L285.2 148.3L286.4 149.3L287.1 149.9L288.4 151.2L288.9 152.5L288.9 153.5L288.8 154.5L289.6 155.9L289.5 157.3L289.2 158L288.8 159.5L288.8 160.4L288.5 161.6L287.8 163.1L286.6 163.9L286 165.1L285.4 165.9L284.9 167.3L284.3 168.1L283.9 169.3L283.7 170.4L283.8 171L282.9 171.5L281 171.6L279.5 172.2L278.8 172.9L277.8 173.6L276.5 172.9L275.5 172.6L275.7 171.7L274.8 172L273.4 173.2L272 172.8L271.1 172.5L270.2 172.4L268.6 171.9L267.6 170.9L267.3 169.7L266.9 168.9L266.1 168.2L264.5 168L265.1 167.2L264.7 166L263.9 167.2L262.4 167.4L263.3 166.6L263.5 165.6L264.1 164.8L264 163.6L262.7 165L261.7 165.6L261.1 166.8L259.8 166.2L259.8 165.3L258.8 164.1L258 163.5L258.3 163.2L256.2 162.2L255.1 162.1L253.5 161.3L250.6 161.5L248.5 162.1L246.7 162.6L245.1 162.5L243.4 163.3L242 163.7L241.7 164.6L241.1 165.2L239.7 165.3L238.7 165.4L237.2 165.1L236.1 165.3L235 165.4L234 166.2L233.5 166.2L232.7 166.6L231.9 167.1L230.7 167.1L229.7 167.1L227.9 166L227.1 165.7L227.1 164.8L227.9 164.6L228.2 164.2L228.1 163.6L228.3 162.5L228.1 161.5L227.3 159.9L227 159L227.1 158L226.4 157L226.4 156.5L225.7 155.9L225.5 154.6L224.6 153.3L224.3 152.6L225 153.3L224.5 151.8L225.3 152.3L225.8 152.9L225.8 152.1L225 150.8L224.8 150.3L224.4 149.8L224.6 148.9L224.9 148.5L225.1 147.7L225 146.7L225.6 145.5L225.8 146.8L226.5 145.7L227.8 145.1L228.6 144.4L229.8 143.8L230.5 143.7L231 143.9L232.3 143.3L233.2 143.1L233.5 142.8L233.9 142.6L234.8 142.7L236.5 142.2L237.4 141.5L237.8 140.6L238.8 139.8L238.8 139.1L238.9 138.3L240 136.9L240.7 138.3L241.4 137.9L240.8 137.2L241.3 136.4L242 136.7L242.2 135.5L243.1 134.7L243.5 134.1L244.3 133.8L244.4 133.3L245.1 133.5L245.1 133.1L245.8 132.9L246.6 132.7L247.8 133.4L248.7 134.4L249.7 134.4L250.7 134.5L250.4 133.7L251.2 132.4L251.9 131.9L251.6 131.5L252.4 130.6L253.3 130L254.2 130.2L255.5 129.9L255.5 129.1L254.3 128.6L255.2 128.3L256.2 128.7L257.1 129.4L258.5 129.8L258.9 129.6L259.9 130.1L260.9 129.7L261.5 129.8L261.9 129.5L262.6 130.3L262.2 131.2L261.6 131.8L261 131.9L261.2 132.5L260.7 133.3L260.2 134.1L260.3 134.6L261.6 135.5L262.8 136L263.6 136.6L264.8 137.5L265.3 137.5L266.1 137.9L266.4 138.4L267.9 139L269 138.4L269.3 137.6L269.6 136.8L269.8 136L270.3 134.7L270.1 133.9L270.2 133.4L270 132.5L270.2 131.3L270.6 130.9L270.3 130.4L270.7 129.5L271 128.6L271 128.2L271.6 127.6L272.1 128.4L272.2 129.4L272.6 129.6L272.7 130.3L273.3 131.1L273.4 132L273.3 132.6ZM303.4 127.3L303.9 127.8L302.8 127.8L302.1 126.8L303.1 127.2L303.4 127.3ZM236.3 126.9L235.6 126.9L233.5 125.8L235 125.5L235.8 125.9L236.4 126.4L236.3 126.9ZM301.4 126.3L300.8 126.3L299.8 126.2L299.4 125.9L299.5 125.3L300.6 125.5L301.1 125.9L301.4 126.3ZM302.7 125.8L302.5 126.1L301.3 124.7L300.9 123.8L301.5 123.8L302.1 125.1L302.7 125.8ZM242.3 126.7L240.9 127.1L240.7 126.9L240.9 126.3L241.6 125.3L243.2 124.7L243.4 124.3L244.8 123.9L245.9 123.9L246.4 123.7L247 123.9L246.4 124.3L244.7 125L243.4 125.5L242.3 126.7ZM231.7 123.4L232.3 123.8L233.3 123.7L233.7 124.4L231.8 124.7L230.7 124.9L229.8 124.9L230.4 124L231.3 124L231.7 123.4ZM239.8 123.4L239.6 124.3L237.2 124.8L235 124.6L235 124L236.3 123.6L237.3 124.1L238.4 124L239.8 123.4ZM299.8 123.8L299.9 124.1L298.6 123.4L297.7 122.8L297.1 122.3L297.3 122.1L298.1 122.5L299.4 123.3L299.8 123.8ZM296 122.2L295.7 122.3L295 121.9L294.3 121.2L294.4 121L295.4 121.7L296 122.2ZM216.7 121.3L219.8 121.4L220.2 120.8L223.2 121.5L223.7 122.6L226.2 122.9L228.2 123.8L226.3 124.5L224.5 123.8L223.1 123.9L221.4 123.7L219.9 123.4L218 122.8L216.8 122.7L216.1 122.9L213.2 122.2L212.9 121.5L211.4 121.4L212.5 119.8L214.5 119.9L215.8 120.6L216.5 120.7L216.7 121.3ZM259 120.3L258.2 121.5L258 120.2L258.3 119.6L258.6 119.1L259 119.6L259 120.3ZM293.3 121.3L292.9 121.5L292.2 120.9L291.5 119.8L291.1 118.6L291.3 118.4L291.5 118.9L292 119.3L292.8 120.3L293.5 120.9L293.3 121.3ZM287 119.2L286.1 119.3L285.9 119.7L285 120.1L284.2 120.5L283.3 120.5L282 120L281.1 119.6L281.2 119.1L282.6 119.3L283.5 119.2L283.8 118.4L284 118.4L284.2 119.2L285.1 119.1L285.5 118.6L286.5 118L286.3 117L287.2 117L287.6 117.3L287.5 118.2L287 119.2ZM246.9 115.9L246.3 116.4L245.2 116.1L244.8 115.4L246.5 115.3L246.9 115.9ZM252.1 115.3L252.7 116.5L251.3 115.9L250 115.7L249.1 115.8L247.9 115.8L248.3 114.9L250.3 114.8L252.1 115.3ZM288.9 117.6L288.4 118L288.1 117L287.7 116.4L286.9 115.9L286 115.2L284.9 114.7L285.3 114.3L286.2 114.8L286.7 115.1L287.4 115.5L288.1 116.2L288.7 116.7L288.9 117.6ZM258.1 112.1L258.5 114.8L260.2 115.7L261.6 114L263.4 113L264.9 113L266.2 113.6L267.5 114.2L269.2 114.5L272 115.6L275 116.5L276.1 117.4L277 118.2L277.3 119.1L280 120.1L280.4 121L278.9 121.2L279.2 122.2L280.7 123.3L281.7 125L282.7 125L282.6 125.7L283.8 126L283.4 126.3L285.1 127L284.9 127.4L283.8 127.5L283.4 127.1L282 126.9L280.4 126.7L279.1 125.7L278.2 124.8L277.4 123.4L275.3 122.6L273.9 123.1L272.9 123.6L273.1 124.8L271.8 125.4L270.9 125.1L269.2 125.1L267.8 123.7L266.2 123.4L265.8 123.9L263.7 123.9L264.4 122.6L265.4 122.1L265 120.4L264.2 119L261.1 117.6L259.7 117.5L257.3 116L256.8 116.8L256.2 116.9L255.8 116.3L255.8 115.6L254.6 114.8L256.3 114.3L257.5 114.3L257.3 113.9L255 113.9L254.3 112.9L252.9 112.6L252.2 111.8L254.4 111.4L255.2 110.9L257.8 111.5L258.1 112.1ZM243.6 108L242.3 109.6L241.1 109.9L239.6 109.6L236.8 109.7L235.4 109.9L235.2 111.1L236.7 112.6L237.5 111.8L240.5 111.3L240.4 112L239.7 111.8L239 112.7L237.6 113.4L239.1 115.4L238.8 116L240.3 117.9L240.3 118.9L239.4 119.4L238.8 118.8L239.5 117.5L238 118.1L237.5 117.7L237.8 117.1L236.6 116.1L236.7 114.5L235.6 115L235.8 116.9L235.8 119.2L234.8 119.5L234.1 119L234.6 117.5L234.3 115.9L233.6 115.9L233.1 114.8L233.8 113.8L234 112.5L234.9 110L235.2 109.4L236.6 108.1L237.8 108.6L239.9 108.9L241.7 108.8L243.4 107.6L243.6 108ZM249.2 108.4L249.1 109.9L248.3 109.7L248.1 110.7L248.7 111.5L248.3 111.7L247.6 110.7L247.1 108.6L247.5 107.3L248 106.7L248.1 107.6L249.1 107.8L249.2 108.4ZM212.1 119.8L210.3 119.8L209 118.4L206.9 117.1L206.2 116.1L205 114.8L204.2 113.6L202.9 111.3L201.5 110L201 108.6L200.4 107.3L199 106.3L198.1 104.9L196.9 104L195.2 102.2L195.1 101.4L196.1 101.5L198.6 101.8L200.1 103.3L201.3 104.4L202.2 105.1L203.7 106.9L205.4 106.9L206.8 108L207.7 109.4L208.9 110.1L208.3 111.4L209.2 112L209.8 112L210.1 113.2L210.6 114.1L211.8 114.2L212.6 115.2L212.2 117.3L212.1 119.8ZM231.7 107.3L233.5 108.8L231.6 109L231 110.1L231.1 111.6L229.6 112.7L229.5 114.3L228.9 116.8L228.7 116.2L226.8 116.9L226.2 115.9L225 115.8L224.2 115.3L222.3 115.9L221.7 115.1L220.6 115.2L219.3 115L219 112.9L218.2 112.4L217.4 111L217.2 109.6L217.4 108.1L218.4 107L219.6 107.6L220.8 107.3L221.1 105.9L221.8 105.6L223.8 105.2L224.9 104L225.7 102.9L226.4 102.3L227.8 101.4L229 100.3L229.8 99L230.5 99L231.3 99.9L231.4 100.6L232.5 101L233.8 101.5L233.7 102.1L232.6 102.2L232.9 103L231.7 103.6L230.8 105L232 106.6L231.7 107.3ZM245.5 96.6L245.6 97.7L245.7 98.6L245.2 100.1L244.6 98.4L243.8 99.3L244.4 100.5L243.9 101.2L242 100.3L241.5 99.1L242 98.3L241 97.6L240.5 98.2L239.7 98.2L238.5 99.1L238.2 98.6L238.9 97.2L239.9 96.8L240.8 96.2L241.4 96.9L242.6 96.5L242.9 95.7L244 95.7L243.9 94.4L245.2 95.2L245.4 96L245.5 96.6ZM172.2 100.2L170.8 100.6L170.1 99.3L169.8 97L170.5 94.3L171.6 95.2L172.4 96.4L173.2 98.1L172.9 99.8L172.2 100.2ZM241.6 93.6L241 94.1L240.5 95.2L240 95.6L239 94.5L239.3 94.1L239.7 93.6L239.9 92.6L240.8 92.5L240.5 93.6L241.7 92.1L241.6 93.6ZM232.7 95.2L230.6 96.7L231.3 95.6L232.5 94.6L233.5 93.4L234.3 91.8L234.6 93.2L233.6 94L232.7 95.2ZM238.2 91L239.2 91.5L240.2 91.5L240.2 92.2L239.4 92.9L238.4 93.3L238.3 92.6L238.4 91.8L238.2 91ZM244.1 90.5L244.5 92.4L243.3 91.9L243.3 92.5L243.7 93.5L242.9 93.8L242.9 92.7L242.4 92.6L242.1 91.6L243.1 91.8L243 91.1L242.1 89.9L243.6 89.9L244.1 90.5ZM237.6 89.1L237.2 90.5L236.5 89.7L235.7 88.4L237 88.5L237.6 89.1ZM237.3 80.3L238.3 80.7L238.8 80.3L238.9 80.7L238.7 81.4L239.2 82.6L238.8 83.9L237.8 84.4L237.6 85.7L237.9 87L238.8 87.2L239.5 87L241.5 87.9L241.4 88.8L241.9 89.2L241.7 89.9L240.5 89.1L239.9 88.3L239.5 88.9L238.4 87.9L237 88.2L236.2 87.8L236.2 87.1L236.7 86.7L236.3 86.3L236 86.9L235.2 86L235 85.3L234.9 83.7L235.6 84.3L235.8 81.7L236.3 80.3L237.3 80.3ZM219.5 80L218.1 80.8L216.7 80.3L216.7 78.9L217.5 78.1L219.3 77.7L220.2 77.7L220.6 78.3L219.8 79L219.5 80ZM237 73.3L236.3 74.6L235.5 73.3L235.3 72.1L236.3 70.5L237.6 69.2L238.3 69.7L238 70.7L237 73.3ZM258.9 54.9L259.1 55.4L258.2 56.4L257.5 55.9L256.7 56.3L256.2 57.2L255.2 56.8L255.2 56L256.1 55L257 55.2L257.7 54.5L258.9 54.9ZM96.6 52.4L95.5 53.1L95.6 53.4L95.7 53.6L94 54.2L93.2 54L92.9 53.3L93.6 53.3L93.7 53.3L94 52.9L95.1 52.9L96.6 52.4ZM79 52.4L79.9 52.9L81.1 52.8L82.3 52.9L82.3 53.2L83.2 53L83 53.5L80.6 53.6L80.6 53.4L78.7 53.1L79 52.4ZM65.7 48.3L65.1 49.6L65.4 50.1L65 50.9L63.8 50.3L63 50.1L60.7 49.3L60.9 48.4L62.8 48.6L64.5 48.4L65.7 48.3ZM55.5 43.4L56.4 44.6L56.2 46.7L55.5 46.6L54.8 47.2L54.2 46.7L54.1 44.8L53.8 43.9L54.7 43.9L55.5 43.4ZM269.1 50L268.5 51.3L268.8 52.1L268 53.3L265.9 54.1L263.1 54.2L260.7 56L259.7 55.4L259.6 54.2L256.8 54.5L254.8 55.3L252.9 55.3L254.6 56.5L253.5 59.3L252.5 60L251.7 59.3L252.1 57.9L251.1 57.4L250.4 56.3L251.9 55.8L252.8 54.8L254.4 53.9L255.6 52.8L258.8 52.3L260.6 52.7L262.3 49.8L263.3 50.6L265.7 48.9L266.6 48.3L267.7 46.3L267.4 44.5L268.1 43.5L269.8 43.2L270.7 45.4L270.6 46.7L269.1 48.4L269.1 50ZM56 41.9L55.5 43.2L54.8 42.8L54.4 41.7L54.7 41.1L55.8 40.5L56 41.9ZM273.9 38.6L275 39L276.2 38.3L276.6 40.1L274.2 40.6L272.7 42.2L270.2 41.1L269.3 42.8L267.5 42.9L267.3 41.2L268.1 40L269.8 39.9L270.3 37.7L270.8 36.4L272.7 38.1L273.9 38.6ZM273.5 28L275.1 30.8L272.7 30.3L271.7 32.7L273.3 34.3L273.3 35.5L272 34.5L271 35.7L270.7 34.4L270.8 32.8L270.7 31L271 29.8L271.1 27.6L270.2 26.1L270.3 23.8L271.8 23.1L271.2 22.3L271.9 22.1L272.3 23.2L272.9 24.7L272.8 26.3L273.5 28ZM29.5 25.5L26.7 26.5L24.4 26.2L25.7 24.5L24.8 22.9L27 21.6L28.3 20.9L29.6 20.8L31.4 21.8L30.5 22.9L30.8 24.1L29.5 25.5ZM61.1 20.1L60.1 21.4L58.4 20.5L58.2 19.8L60.6 19.3L61.1 20.1ZM35.7 15.2L33.9 16.9L35.6 16.7L37.4 16.7L36.9 18L35.5 19.5L37.2 19.6L38.7 21.7L39.8 22L40.8 23.8L41.3 24.4L43.3 24.7L43.1 25.8L42.2 26.3L42.9 27.1L41.4 27.9L39.3 27.9L36.5 28.4L35.7 28.1L34.7 28.8L33.2 28.6L32 29.3L31.2 28.9L33.5 27.2L35 26.9L32.5 26.6L32 26L33.7 25.5L32.8 24.6L33.1 23.5L35.5 23.7L35.8 22.7L34.7 21.7L32.7 21.4L32.3 21L32.9 20.3L32.4 19.8L31.5 20.6L31.4 19L30.6 18.2L31.2 16.5L32.4 15.2L33.7 15.3L35.7 15.2ZM17 2.5L16.6 3.6L18.5 4.7L16.4 5.9L11.7 7L10.3 7.3L8.2 7.1L3.6 6.6L5.2 5.8L1.7 5L4.6 4.7L4.5 4.3L1.1 3.9L2.2 2.8L4.6 2.6L7.2 3.7L9.6 2.8L11.7 3.3L14.3 2.4L17 2.5ZM-13 -1.6L-13 -0.3L-13 1.3L-13 2.3L-13 2.7L-13 1.5L-13 1.8L-13 3.3L-13 4L-13 4.2L-13 5.7L-13 6.1L-13 6L-13 5.5L-13 5L-13 4.3L-13 4L-13 4.2L-13 3.7L-13 3.1L-13 3.4L-13 4.2L-13 4.9L313 4.9L313 5.6L313 5.5L313 6.4L313 7.7L313 8.1L313 8.8L313 9.2L313 8.9L313 10.1L313 10.3L313 11.4L313 12.4L313 13.2L313 12L310.2 13.3L309.5 12.7L307.9 13.4L305.7 13.2L305.2 14.3L303.3 15.8L303.3 16.5L305.2 16.8L305 19.2L303.5 19.3L302.8 20.6L303.4 21.3L300.6 22.1L300 24L297.6 24.4L297.1 26L294.8 27.5L294.2 26.4L293.5 24.1L292.6 20.5L293.4 18.2L294.7 17.2L294.8 16.5L297.3 16.1L300.2 14.1L303 12.4L306 11.1L307.3 8.8L305.3 9L304.3 10.3L300.2 12.1L298.9 10.1L294.7 10.6L290.6 13.4L292 14.4L288.3 14.8L285.8 14.9L286 13.8L283.4 13.5L281.4 14.3L276.5 14L271.1 14.5L265.9 17.7L259.7 21.5L262.2 21.7L263 22.7L264.6 23.1L265.6 22.3L267.4 22.4L269.8 24.2L269.8 25.6L268.5 27.2L268.4 29.1L267.7 31.7L265.2 34.1L264.7 35.2L262.5 37.1L260.3 38.9L259.2 39.9L257.1 40.8L256.1 40.9L255 40.1L252.9 41.3L252.6 41.8L252 41.7L251.3 42.3L250.8 42.8L250.9 44L250 44.3L249.7 44.6L249.1 45.1L248.1 45.4L247.4 45.8L247.3 46.5L247.1 46.7L247.8 46.9L248.7 47.7L250.1 49.6L250.5 50.6L250.5 52.5L249.9 53.4L248.4 53.7L247.1 54.4L245.7 54.5L245.5 53.6L245.8 52.4L245.1 50.7L246.3 50.4L245.2 49.1L244.4 48.7L244.2 49.1L243.7 49.2L243.6 48.9L243.2 48.7L242.8 48.5L243.2 47.8L243.6 47.6L243.5 47.3L243.9 46.4L243.8 46.1L242.8 46L242.1 45.5L239.8 46L238.6 46.8L236.8 47.2L237.7 46.4L237.4 45.8L238.7 44.7L237.8 43.9L236.4 44.4L234.5 45.6L233.6 46.6L232 46.7L231.1 47.5L232 48.5L233.3 48.8L233.4 49.5L234.7 50L236.5 48.9L237.9 49.5L239 49.5L239.2 50.4L236.9 50.8L236.2 51.7L234.6 52.5L233.8 53.7L235.5 54.5L236.1 56.1L237.1 57.6L238.2 58.9L238.2 60.1L237.2 60.5L237.6 61.4L238.5 61.9L238.3 63.2L237.9 64.5L237 64.6L235.8 66.4L234.5 68.5L233 70.5L230.7 72L228.5 73.3L226.6 73.5L225.7 74.2L225.1 73.7L224.2 74.5L221.9 75.3L220.2 75.6L219.6 77.3L218.7 77.4L218.3 76.2L218.7 75.6L216.5 75.1L215.8 75.3L213.6 76.7L212.2 78.2L211.9 79.4L213.1 81.1L214.6 83.2L216.1 84.2L217.1 85.5L217.8 88.5L217.6 91.4L216.3 92.4L214.4 93.5L213.1 94.8L211.1 96.3L210.5 95.3L210.9 94.2L209.7 93.3L208.4 93L207.7 92.2L206.9 90.5L205.4 89.8L204.1 89.8L204.3 88.5L202.9 88.5L202.7 90.3L201.9 92.7L201.3 94.1L201.4 95.3L202.5 95.3L203.2 96.8L203.4 98.2L204.4 99.2L205.3 99.3L206.2 100.2L206.5 100.3L207.5 101.3L208.2 102.4L208.3 103.5L208.1 104.2L208.3 104.8L208.4 105.7L209 106.2L209.6 107.6L209.6 108.2L208.4 108.3L206.9 107.1L205 105.8L204.8 105L203.8 103.9L203.6 102.5L203 101.7L203.2 100.5L202.8 99.8L202.2 99.2L201.9 98.4L201.1 97.4L200.3 96.7L200 97.6L199.7 96.7L199.9 95.7L200.4 94.2L200.2 93L200.7 91.7L200.2 90.8L200.3 89L199.6 88.1L199.1 86.2L198.8 84.2L198.1 82.8L197 83.6L195.2 84.8L194.3 84.6L193.3 84.3L193.8 82.3L193.5 80.7L192.2 78.9L192.4 78.3L191.5 78.1L190.3 76.8L189.9 75.9L189.8 75.1L189.5 74.3L188.8 73.4L187.3 73.3L187.4 74L186.9 74.9L186.2 74.5L186 74.8L185.5 74.6L184.9 74.5L184.7 75.1L183.6 75.1L181.6 75.4L181.7 76.6L180.8 77.6L178.5 78.7L176.7 80.6L175.4 81.6L173.8 82.7L173.8 83.4L173 83.8L171.6 84.4L170.8 84.5L170.3 85.7L170.6 87.8L170.7 89.2L170 90.7L170 93.5L169.2 93.6L168.5 94.8L169 95.3L167.5 95.8L166.9 96.9L166.3 97.4L164.7 95.8L164 93.6L163.4 91.9L162.8 91.2L161.9 89.6L161.5 87.6L161.3 86.6L159.8 84.3L159.1 81.2L158.6 79.1L158.6 77.2L158.3 75.6L156 76.6L154.8 76.4L152.7 74.5L153.5 73.9L153 73.2L151.1 71.9L149.9 71.4L149.4 70.3L148.2 69L145.2 69.3L142.5 69.4L140.3 69.6L137.2 69.1L135.5 68.7L133.6 68.5L132.9 66.5L132.2 66.3L130.9 66.5L129.3 67.3L127.3 66.8L125.6 65.5L124.1 65.1L123 63.5L121.8 61.4L120.9 61.6L119.9 61.1L119.3 61.7L118.3 61.7L118.7 62.4L118.5 62.7L119.1 64L119.7 65.4L120.5 65.7L120.8 66.3L121.9 67L122 67.7L121.8 68.2L122 68.7L122.5 69.2L122.7 69.7L122.9 70.1L122.8 68.9L123.3 68.1L123.7 67.9L124.2 68.4L124.2 69.4L123.9 70.3L124.2 71L124.5 70.9L124.5 71.3L125.8 71.1L127.1 71.1L128.1 71.2L129.2 70.1L130.4 69L131.5 68L131.9 67.5L132.1 67.6L132 68.3L131.8 68.6L132 69.9L132.7 71L133.6 71.5L134.8 71.8L135.8 72.1L136.5 73L136.9 73.5L137.5 73.7L137.5 74.1L136.9 75.1L136.7 75.5L136 76L135.4 77.1L134.7 77.1L134.3 77.4L134.1 78.3L134.3 79.4L134.1 79.5L133.4 79.5L132.3 80.1L132.2 80.9L131.8 81.3L130.8 81.3L130.2 81.7L130.2 82.3L129.4 82.8L128.5 82.6L127.4 83.2L126.7 83.3L125.5 83.7L125.2 84.4L125.1 85L123.5 85.7L120.9 86.4L119.5 87.6L118.8 87.7L118.3 87.6L117.3 88.2L116.3 88.5L114.9 88.6L114.5 88.7L114.2 89.1L113.7 89.3L113.5 89.7L112.7 89.6L112.2 89.9L111.1 89.8L110.6 88.8L110.7 87.9L110.4 87.5L110.1 86.3L109.6 85.6L110 85.5L109.8 84.8L110 84.5L109.9 83.8L109.7 83.1L109.2 82.6L109.1 81.9L108.3 81.4L107.4 80L106.9 78.7L105.8 77.6L105.1 77.3L104 75.7L103.8 74.6L103.9 73.7L103 71.9L102.2 71.2L101.3 70.9L100.8 70L100.9 69.6L100.4 68.8L100 68.4L99.3 67.2L98.3 65.9L97.5 64.8L96.7 64.8L97 63.9L97 63.3L97.2 62.7L97.2 62.4L96.7 63.1L96.4 64.3L95.9 65.2L95.5 65.4L95 64.9L94.3 64.2L93.1 61.9L93 62L93.6 63.7L94.6 65.4L95.8 67.9L96.4 68.8L97 69.7L98.4 71.5L98.1 71.8L98.2 72.8L100 74.3L100.3 74.6L100.8 76.2L100.5 76.5L100.7 78.1L101.3 80.1L101.9 80.5L102.8 81.1L103.8 83L104.2 84.5L105.1 85.2L107.3 86.8L108.2 87.7L109.1 88.6L109.6 89.2L110.4 89.7L110.8 90.2L110.7 90.9L109.8 91.2L110.5 91.7L111 92L111.4 92.7L112.1 93.3L112.9 93.3L114.4 92.9L116.2 92.7L117.6 92.2L118.4 92.1L119 91.8L119.9 91.8L120.4 91.7L121.2 91.5L122 91.3L122.8 90.8L123.4 90.8L123.5 91.2L123.3 92.2L123.3 93L123 93.6L122.5 95.4L121.7 97.2L120.7 99.2L119.3 101.6L118 103.4L116.1 105.6L114.4 107L112 108.6L110.5 109.8L108.7 111.8L108.3 112.6L108 113L106.8 113.6L106.4 114.3L105.8 114.4L105.6 115.6L105.1 116.2L104.8 117.3L104.1 117.9L103.4 119.9L103.5 120.8L104.5 121.4L104.5 121.8L104.1 122.8L104.2 123.3L104.1 124L104.7 125L105.3 126.6L105.9 127L106.2 127.7L106.1 129.3L106.3 130.8L106.4 133.3L106.7 134.1L106.2 135.3L105.5 136.4L104.5 137.4L103 138L101.2 138.8L99.4 140.5L98.8 140.8L97.6 142L96.9 142.4L96.8 143.5L97.6 144.7L97.9 145.7L97.9 146.2L98.2 146.1L98.2 147.7L97.9 148.4L98.3 148.7L98 149.4L97.4 150L96 150.5L94.1 151.4L93.4 152L93.5 152.7L93.9 152.8L93.8 153.6L93.4 154.8L93.2 156.2L92.8 156.9L91.7 157.7L91.3 158L90.7 158.8L90.2 159.6L89.3 160.8L87.4 162.4L86.3 163.4L85.1 164.2L83.4 164.8L82.6 164.9L82.3 165.3L81.4 165.1L80.6 165.4L78.8 165.1L77.8 165.3L77.1 165.2L75.5 165.8L74.1 166.1L73.1 166.7L72.3 166.7L71.7 166.2L71.1 166.1L70.4 165.4L70.3 165.6L70.1 165.2L70.1 164.2L69.6 163.2L70.1 162.9L70.1 161.6L69 160.1L68.2 158.7L67 156.6L65.8 155.4L65.2 154.2L64.8 152.6L64.4 151.4L63.9 149L63.9 147L63.7 146.1L63 145.5L62.2 144.1L61.3 142.2L61 141.2L59.7 139.6L59.6 138.3L59.4 137.3L59.6 135.9L60.2 134.4L60.3 133.7L60.8 132.2L61.2 131.6L62.1 130.5L62.7 129.8L62.8 128.6L62.7 127.7L62.2 127.1L61.8 126.1L61.4 125.1L61.5 124.8L62 124.2L61.5 122.6L61.2 121.5L60.4 120.5L60.5 120.2L60.3 119.7L59.9 118.4L58.5 116.7L56.9 115.1L55.8 113.7L54.8 112.1L54.9 111.5L55.2 111L55.6 109.8L55.9 108.6L55.6 108.4L56.2 106.6L56.4 105.3L55.8 104.2L55.1 103.9L54.7 103.2L54.3 103L54.3 102.5L52.6 103.1L52 103L51.4 103.4L50.1 103.4L49.2 102.3L48.7 101.2L47.6 100.1L46.3 100.1L44.9 100.1L43.6 100.3L42.3 100.7L39.7 101.6L38.8 102.2L37.4 102.6L35.9 102.2L35.2 102.2L34 101.9L33 101.9L31.1 102.2L30 102.6L28.3 103.2L28 103.2L27.6 103.2L25.9 102.4L24.5 101.2L23.1 100.3L22 99.3L21.6 99.1L20.4 98.5L19.5 97.6L19.3 97L19.1 95.8L18.3 94.9L17.7 94.2L17.3 94L16.9 93.7L16.7 93L16.5 92.6L16 92.4L15.1 91.7L14.5 91.6L14.1 91.1L14.1 90.9L13.6 90.5L13.5 90.2L13.2 88.9L13.4 88.2L12.8 87L12 86.4L12.7 86.1L13.5 84.9L13.8 84.1L13.7 83.2L14.2 82.4L14.4 80.9L14.2 79.3L14 78.5L14.1 77.7L13.7 76.9L12.9 76.2L12.9 75.5L13 74.8L13.6 74.3L14.2 73.5L14.1 72.9L14.6 71.8L15.5 70.8L16.1 70.5L16.5 69.6L16.5 68.7L17.1 67.7L18.2 67.1L19.2 65.4L20.1 64.8L21.6 64.6L22.9 63.5L23.7 63.1L25 61.7L24.6 59.7L25.2 58.3L25.5 57.5L26.5 56.4L28.1 55.6L29.3 55L30.4 53.3L30.9 52.3L32.1 52.3L33.1 53L34.6 52.9L36.3 53.2L37 53.2L38.6 52.4L40.3 52.1L41.4 51.4L42.9 50.9L45.7 50.6L48.3 50.5L49.2 50.7L50.7 50.1L52.4 50.1L53.1 50.5L54.2 50.4L56 49.7L57.1 49.9L57 50.7L58.4 50.1L58.5 50.4L57.7 51.2L57.7 52L58.3 52.4L58.1 53.8L57 54.6L57.3 55.5L58.1 55.5L58.6 56.3L59.2 56.5L61.1 57.1L61.8 57L63.1 57.2L65.3 57.9L66 59.4L67.5 59.7L69.8 60.4L71.5 61.2L72.3 60.8L73.1 60L72.7 58.8L73.2 58L74.4 57.2L75.5 57L77.7 57.3L78.2 58.1L78.8 58.1L79.3 58.4L81 58.5L81.4 59.1L83.5 59.1L85.1 59.5L86.7 60L87.4 60.2L88.7 59.7L89.3 59.2L90.8 59.1L91.9 59.3L92.4 60.1L92.7 59.6L94 60L95.3 60.1L96.1 59.6L96.6 59.1L96.5 59L96.9 58.3L97.2 57L97.5 56.6L98.1 55.3L98.9 54.1L98.8 52.8L99.2 52.2L98.6 51.4L99.2 50.8L98.2 51L96.8 50.6L95.7 51.5L93.3 51.7L91.9 50.8L90.2 50.8L89.8 51.5L88.7 51.7L87.1 50.8L85.4 50.8L84.4 49.2L83.2 48.3L84 47.1L83 46.3L84.8 44.7L87.3 44.7L88 43.4L91 43.6L93 42.6L94.9 42.1L97.6 42.1L100.4 43.2L102.7 43.9L104.6 43.6L106 43.8L107.9 42.9L108.2 42.2L107.8 41.1L106.8 40.5L105.9 40.3L105.3 39.8L103.3 38.5L101.4 37.9L100 36.9L101.2 36.6L102.5 35.3L101.6 34.6L104 34L104 33.6L102.5 33.9L101.2 34L100.1 34.5L98.6 34.6L97.2 35.2L97.3 36.2L98.1 36.6L99.8 36.5L99.5 37.1L97.7 37.4L95.5 38.3L94.6 38L94.9 37.2L93.2 36.8L93.5 36.5L95 35.9L94.5 35.5L92 35.1L91.9 34.5L90.4 34.7L89.8 35.6L88.5 36.8L88.6 37.2L87.8 37.6L87.3 37.4L86.8 39.4L86 40.1L85.4 41.2L85.9 42.1L86.1 42.8L87.6 43.3L87.3 43.7L85.3 43.8L84.6 44.3L83.3 45.2L82.8 44.4L82.8 44.1L81.8 44L81 43.9L79 44.3L80.1 45.2L79.3 45.5L78.4 45.5L77.5 44.6L77.2 45L77.6 46L78.4 46.7L77.8 47.1L78.7 47.8L79.5 48.3L79.5 49.2L78 48.8L78.5 49.6L77.5 49.8L78.1 51.2L77 51.2L75.7 50.5L75.1 49.2L74.8 48.1L74.2 47.4L73.3 46.5L73.2 46L72.9 45.9L72.9 45.5L72 45L71.9 44.2L72 43.1L72.2 42.6L72 42.4L71.6 42.2L71.2 41.7L70.5 41.4L68.9 40.8L68 40.2L66.5 39.7L65.2 38.5L65.5 38.4L64.7 37.7L64.7 37.2L63.7 36.9L63.2 37.6L62.7 37.1L62.7 36.5L62.8 36.5L63.1 36.3L61.9 36.1L60.5 36.7L60.6 37.5L60.4 37.9L61 38.8L62.5 39.6L63.3 40.9L65.1 42.2L66.4 42.2L66.8 42.6L66.3 42.9L67.8 43.5L69 44L70.3 44.8L70.5 45.1L70.2 45.7L69.3 45L67.9 44.7L67.2 45.7L68.4 46.3L68.2 47.2L67.5 47.3L66.7 48.7L66 48.8L66 48.3L66.3 47.4L66.7 47.1L66 46.1L65.5 45.3L64.9 45.1L64.4 44.4L63.3 44.1L62.6 43.5L61.4 43.4L60.2 42.6L58.7 41.6L57.6 40.7L57.1 39L56.3 38.9L55 38.3L54.2 38.5L53.3 39.3L52.6 39.4L51.1 40.3L47.9 39.9L45.6 40.4L45.4 41.4L45.5 42.3L43.9 43.4L41.9 43.8L41.7 44.3L40.7 45.2L40.1 46.5L40.7 47.5L39.8 48.2L39.4 49.2L38.2 49.6L37.1 50.8L35 50.8L33.5 50.8L32.4 51.4L31.8 52L31 51.8L30.4 51.3L30 50.4L28.5 50.1L27.8 50.5L26.9 50.3L26.1 50.5L26.4 49.2L26.2 48.2L25.5 48.1L25.1 47.5L25.2 46.4L25.9 45.8L26 45.1L26.3 44.2L26.3 43.5L26 42.9L25.9 42.4L26 41.2L25.3 40.5L27.6 39.3L29.6 39.6L31.8 39.6L33.5 39.9L34.8 39.8L37.5 39.9L38.3 38.9L38.6 35.7L36.9 34L35.7 33.1L33.3 32.5L33.1 31.3L35.2 31L37.9 31.4L37.4 29.6L38.9 30.2L42.7 29L43.2 27.7L44.6 27.3L45.9 27L46.7 26.6L48.2 24.2L50.4 23.5L51.7 23.5L52.1 23.2L53.4 23.1L53.7 23.5L54.8 22.7L54.4 22.1L54.4 21.1L53.7 20.2L53.7 18.6L53.9 18.1L54.4 17.7L55.8 17.6L56.4 17.1L57.7 16.7L57.6 17.5L57.2 18L57.4 18.5L58.2 18.7L57.8 19.3L57.4 19.2L56.2 20.3L56.6 21.1L56.7 21.7L58.3 22.1L58.3 22.7L59.9 22.4L60.8 21.9L62.7 22.6L63.4 23.1L64.5 22.6L67.1 21.9L69.1 21.3L70.7 21.6L70.9 22L72.4 22L72.8 21.3L75 20.8L74.7 19.4L74.7 18.2L75.5 17.2L77.1 16.6L78.4 17.8L79.7 17.8L80 16.6L80.2 15.6L79.6 15.8L78.5 15.2L78.4 14.3L80.4 13.8L82.5 13.6L84.2 13.9L85.9 13.8L87.8 12.9L86.1 12.2L83.1 12.3L80.3 12.9L77.6 13.2L76.7 12.3L75.1 11.8L75.5 10.2L74.7 8.7L75.5 7.8L76.9 6.8L80.6 5L81.7 4.7L81.6 4L79.3 3.2L76.5 3.7L74.9 4.8L75.2 5.8L72.6 7.1L69.5 8.5L68.3 10.8L69.5 11.9L71 12.8L69.5 14.7L67.8 15L67.2 17.8L66.3 19.3L64.3 19.1L63.4 20.4L61.5 20.5L61 19L59.7 17.1L58.4 14.8L57.3 13.8L54.1 15.7L52 16.1L49.7 15.3L49.1 13.5L48.6 9.8L50.1 8.7L54.4 7.4L57.6 5.7L60.6 3.4L64.5 0.3L67.2 -0.9L71.6 -2.9L75.2 -3.7L77.9 -3.6L80.3 -4.9L83.3 -4.8L86.2 -5.2L91.3 -4L89.2 -3.5L91 -2.5L92.6 -3.1L95.3 -2.1L99.8 -1.7L105.9 0.1L107.1 0.9L107.2 2L105.4 2.8L102.8 3.2L95.5 2L94.4 2.2L97 3.4L97.2 5.8L99.3 6.3L100.6 6.7L100.8 5.9L99.8 5.2L100.8 4.6L104.7 5.6L106.1 5.2L105 4.1L108.8 2.5L110.3 2.6L111.8 3.1L112.8 2L111.4 1L112.2 0.1L111 -0.9L115.5 -0.4L116.5 0.5L114.4 0.7L114.4 1.6L115.7 2.2L118.2 1.8L118.6 0.8L122 0L127.7 -1.4L128.9 -1.3L127.3 -0.3L129.3 -0.2L130.4 -0.7L133.5 -0.8L135.9 -1.4L137.7 -0.5L139.6 -1.5L137.9 -2.5L138.7 -3L143.5 -2.5L145.8 -2L151.6 -0.1L152.7 -1L151.1 -1.9L151 -2.2L149.1 -2.4L149.6 -3.1L148.7 -4.4L148.7 -4.9L151.7 -6.4L152.7 -7.9L154 -8.2L158.2 -7.7L158.6 -6.8L157.1 -5.5L158.1 -5L158.6 -3.9L158.2 -1.7L160 -0.7L159.3 0.4L156.1 2.7L158 3L158.6 2.4L160.4 2L160.8 1.2L162.2 0.4L161.3 -0.5L162.1 -1.6L160.3 -1.7L159.9 -2.6L161.2 -4.3L159.1 -5.6L162 -6.7L161.6 -7.8L162.4 -7.9L163.3 -7L162.6 -5.4L164.4 -5.1L163.6 -6.3L166.3 -6.9L169.7 -7L172.7 -6.1L171.3 -7.4L171.1 -9.2L173.9 -9.5L177.8 -9.4L181.3 -9.6L180 -10.5L181.9 -11.5L183.8 -11.6L186.9 -12.4L191.2 -12.6L191.7 -13L196 -13L197.3 -12.8L201 -13L203.9 -13L204.4 -13L205.9 -13L209.8 -13L212.5 -13L210.3 -13L214 -13L214.4 -13L215.9 -13L220.7 -13L224.3 -13L225.6 -12.7L225.2 -11.9L223.4 -11.4L219.2 -10.5L217.9 -10L220 -9.8L222.4 -9.4L223.8 -9.7L224.6 -8.7L225.4 -9.1L227.9 -9.3L233.2 -9.1L233.5 -8.3L240.3 -8.1L240.4 -9.3L243.9 -9L246.4 -9L249.1 -8.2L249.8 -7.1L248.9 -6.5L250.9 -5.2L253.4 -4.5L255 -6.2L257.6 -5.5L260.4 -5.9L263.5 -5.4L264.7 -5.9L267.4 -5.7L266.2 -7.2L268.3 -7.9L283 -6.8L284.4 -5.8L288.6 -4.6L295.1 -4.9L298.4 -4.6L299.7 -4L299.5 -2.8L301.5 -2.3L303.7 -2.7L306.6 -2.7L309.6 -2.4L312.7 -2.6L313 -1.1L313 -1.6L313 -2.7L313 -3.4L313 -2.9L313 -3L313 -2.3L-13 -1.6ZM120.2 43.3L121 44.5L121.8 44.6L122.3 45L120.9 45.1L120.6 46.4L120.4 46.9L119.8 47.3L119.8 48.1L120.3 49.3L121.9 49.7L123 50.5L125.3 50.8L127.8 50.3L128 49.9L127.7 48.8L127.9 47.1L126.7 46.6L127.1 45.4L126 45.4L126.3 44L127.9 44.4L129.3 43.9L128.1 42.9L127.7 42L126.3 42.4L126.2 43.6L125.7 42.5L125.6 42.1L126 41.4L125.7 40.9L123.8 40.3L123.1 38.9L122.2 38.5L122.1 37.9L123.7 38.1L123.8 36.9L125.1 36.6L126.6 36.9L126.8 35.3L126.6 34.3L124.9 34.4L123.6 34L121.7 34.7L120.2 35L119.4 36L117.9 36.3L116.2 37.9L117.7 39.5L117.6 40.6L119.3 42.5L120.2 43.3ZM133.8 -4.4L132.9 -4.3L127.6 -4.5L127.2 -5.2L124.2 -5.6L124 -6.5L125.6 -6.9L125.6 -7.7L128.8 -9.1L127.3 -9.3L131.2 -10.7L130.8 -11.5L134.4 -12.3L139.7 -13L145.1 -13L147.9 -13L151.1 -13L152.2 -13L151.1 -13L145.4 -12.5L140.4 -11.8L135.4 -10.2L133 -8.6L130.4 -7.1L130.7 -5.7L133.8 -4.4ZM-3.4 -13L6.7 -13L3.7 -13L-2.5 -13L-11.2 -13L-10.4 -13L-4.6 -13L0.3 -13L3.4 -13L4.8 -13L3 -13L7.1 -13L15 -13L19.8 -13L20.7 -13L14.1 -13L13.2 -13L8 -13L11.8 -13L9.9 -13L8.6 -13L10.6 -13L8 -13L5.4 -13L8.4 -13L8.8 -11.8L7 -11.6L9.1 -10.2L5.5 -10.1L7.4 -9.4L6.9 -8.9L4.6 -8.6L2.3 -8.6L4.4 -7.5L4.4 -6.8L1.2 -7.5L0.3 -7L2.5 -6.6L4.7 -5.6L5.3 -4.3L2.4 -4L1.1 -4.6L-0.9 -5.6L-0.3 -4.5L-2.2 -3.6L2.1 -3.5L4.3 -3.5L-0 -2L-4.5 -0.8L-9.2 -0.2L-11 -0.2L-12.7 0.4L-13 2.1L-13 3.3L-13 3.7L-13 4.1L-13 5.1L-13 6.3L-13 7.3L-13 8.6L-13 9.9L-13 11.2L-13 12.8L-13 12.9L-13 11.6L-13 10.7L-13 9.1L-13 7.1L-13 6L-13 4.6L-13 3.1L-13 1.9L-13 1.3L-13 -0.6L-13 -1.2L-13 -1.9L-13 -3.1L-13 -2.6L-13 -2.3L-13 -2.1L-13 -2.6L-13 -3.7L-13 -4.6L-13 -4.2L-13 -5.2L-13 -5.8L-13 -5.5L-13 -5.9L-13 -7.4L-13 -8L-13 -9.2L-13 -10.9L-13 -11.5L-13 -12.2L-13 -13L-3.4 -13Z";
function mapSVG(m){
  const pins = m.pins, n = pins.length, W = 300, H = 191.4, K = 300 / 185;
  const P = p => [(p.lon + 25) * K, (68 - p.lat) * K];
  const pts = pins.map(P);
  let route = "", legs = "";
  pts.forEach(([x, y], k) => { if (!k){ route += `M${x} ${y}`; return; }
    const [px, py] = pts[k - 1], mx = (px + x) / 2, my = (py + y) / 2, len = Math.hypot(x - px, y - py), bx = mx + (y - py) / len * len * .16, by = my - (x - px) / len * len * .16;
    route += `Q${bx.toFixed(1)} ${by.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    if (pins[k].leg) legs += `<text class="mleg" x="${(mx + bx) / 2 + 4}" y="${(my + by) / 2 - 5}">${esc(pins[k].leg)}</text>`; });
  const grid = [-20, 0, 20, 40, 60, 80, 100, 120, 140].map(l => `M${(l + 25) * K} 0V${H}`).join("") + [60, 40, 20, 0, -20, -40].map(l => `M0 ${(68 - l) * K}H${W}`).join("");
  const stops = pins.map((p, k) => { const [x, y] = pts[k], left = p.side === "left";
    return `<g class="mstop"><text class="mcode" x="${x + (left ? -11 : 11)}" y="${y + 1}" text-anchor="${left ? "end" : "start"}">${esc(p.n)}</text>${p.at ? `<text class="mcity" x="${x + (left ? -11 : 11)}" y="${y + 9}" text-anchor="${left ? "end" : "start"}">${esc(p.at)}</text>` : ""}</g><g class="mpin" data-k="${k}" role="button" tabindex="0" aria-label="${esc(p.n)}"><circle cx="${x}" cy="${y}" r="7"/><text x="${x}" y="${y + 3}" text-anchor="middle" font-family="Commissioner, sans-serif" font-size="8.5" font-weight="700">${k + 1}</text></g>`; }).join("");
  return `<svg viewBox="0 12 ${W} ${H - 12}" class="routemap" role="img" aria-label="${esc(m.title)}"><rect width="${W}" height="${H}" fill="var(--sea, #DCE6EA)"/><path class="mgrid" d="${grid}"/><path class="mland" d="${LAND}"/><path class="mroute" d="${route}"/>${legs}${stops}${m.total ? `<text class="mtotal" x="8" y="${H - 8}">${esc(m.total)}</text>` : ""}</svg>`;
}
// An analogue clock showing a time.
function clockSVG(h, m){
  const a = (h % 12 + m / 60) * 30, b = m * 6;
  const hand = (deg, len, w) => `<line x1="50" y1="50" x2="${50 + len * Math.sin(deg * Math.PI / 180)}" y2="${50 - len * Math.cos(deg * Math.PI / 180)}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/>`;
  const ticks = [...Array(12)].map((_, k) => `<line x1="50" y1="8" x2="50" y2="${k % 3 ? 13 : 17}" stroke="currentColor" stroke-width="${k % 3 ? 1.2 : 2.4}" transform="rotate(${k * 30} 50 50)"/>`).join("");
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="var(--page)" stroke="currentColor" stroke-width="2.5"/>${ticks}${hand(a, 24, 4)}${hand(b, 36, 2.4)}<circle cx="50" cy="50" r="3" fill="currentColor"/></svg>`;
}

/* Family trees. An ancestry tree is one person with parents, who have
   parents, and so on; it can be drawn as branches (a tree growing up
   from the person) or as a fan (rings of generations). A team tree grows
   from where a company started into its teams, one dot per person. */
function treeDepth(n){ return n.p ? 1 + Math.max(...n.p.map(treeDepth)) : 0; }
// A pedigree chart, the way a genealogist sets one: the person on the left,
// each older generation in its own column to the right, every name on its
// own rule, joined by square brackets. One side of the family is drawn in
// one colour and the other side in a second, so the two can be told apart.
function branchesSVG(root){
  const D = Math.min(3, treeDepth(root)), H = 312;
  const X = D === 3 ? [4, 86, 168, 248] : D === 2 ? [6, 118, 226] : [10, 170], Wd = D === 3 ? [70, 70, 68, 68] : D === 2 ? [96, 92, 88] : [130, 130];
  const NF = [13, 11, 9.6, 8.6], RF = [6.4, 6, 5.6, 5.2], rows = 2 ** D, step = (H - 20) / rows;
  const Y = (g, i) => 12 + step * (2 ** (D - g)) * (i + .5);
  const side = (g, i) => g === 0 ? "root" : (i < 2 ** g / 2 ? "a" : "b");
  let lines = "", nodes = "";
  function walk(n, g, i){
    const x = X[g], y = Y(g, i), w = Wd[g], sd = side(g, i);
    if (g < D) (n.p || []).forEach((par, k) => {
      const j = i * 2 + k, py = Y(g + 1, j), mx = (x + w + X[g + 1]) / 2, r = Math.min(5, Math.abs(py - y)), up = py < y ? -1 : 1;
      lines += `<path class="tb tb-${side(g + 1, j)}" d="M${x + w} ${y}H${mx - r}Q${mx} ${y} ${mx} ${y + up * r}V${py - up * r}Q${mx} ${py} ${mx + r} ${py}H${X[g + 1]}"/>`;
      walk(par, g + 1, j);
    });
    const two = n.n.includes(" & "), parts = two && g === 0 ? n.n.split(" & ") : [n.n];
    const name = parts.map((t, k) => `<text class="tname" x="${x + 1}" y="${y - 4 - (parts.length - 1 - k) * (NF[g] + 1)}" font-size="${NF[g]}">${esc(t)}${two && !k ? " &amp;" : ""}</text>`).join("");
    nodes += `<g class="tn tn-${sd}">${g === 0 ? `<circle class="pdot" cx="${x + w}" cy="${y}" r="2.6"/>` : ""}<path class="prule" d="M${x} ${y}H${x + w}"/>${name}${n.r ? `<text class="trel" x="${x + 1}" y="${y + RF[g] + 3}" font-size="${RF[g]}">${esc(n.r.toUpperCase())}</text>` : ""}</g>`;
  }
  walk(root, 0, 0);
  return `<svg viewBox="0 0 320 ${H}" class="tree-svg pedigree" role="img" aria-label="Family tree">${lines}${nodes}</svg>`;
}
function fanSVG(root){
  const cx = 150, cy = 150, ring = [0, 30, 70, 108, 144], D = Math.min(3, treeDepth(root));
  let out = "";
  const arc = (r1, r2, a1, a2) => { const P = (r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
    const [x1, y1] = P(r2, a1), [x2, y2] = P(r2, a2), [x3, y3] = P(r1, a2), [x4, y4] = P(r1, a1);
    return `M${x1} ${y1}A${r2} ${r2} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 0 0 ${x4} ${y4}Z`; };
  function walk(n, g, i){
    if (g > 0){
      const span = Math.PI / 2 ** g, a1 = Math.PI - i * span, a2 = a1 - span, am = (a1 + a2) / 2, rm = (ring[g] + ring[g + 1]) / 2;
      const deg = 90 - am * 180 / Math.PI;
      out += `<g class="fn fn-${i < 2 ** g / 2 ? "a" : "b"} g${g}"><path d="${arc(ring[g] + 1, ring[g + 1] - 1, a1, a2)}"/><text transform="translate(${cx + rm * Math.cos(am)} ${cy - rm * Math.sin(am)}) rotate(${g < 3 ? deg : deg - 90})" text-anchor="middle" font-size="${[0, 8, 6.5, 5][g]}"><tspan x="0" dy="0">${esc(n.n)}</tspan>${n.r && g < 3 ? `<tspan class="trel" x="0" dy="1.2em">${esc(n.r)}</tspan>` : ""}</text></g>`;
    }
    if (g < D) (n.p || []).forEach((par, k) => walk(par, g + 1, i * 2 + k));
  }
  walk(root, 0, 0);
  return `<svg viewBox="0 0 300 160" class="tree-svg fan" role="img" aria-label="Family tree as a fan">${out}<g class="fn fn-root"><path d="M${cx - 29} ${cy}A29 29 0 0 1 ${cx + 29} ${cy}Z"/><text x="${cx}" y="${cy - 9}" text-anchor="middle" font-size="9">${esc(root.n)}</text></g></svg>`;
}
// How a team grew: one dot per person, one column per year. The last
// column is coloured by team, and the key under the chart names each team.
function teamSVG(t){
  const W = 220, G = t.growth || [[t.root.n, 4]], cols = G.length, per = 4, d = 6.6, base = 150, cw = (W - 16) / cols;
  const teams = [{ n:"Founders", count:G[0][1] }, ...t.branches], last = [];
  teams.forEach((b, k) => { for (let i = 0; i < b.count; i++) last.push(k); });
  let out = "";
  G.forEach(([year, count], c) => {
    const x0 = 8 + c * cw + (cw - per * d) / 2 + d / 2, isLast = c === cols - 1;
    for (let i = 0; i < count; i++)
      out += `<circle class="${isLast ? "tc" + (last[i] ?? 0) : i < G[0][1] ? "tc0" : "tcx"}" cx="${x0 + (i % per) * d}" cy="${base - 5 - Math.floor(i / per) * d}" r="2.5"/>`;
    const top = base - 5 - Math.floor((count - 1) / per) * d;
    out += `<text class="tcount" x="${8 + c * cw + cw / 2}" y="${top - 8}" text-anchor="middle">${count}</text><text class="tyear" x="${8 + c * cw + cw / 2}" y="${base + 12}" text-anchor="middle">${esc(year)}</text>`;
  });
  const key = teams.map((b, k) => { const col = k % 2, row = Math.floor(k / 2), x = 14 + col * 104, y = base + 34 + row * 15;
    return `<circle class="tc${k}" cx="${x}" cy="${y - 3}" r="4"/><text class="tkey" x="${x + 9}" y="${y}">${esc(b.n)}</text><text class="tkeyn" x="${x + 92}" y="${y}" text-anchor="end">${b.count}</text>`; }).join("");
  return `<svg viewBox="0 54 ${W} 182" class="tree-svg team" role="img" aria-label="Team growth, one dot per person"><path class="taxis" d="M6 ${base}H${W - 6}"/>${out}<text class="tcap" x="14" y="${base + 22}">${esc(t.root.sub)}</text>${key}</svg>`;
}

const COMPANY_CHAPTERS = [
  { num:"I", when:"2019", title:"Two laptops and a folding table", sub:"The garage", photo:"garage", cap:"The garage, week one · Mamá’s car parked outside", voice:null, tone:"sun",
    comic:{ title:"Year one, in the garage", layout:"grid", panels:[
      { art:"garagec", wide:true, cap:"2019. Four founders, one garage, zero customers.", say:"We start Monday." },
      { art:"smoke", cap:"Diego’s laptop dies. Again.", sfx:"FZZT!" },
      { art:"mama", cap:"9 p.m. Mamá arrives with empanadas.", say:"Eat first. Then save the world." },
      { art:"argue", cap:"3 a.m. Two hours arguing about the name." },
      { art:"demo", cap:"Week twelve. The first demo — to ourselves.", sfx:"YES!" } ] },
    behind:"Out of the frame: Mamá, bringing empanadas every evening and pretending not to listen to the arguments.",
    story:[["What happened","Four of us, a borrowed garage and an idea we could explain in one sentence but not sell in ten."],["What I felt","Free, and slightly terrified. Every decision was ours, which meant every mistake was too."]],
    lesson:"Start before you feel ready. You will never feel ready." },
  { num:"II", when:"2020", title:"The twelfth question", sub:"Eleven nos", photo:null, voice:"v_c_inv", tone:"berry",
    tally:{ title:"Eleven nos, and one question", nos:[["Fund A","too early"],["Fund B","market too small"],["Angel C","no traction"],["Fund D","not our thesis"],["Fund E","come back with revenue"],["Angel F","the team is too young"],["Fund G","who would buy this?"],["Fund H","crowded space"],["Fund I","we passed in four minutes"],["Fund J","no reply"],["Fund K","maybe next year"]], q:"Before I say no — who is your customer, really?" },
    story:[["What happened","The twelfth investor also said no — but first she asked who our customer really was. We argued about it in the lift, all the way down."],["What we tried","We wrote down every question we had failed to answer that year, and built the next version to answer them."]],
    lesson:"A no is a free lesson. Collect enough of them and they become the plan." },
  { num:"III", when:"2022", title:"The month we nearly missed it", sub:"Payroll", photo:null, voice:"v_c_sofia", tone:"night",
    inside:{ title:"What we didn’t tell the team", kind:"secret", lid:{ art:"payslip", label:"Open" }, layers:[
      { h:"What the team saw", t:"A normal Friday. Salaries in on time. Pizza.", lid:{ icon:"head", label:"What we knew" } },
      { h:"What only the four of us knew", t:"Nine days of cash. A loan signed on Wednesday night against Diego’s flat.", lid:{ icon:"heart", label:"What I told Mamá" } },
      { h:"What I told Mamá", t:"That it was fine. She knew it wasn’t. She sent empanadas anyway." } ] },
    story:[["What happened","A customer paid ninety days late and the bank account went quiet. We had nine days before payroll."],["What we tried","We called every customer who owed us anything, and two of us skipped our own salaries."]],
    lesson:"Cash is the oxygen. Watch it like you watch your breathing." },
  { num:"IV", when:"2021", title:"A stranger paid us", sub:"The day it worked", photo:"firstsale", cap:"₹2,400, from someone none of us had ever met", voice:null, tone:"teal",
    comic:{ title:"6:12 p.m., a Tuesday", layout:"splash", panels:[
      { art:"salec", cap:"6:12 p.m. A notification nobody expected.", sfx:"PING!" },
      { art:"who", cap:"Who is it?", say:"Nobody we know!" },
      { art:"taped", cap:"Printed. Taped to the wall." },
      { art:"pizza", cap:"That night: one pizza, four forks." },
      { art:"demo", cap:"The company was real." } ] },
    behind:"We screenshotted it, printed it, and taped it above the folding table. It is still there.",
    story:[["What happened","Not a friend, not a cousin. A stranger found us, used it, and paid."],["What I felt","Like the company was real for the first time."]],
    lesson:"Talk to customers before the deck, not after." }
];
const MILES_CHAPTERS = [
  { num:"0", when:"Day 0", title:"Twenty-three kilos of a whole life", sub:"The one-way ticket", photo:"suitcase", cap:"Twenty-three kilos exactly. I weighed it four times.", voice:"v_l_mum", tone:"sun",
    behind:"What didn’t fit: my guitar, Dad’s old jumper, and the dog, who sat on the case all morning.",
    story:[["What happened","A one-way ticket, Dublin to Melbourne, and a suitcase that weighed exactly what the airline allowed."],["What I felt","Brave at the gate. Not so brave at the window seat."]],
    lesson:"Pack less. You are bringing more than fits in the case." },
  { num:"1", when:"Week 1", title:"Nobody here knows your name", sub:"Arrivals", photo:null, voice:"v_l_liam", tone:"teal",
    map:{ title:"Dublin to Melbourne", total:"Two flights · one bench · two sunrises", pins:[
      { n:"Dublin", lon:-6.26, lat:53.35, at:"Sunday, 21:10", t:"Mum at the gate, pretending not to cry. Twenty-three kilos." },
      { n:"Dubai", lon:55.3, lat:25.25, leg:"7 h 40 min", t:"Four hours on a bench, eating the sandwiches she packed." },
      { n:"Melbourne", lon:144.96, lat:-37.81, side:"left", at:"Tuesday, 06:25", leg:"13 h 25 min", t:"Thirty degrees in March. Nobody here knows my name." } ] },
    story:[["What happened","Thirty degrees in March, a room above a laundrette, and a phone full of people asleep on the other side of the world."],["What I tried","Learning the tram map before I learned anyone’s name."]],
    lesson:"Arriving takes longer than the flight." },
  { num:"4", when:"Month 4", title:"Dark at four o’clock", sub:"The first winter", photo:null, voice:null, tone:"night",
    scene:{ art:"tram", said:"Dark at four o’clock, waiting for the 86, the only person at the stop.", by:"Liam" },
    story:[["What happened","Dark when I left work, dark when I woke. I knew the barista’s order better than she knew my name."],["What I tried","One month of saying yes to everything: five-a-side, a terrible book club, a colleague’s cousin’s birthday. Two of those stuck."]],
    lesson:"Loneliness isn’t being alone. It’s being unknown. The cure is one person at a time." },
  { num:"9", when:"Month 9", title:"A word that changed its meaning", sub:"Two homes", photo:null, voice:null, tone:"pink",
    clocks:{ title:"Every Sunday, at the same moment", a:{ city:"Dublin", h:8, m:0, note:"Mum is putting the kettle on." }, b:{ city:"Melbourne", h:18, m:0, note:"I’m on the 86, ringing home." } },
    story:[["What happened","I said “home” and meant my flat. Then I said it again and meant Mum’s kitchen. Both were true."],["What I’d do differently","Call home on Sundays from the start. Guilt grows quietly in the gap between calls."]],
    lesson:"Home is not a place you left. It’s a thing you learn to carry, and to build twice." }
];
const US_CHAPTERS = [
  { num:"1", when:"6:40 p.m.", title:"Two tickets, one nervous playlist", sub:"The train there", photo:null, voice:"v_us_hello", tone:"pink",
    spread:{ art:"train", line:"A window that wouldn’t stop showing us the sunset, and two coffees going cold." },
    story:[["What happened","We met at the station because neither of us wanted to be late. We were both twenty minutes early."],["What I noticed","She had made a playlist for the train. He pretended he hadn’t."]],
    lesson:"Arrive early to the things that matter." },
  { num:"2", when:"7:30 p.m.", title:"Three hours like twenty minutes", sub:"The table by the window", photo:null, voice:"v_c_cam", tone:"sun",
    inside:{ title:"What we kept from table five", kind:"keepsakes", lid:{ label:"Pull" }, layers:[
      { h:"The receipt", t:"2 × the wrong dish · 1 dessert to share · €61.40", look:"receipt" },
      { h:"The napkin", t:"His map of the walk back, drawn in biro, with an X where we stopped.", look:"napkin" },
      { h:"Two train tickets", t:"Saturday 18:40 · one way each. We came back together.", look:"ticket" } ] },
    story:[["What happened","Dinner at the little place by the harbour, the one with six tables. We ordered wrong and shared both plates anyway."],["What I noticed","She argues with her hands. He listens with his whole face."]],
    lesson:"Pay attention — you will want this later." },
  { num:"3", when:"9:00 p.m.", title:"Everything except the weather", sub:"What we talked about", photo:null, voice:null, tone:"teal",
    twov:{ title:"The same evening, from both chairs", a:{ who:"Camille remembers", text:"He pretended he’d read Anna Karenina. He hadn’t. He knew I knew. We talked about it for forty minutes anyway." }, b:{ who:"Noah remembers", text:"She said she would live in Lisbon one day, then asked where I would live. I said “near you” before I could stop myself." } },
    story:[["What we talked about","Books we had pretended to read. Cities we would live in. What family means. Nobody checked a phone."]],
    lesson:"Listen to the answer, not for your turn." },
  { num:"4", when:"11:15 p.m.", title:"The long way, on purpose", sub:"The walk back", photo:null, voice:"v_n_taxi", tone:"night",
    foldout:{ art:"harbour", title:"The walk back along the harbour", line:"I pretended I’d forgotten where the station was. You laughed. You knew." },
    story:[["What happened","We walked the long way back, along the harbour, past five lamps and a boat called Patience."],["What I felt","I didn’t want the night to end. I was already sure."]],
    lesson:"Take the long way when the company is right." },
  { num:"5", when:"Five years on", title:"Still the long way", sub:"Five years later", photo:null, voice:null, tone:"berry",
    inside:{ title:"Letters to each other", kind:"letter", lid:{ art:"harbour", label:"2031" }, layers:[
      { h:"Our promise", t:"To keep taking the long way back, and to keep sharing the wrong dish.", lid:{ icon:"heart", label:"Camille" } },
      { h:"From Camille", t:"If we are still arguing about Anna Karenina, good. Never read it.", lid:{ icon:"heart", label:"Noah" } },
      { h:"From Noah", t:"The feeling comes and goes. The attention is the thing you choose. I choose it again." } ] },
    story:[["Five years on","We went back to table five. The waiter remembered us. We ordered the wrong dish on purpose."]],
    lesson:"The feeling comes and goes. The attention is the thing you choose." }
];

// Seven Steps and One Missing Shoe: an Indian wedding, told with its
// photo album, its comedy as comic pages, and the first year after.
const WEDDING_CHAPTERS = [
  { num:"1", when:"A Sunday in March", title:"The biodata nobody read", sub:"The first meeting", photo:null, voice:null, tone:"teal",
    scene:{ art:"cafe", said:"Our parents sat two tables away, pretending to read the menu. For forty minutes.", by:"Ishita" },
    story:[["What happened","Two families, one café in Jayanagar, and a biodata that said Kabir enjoyed “trekking and classical music”. He has never trekked. He told me so in the first five minutes."],["What I noticed","He ordered a second filter coffee so the meeting could not end. I let him."]],
    lesson:"Say the true thing early. It saves everyone forty minutes." },
  { num:"2", when:"Two days before", title:"Yellow, everywhere", sub:"Haldi and mehndi", photo:"haldi", cap:"9:10 a.m. · the last time anyone was clean", voice:null, tone:"sun",
    behind:"Just out of the frame: my cousin Tara with a full bowl, waiting for the photographer to finish. She did not wait long.",
    inside:{ title:"What the mehndi was hiding", kind:"keepsakes", lid:{ photo:"mehndi", label:"Pull" }, layers:[
      { h:"His name", t:"Hidden in the left palm, near the thumb. It took Kabir nineteen minutes to find it. He says eleven.", look:"napkin" },
      { h:"The sangeet list", t:"Song 4: both fathers, one dance, zero rehearsals. Song 7: cancelled by Ajji.", look:"receipt" },
      { h:"Two flight tickets", t:"Jaipur to Bengaluru · 41 relatives · 3 missed the flight and came by train.", look:"ticket" } ] },
    story:[["What happened","Three aunts, eleven cousins and a bucket of turmeric. By ten o’clock the courtyard, the dog and the photographer’s lens were yellow."],["What I felt","I had been nervous for a month. It is very hard to be nervous while your grandmother is painting your nose."]],
    lesson:"Let people make a mess of you. It is how a family says welcome." },
  { num:"3", when:"The evening", title:"The horse sat down", sub:"The baraat", photo:null, voice:"v_w_kabir", tone:"berry",
    comic:{ title:"The baraat, in four disasters", layout:"grid", panels:[
      { art:"horse", cap:"7:05 p.m. Badal the horse sits down. He does not get up.", say:"Push!" },
      { art:"band", cap:"7:20. The band takes the wrong lane, with full confidence." },
      { art:"scooter", cap:"8:10. The groom arrives on Sameer’s scooter.", say:"Is this the right wedding?" },
      { art:"nagin", cap:"8:15. Mama-ji does the nagin dance. Nobody asked." } ] },
    story:[["What happened","The baraat was meant to take twenty minutes. It took ninety, lost its band, and arrived without its horse."],["What I noticed","From the balcony I could see him on the scooter, holding his turban with one hand and waving with the other. I stopped being nervous."]],
    lesson:"Arrive however you can. Nobody remembers the horse. Everybody remembers you came." },
  { num:"4", when:"11:42 p.m.", title:"Seven steps", sub:"The pheras", photo:"pheras", cap:"The fourth round · both of us trying not to laugh", voice:null, tone:"night",
    twov:{ title:"The same seven steps, from both sides", a:{ who:"Ishita remembers", text:"The priest said the vows in Sanskrit. Kabir whispered his own translation: “I promise to share the blanket.” I nearly fell into the fire." }, b:{ who:"Kabir remembers", text:"On the fifth step she squeezed my hand, hard, and I understood that the joking part was over. I have never been so glad to be serious." } },
    story:[["What happened","Seven rounds of the fire, seven promises, and one priest who kept losing his place because we were whispering."],["What I felt","Somewhere around the fifth step it stopped being a ceremony and became the two of us."]],
    lesson:"Make each other laugh. Then mean every word." },
  { num:"5", when:"After midnight", title:"One missing shoe", sub:"Joota chupai", photo:"shoes", cap:"Tara, 14, with the evidence · the groom’s side in pursuit", voice:null, tone:"pink",
    tally:{ title:"The negotiation for one pair of shoes", nos:[["₹501","“An insult.”"],["₹1,100","“We have expenses.”"],["₹2,100","“Per shoe.”"],["₹3,100","“Ask your father.”"],["A box of sweets","“And the money.”"],["₹4,100","“Final offer?” “No.”"]], q:"₹5,100, a box of kaju katli, and Kabir’s promise to teach Tara to drive." },
    story:[["What happened","My cousins stole his shoes during the pheras, as tradition demands, and held them for forty minutes."],["What I noticed","He paid in full and thanked them. My father decided that night that he liked him."]],
    lesson:"Lose small arguments on purpose. It is cheaper than winning them." },
  { num:"6", when:"5:30 a.m.", title:"The longest goodbye", sub:"Vidaai", photo:"vidaai", cap:"Appa did not let go first", voice:null, tone:"teal",
    story:[["What happened","Everyone had told me I would cry at the vidaai. Nobody told me my father would cry more."],["What I felt","I was going twelve kilometres away. It felt like another country until Amma said, “Sunday lunch. Do not be late.”"]],
    lesson:"Leaving home is not leaving. Go back for Sunday lunch." },
  { num:"7", when:"The first year", title:"Who burnt the dal", sub:"Married life", photo:null, voice:null, tone:"sun",
    comic:{ title:"Year one, in four evenings", layout:"grid", panels:[
      { art:"cooker", cap:"Week 2. Kabir makes dal. The dal does not survive.", say:"It is smoked dal." },
      { art:"blanket", cap:"Month 3. The blanket treaty collapses." },
      { art:"relatives", cap:"Month 6. Forty-one relatives, one doorbell.", say:"Shh. We are not home." },
      { art:"sofa", cap:"Day 365. Instant noodles. The garlands are still up." } ] },
    inside:{ title:"Letters for our twenty-fifth", kind:"letter", lid:{ photo:"pheras", label:"2050" }, layers:[
      { h:"Our promise", t:"To keep whispering during serious things, and to keep going back for Sunday lunch.", lid:{ icon:"heart", label:"Ishita" } },
      { h:"From Ishita", t:"If you are still making smoked dal, I am still eating it. That was the vow.", lid:{ icon:"heart", label:"Kabir" } },
      { h:"From Kabir", t:"I arrived late and on a scooter. I intend to be on time for everything else." } ] },
    story:[["One year on","We learned who cooks, who should not, and that the blanket is a matter for diplomacy."],["What we kept","The garlands, dried, above the sofa. And one shoe box, with ₹5,100 written on the lid."]],
    lesson:"A wedding is three days. The marriage is who makes tea the morning after." }
];

// Every book the person is making. Each carries its material, the
// features it starts with, and the words for its book-specific pages.
// One year at a gym, one line in a notebook every day: plain, stubborn,
// a little surprised at himself. HABIT_DAYS is the year as the notebook
// has it: 2 = went, 1 = a rest day, 0 = meant to go and did not.
const HABIT_PLAN = [0, 1, 3, 5];
const HABIT_MISSED = new Set(["2-3", "6-5", "11-1", "12-0", "13-3", "19-5", "40-1", "30-0", "30-1", "30-3", "30-5", "31-0", "31-1", "31-3", "31-5"]);
const HABIT_DAYS = Array.from({ length:365 }, (_, d) => { const w = Math.floor(d / 7), r = d % 7; return !HABIT_PLAN.includes(r) ? 1 : HABIT_MISSED.has(`${w}-${r}`) ? 0 : 2; });
const HABIT_WENT = HABIT_DAYS.filter(x => x === 2).length;
const HABIT_CHAPTERS = [
  { num:"1", when:"Day 1", title:"The bar weighs twenty kilos", sub:"Fifty-two kilos", photo:"h_bar", cap:"Day 1. The bar with nothing on it. It was enough.", voice:"v_h_dev", tone:"night",
    behind:"What I left out of the notebook that day: I stood outside for ten minutes, pretending to read my phone, before I went in.",
    story:[["Day one","I was nineteen and 52 kilos, and my college shirts hung on me as if they were still on the hanger. Imran sir looked at me, took every plate off the bar and said: this is yours for a month. The bar alone is twenty kilos. On the fifth squat, it won."],["What I wrote that night","One line, because my hands were shaking too much for two: “Went. Squat, empty bar, 5. Could not do 6.” I did not know yet that the line was the whole method."]],
    lesson:"Start so small it is embarrassing. Small is the only size that fits on day one." },
  { num:"2", when:"Week 3", title:"The week my legs resigned", sub:"Soreness", photo:null, voice:"v_h_amma", tone:"sun",
    comic:{ title:"Everything hurts", layout:"splash", panels:[
      { art:"h_alarm", wide:true, cap:"5:10 a.m. The alarm and I have a disagreement.", say:"Five more minutes." },
      { art:"h_stairs", cap:"The day after squats. We live on the third floor.", sfx:"OW" },
      { art:"h_eggs", cap:"Amma adds a fourth egg without asking.", say:"Eat. You look like a hanger." },
      { art:"h_form", cap:"Imran sir still will not give me a plate.", say:"Form first." },
      { art:"h_went", cap:"Day 21. “Went.” That is the whole entry." } ] },
    story:[["What nobody tells you","The first month is not muscle. It is pain in places you did not know had names, and an alarm that rings while the building sleeps. I came down the stairs sideways for three days."],["What kept me going","Not motivation; that ran out in week two. What was left was one rule: I may go and do it badly, but I may not skip. And Amma, who had made my body her project."]],
    lesson:"Motivation gets you to about day ten. After that you need a rule that does not ask how you feel." },
  { num:"3", when:"Month 4", title:"The mirror said nothing", sub:"The plateau", photo:null, voice:null, tone:"teal",
    scene:{ art:"h_bench", said:"On the bench after everyone had gone, towel on my head, doing the sums on five weeks of nothing.", by:"Dev" },
    streak:{ title:"A year of mornings", days:HABIT_DAYS, weight:[52, 53.1, 54.6, 55.4, 55.4, 55.5, 56.9, 58, 57.1, 58.6, 59.7, 60.4, 61], band:[3, 5, "five weeks of nothing"],
      note:"Each row is four weeks. The bar went up for weeks before the scale moved at all. The row of empty rings is a fever.",
      alt:"365 dots, one for each day of the year, four weeks to a row, most of the planned days filled in, with a two-week gap; under it a line of his weight rising from 52 to 61 kilos, flat for five weeks in the spring." },
    inside:{ title:"Open the notebook", kind:"record", lid:{ photo:"h_notebook", label:"Pull" }, layers:[
      { h:"Day 87", t:"55.4 kg. Same as last week. Same as the week before that. Squat 50 × 5.", mono:true, lid:{ icon:"head", label:"What I was thinking" } },
      { h:"What I was thinking", t:"Three months of 5:10 alarms and I look exactly the same. I tried. It is not for me.", lid:{ icon:"heart", label:"What Imran sir did" } },
      { h:"What Imran sir did", t:"He turned the notebook back to day one and put his finger on it. “Squat, empty bar, 5.” Then he closed it and said: same time tomorrow." } ] },
    story:[["Five weeks of nothing","The scale stopped at 55.4 and stayed there five weeks. The mirror showed the same thin boy. I missed three mornings, and each made the next easier. I had my sentence ready: I tried, it is not for me."],["What the notebook knew","Imran sir did not argue. He turned my notebook back to day one: empty bar, five. That week I had written “squat 50, five” as if it were nothing. The mirror had not moved. The numbers never stopped."]],
    lesson:"The mirror is the slowest instrument in the gym. Keep a faster one, and write in it every day." },
  { num:"4", when:"Day 365", title:"The person who goes", sub:"What the year built", photo:"h_notebook", cap:"Day 365. The same notebook, full.", voice:"v_h_set", tone:"pink",
    behind:"The first page is still there. “Went. Squat, empty bar, 5. Could not do 6.”",
    story:[["What changed","Sixty-one kilos, nine more than day one. The squat went from the empty bar to eighty. What I notice most is not in the mirror: I do what I say I will do. I had never tested that before."],["Last Tuesday","A thin boy stood outside the door for ten minutes, pretending to read his phone. I knew what he was doing. I took the plates off a bar and told him: this is yours for a month."]],
    lesson:"I thought I was building a body. I was building someone who keeps a promise to himself. The body is only where it shows." }
];

// A year at a glance: one dot a day, four weeks to a row, and under it the
// number on the scale, month by month. What a habit looks like from far
// away. The last day gets a dot of its own at the end of the last row.
function streakSVG(sk){
  const per = 28, cw = 18, rh = 16, n = sk.days.length, rows = Math.floor((n - 1) / per), W = (per + 1) * cw, top = rows * rh + 30, H = 118;
  const dots = sk.days.map((st, d) => { const last = d === n - 1 && d % per === 0, r = last ? rows - 1 : Math.floor(d / per), c = last ? per : d % per, x = c * cw + cw / 2, y = r * rh + rh / 2;
    return last ? `<circle cx="${x}" cy="${y}" r="5.6" class="sk-last"/>` : st === 2 ? `<circle cx="${x}" cy="${y}" r="5.2" class="sk-on"/>` : st === 0 ? `<circle cx="${x}" cy="${y}" r="4.2" class="sk-miss"/>` : `<circle cx="${x}" cy="${y}" r="1.5" class="sk-rest"/>`; }).join("");
  const w = sk.weight, lo = Math.floor(Math.min(...w)) - 1, hi = Math.ceil(Math.max(...w)) + 1;
  const px = i => 8 + i * (W - 16) / (w.length - 1), py = v => top + H - (v - lo) / (hi - lo) * H;
  const [b0, b1, label] = sk.band;
  return `<svg class="streak" viewBox="0 0 ${W} ${top + H + 24}" role="img" aria-label="${esc(sk.alt)}">${dots}
    <rect class="sk-band" x="${px(b0)}" y="${top}" width="${px(b1) - px(b0)}" height="${H}"/>
    <text class="sk-soft" x="${(px(b0) + px(b1)) / 2}" y="${top + H - 9}" text-anchor="middle">${esc(label)}</text>
    <path class="sk-axis" d="M0 ${top + H}H${W}"/>
    <polyline class="sk-line" points="${w.map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(" ")}"/>
    ${w.map((v, i) => `<circle class="sk-pt" cx="${px(i).toFixed(1)}" cy="${py(v).toFixed(1)}" r="3.4"/>`).join("")}
    <text class="sk-big" x="${px(0)}" y="${py(w[0]) - 14}">${w[0]} kg</text>
    <text class="sk-big" x="${px(w.length - 1)}" y="${py(w[w.length - 1]) - 14}" text-anchor="end">${w[w.length - 1]} kg</text>
    <text class="sk-soft" x="0" y="${top + H + 19}">Day 1</text><text class="sk-soft" x="${W}" y="${top + H + 19}" text-anchor="end">Day ${n}</text></svg>`;
}

const BOOKS = {
  kiara: {
    meta:{ title:"The Year You Taught Us", by:"Ananya & Rohan", about:"Our first year with Kiara, from the day she was born to her first birthday." },
    genre:"baby",
    defaults:{ format:"portrait", mood:"bright", cover:"poster", voice:"strip", flaps:true, reveal:"auto", comic:true, comicStyle:"colour", comicLayout:"auto", drawings:"page", drawStyle:"pencil",
               panelPos:"right", panelLabels:"pictures", greeting:true, blessings:true, handwriting:true, writein:true, letter:true, numbers:true, tree:true, treeStyle:"auto" },
    coverArt:"moonCradle", coverKicker:"A first year, kept", coverPhoto:"c_kiara",
    chapters:KIARA_CHAPTERS, collage:["hand", "clock", "feet", "cake"], greet:"v_hello", coverVoice:"v_laugh",
    tree:{ title:"Where you come from", sub:"Four generations, one name at a time", style:"branches", root:{ n:"Kiara", r:"born 2025", face:{ g:"f", age:"baby", skin:"#E8B48E", hair:"#2B2118", shirt:"#F2B8C6", bg:"#FCE8D4" }, p:[
      { n:"Rohan", r:"Papa", face:{ g:"m", skin:"#C68B65", shirt:"#2F4A5C", bg:"#E3ECEF" }, p:[ { n:"Dadi", r:"Kamala Rao", face:{ g:"f", style:"bun", skin:"#C68B65", shirt:"#8E3B52", pallu:"#D9A23A", bindi:1, glasses:1, bg:"#F3E3D3" }, p:[{ n:"Lakshmi", face:{ g:"f", style:"bun", skin:"#B9805C", shirt:"#5E7A4A", pallu:"#C9A45C", bindi:1, bg:"#EFE6D6" } }, { n:"Venkatesh", face:{ g:"m", skin:"#B9805C", shirt:"#F1EDE4", bg:"#EFE6D6" } }] }, { n:"Dada", r:"Suresh Rao", face:{ g:"m", skin:"#C68B65", shirt:"#E8E1D4", glasses:1, bg:"#F3E3D3" }, p:[{ n:"Saraswati", face:{ g:"f", style:"bun", skin:"#C68B65", shirt:"#2E6B5E", pallu:"#C9A45C", bindi:1, bg:"#EFE6D6" } }, { n:"Gopal", face:{ g:"m", skin:"#C68B65", shirt:"#F1EDE4", beard:1, bg:"#EFE6D6" } }] } ] },
      { n:"Ananya", r:"Mumma", face:{ g:"f", skin:"#E0A987", shirt:"#C2566E", bindi:1, bg:"#FBE6E0" }, p:[ { n:"Nani", r:"Meera Iyer", face:{ g:"f", style:"bun", skin:"#D49A74", shirt:"#2F4A5C", pallu:"#B3261E", bindi:1, bg:"#E9EEF2" }, p:[{ n:"Janaki", face:{ g:"f", style:"bun", skin:"#C68B65", shirt:"#7A2E4A", pallu:"#D9A23A", bindi:1, bg:"#EAEFF2" } }, { n:"Raman", face:{ g:"m", skin:"#C68B65", shirt:"#F1EDE4", glasses:1, bg:"#EAEFF2" } }] }, { n:"Nana", r:"Krishnan Iyer", face:{ g:"m", skin:"#D49A74", shirt:"#F1EDE4", glasses:1, bg:"#E9EEF2" }, p:[{ n:"Parvati", face:{ g:"f", style:"bun", skin:"#D49A74", shirt:"#3E6E4A", pallu:"#E2A93B", bindi:1, bg:"#EAEFF2" } }, { n:"Subbu", face:{ g:"m", skin:"#D49A74", shirt:"#F1EDE4", beard:1, bg:"#EAEFF2" } }] } ] } ] } },
    dedication:{ text:"For Kiara. One day you’ll read how little we knew, and how much you taught us anyway.", sign:"Mom & Dad" },
    numbers:{ runhead:"The year in numbers", h:"One year", voice:"v_laugh", items:[["365","days"],["1,100+","night feeds"],["9.1 kg","from 2.9 kg"],["4","teeth"],["3","first steps"],["1","first laugh, month 4"]] },
    blessings:{ runhead:"From the family", h:"Blessings", items:["v_dadi", "v_nana"] },
    hand:{ runhead:"In Ananya’s hand", text:"Kiara, the night before your first birthday I read this whole book again. I cried at the fever and laughed at the sofa. You won’t remember this year. We will never forget it. — Mumma" },
    letter:{ h:"Open on your 18th birthday", seal:"K", to:"For Kiara", note:"To be opened on her eighteenth birthday." },
    writein:"Left open for Kiara to write in, someday.", back:"Printed for the Rao family",
    labels:{ blessings:"Family blessings, with their voices", handwriting:"A page in your own handwriting", writein:"A page left to write in", letter:"A letter to open at 18", numbers:"The year in numbers", tree:"A family tree: where she comes from" },
    home:{ entries:42, progress:75, status:"Month 9 of 12" },
    people:{ admin:"Ananya", others:["Rohan", "Dadi", "Nana"] },
    feedHead:"From the family",
    feed:[["D", "#8E4B52", "Dadi", "recorded a blessing · 2 days ago"], ["R", "#4E5A32", "Rohan", "added 12 photos to “First steps”"], ["N", "#3C4F5C", "Nana", "scanned a handwritten letter"]],
    startNote:"Lovely. I’ve picked features that suit a first year — change anything you like on the next screen.",
    question:"What did she do this week that surprised you?",
    filed:"Month 9 · filed by the companion",
    newEntry:["“She grabbed the spoon today and wouldn’t let go — she wants to feed herself now.”", "Month 9 · filed under Food, by the companion"],
    entries:[
      ["Voice note · 0:42", "“She said something that sounded exactly like ‘Dadi’. Rohan swears it was ‘daddy’.”", "Month 9 · filed under First words"],
      ["3 photos", "The first time on the swing at the park.", "Month 9 · filed under Outside"],
      ["Scanned page", "Nana’s letter, in his handwriting.", "Family · waiting for your approval"]],
    thread:[
      ["ai", "Last week you said month eight was the hardest. What happened that night?"],
      ["voice", "Voice note · 1:12"],
      ["ai", "A fever at two in the morning sounds frightening. What helped you stay calm?"],
      ["me", "We’d written down every feed and every temperature."],
      ["page", "Drafted for “The fever”: Write things down. In a panic, your notes remember what you can’t."]],
    replies:[
      "What did you feel in that moment — before you knew it would be all right?",
      "Who was with you? What did they say?",
      "If Kiara reads this at eighteen, what do you want her to take from it?",
      "Lovely. I’ve added that to “The fever”. You’ll see it on the page when you open the book."]
  },
  eng: {
    meta:{ title:"What Engineering Taught Me", by:"Arjun Nair", about:"Lessons from four years of engineering, for every first-year student." },
    genre:"engineering",
    defaults:{ format:"portrait", mood:"classic", cover:"concept", voice:"wave", flaps:true, reveal:"auto", comic:true, comicStyle:"bw", comicLayout:"auto", drawings:"page", drawStyle:"pencil",
               panelPos:"right", panelLabels:"pictures", greeting:false, blessings:true, handwriting:true, writein:true, letter:true, numbers:true },
    emblem:"emblemCompass",
    concept:{ kind:"blueprint", art:"coverBlueprint", sheet:"Drawing No. 01 · Sheet 1 of 1", block:[["Drawn by", "{by}"], ["Part", "Line-follower, Mk III"], ["Scale", "4 years : 1"], ["Dated", "2021 – 2025"]] },
    chapters:ENG_CHAPTERS, collage:["robot", "hack4", "room", "grad"], greet:"v_e_hello", coverVoice:"v_e_goal",
    dedication:{ text:"For every first-year student who thinks there is still plenty of time. There’s less than you think, and it’s enough if you start now.", sign:"Arjun" },
    numbers:{ runhead:"Four years in numbers", h:"Four years", voice:null, items:[["8","semesters"],["46","exams"],["11","projects"],["3","internships"],["1","robot that worked"],["5","friends who stayed"]] },
    blessings:{ runhead:"Voices from those years", h:"They said it best", items:["v_e_prof", "v_e_kiran"] },
    hand:{ runhead:"From my lab notebook", text:"Test 14: motor driver burnt again. Check the ground first. ALWAYS check the ground first. — M, 2 a.m." },
    letter:{ h:"Open on your first day of college", seal:"E", to:"For the next engineer in the family", note:"To be opened on the first day of college." },
    writein:"Left open for the next engineer to add their own lesson.", back:"Printed for Arjun Nair",
    labels:{ blessings:"Voices from those years", handwriting:"A page from your lab notebook", writein:"A page left for the next reader", letter:"A letter for the first day of college", numbers:"Four years in numbers" },
    home:{ entries:58, progress:90, status:"Final year" },
    people:{ admin:"Arjun", others:["Kiran"] },
    feedHead:"From friends",
    feed:[["K", "#14A39B", "Kiran", "recorded the 3 a.m. fix · yesterday"], ["S", "#3C4F5C", "Prof. Shah", "sent a voice note"], ["A", "#7C5CFF", "Arjun", "added 9 hackathon photos"]],
    startNote:"Good. I’ve picked features for a book of lessons — change anything you like on the next screen.",
    question:"What did a teacher say that you still remember?",
    filed:"Year 3 · filed by the companion",
    newEntry:["“We stayed in Hall B till the guard switched the lights off.”", "Year 2 · filed under People, by the companion"],
    entries:[
      ["Voice note · 2:10", "“Kiran called — he still uses the print-statement trick.”", "Year 2 · filed under People"],
      ["2 photos", "The line-follower robot, version 3.", "Year 2 · filed under Skills"],
      ["Scanned page", "A page from the lab notebook.", "Waiting for your approval"]],
    thread:[
      ["ai", "You called third year “the year of almost”. What did a normal night look like?"],
      ["voice", "Voice note · 1:40"],
      ["ai", "There’s no photo of that room. Shall I draw it from what you said — the game, the phone, the 9 a.m. deadline?"],
      ["me", "Yes, in pencil. That year felt grey."],
      ["page", "Drawn for “Busy is not the same as building”: the room at 2 a.m., in pencil."]],
    replies:[
      "What would you have built with those nights?",
      "Who noticed before you did?",
      "If a first-year student reads only one page, which should it be?",
      "Good. I’ve added that to “Hindsight”. You’ll see it in the book."]
  }
};
Object.assign(BOOKS, {
  company: {
    meta:{ title:"The Company We Built", by:"Sofía Martínez", about:"Five years of a startup, told honestly." },
    genre:"business",
    defaults:{ format:"portrait", mood:"comic", cover:"poster", voice:"qr", flaps:true, reveal:"auto", comic:true, comicStyle:"colour", comicLayout:"auto", drawings:"page", drawStyle:"pencil",
               panelPos:"right", panelLabels:"pictures", greeting:false, blessings:true, handwriting:false, writein:false, letter:true, numbers:false, tree:true, treeStyle:"auto", timeline:true },
    comicArt:"garagec",
    chapters:COMPANY_CHAPTERS, collage:["garage", "firstsale", "payslip", "garage"], greet:"v_c_sofia", coverVoice:"v_c_sofia",
    dedication:{ text:"For the four of us in the garage — and for Mamá, who lent us the garage and pretended not to worry.", sign:"Sofía" },
    tree:{ title:"From four to forty", sub:"The team, grown from the garage", style:"team", team:{ growth:[["2019",4],["2020",6],["2021",11],["2022",17],["2023",22],["2024",40]], root:{ n:"The garage, 2019", sub:"One dot is one person. The first four are Sofía, Diego, Aarav and Mei." }, branches:[{ n:"Product", count:9 }, { n:"Engineering", count:14 }, { n:"Sales", count:8 }, { n:"Support", count:5 }] } },
    timeline:{ title:"Five years at a glance", items:[["2019","The garage","4 founders, 0 customers"],["2020","Eleven nos","1 question we couldn’t answer"],["2021","A stranger paid","₹2,400"],["2022","Payroll scare","9 days of cash"],["2023","Series A","22 people"],["2024","Forty","40 people, 1,800 customers"]] },
    numbers:{ runhead:"Five years in numbers", h:"Five years", voice:null, items:[["12","pitches"],["11","nos"],["9","days of cash, once"],["40","people"],["1,800","customers"],["1","garage, still ours"]] },
    blessings:{ runhead:"Voices from the garage", h:"What they said", items:["v_c_inv", "v_c_sofia"] },
    hand:{ runhead:"In Sofía’s hand", text:"Write down the question that ends each meeting. The one you can’t answer yet is the work." },
    letter:{ h:"For the next founder", seal:"S", to:"For whoever opens the garage next", note:"To be opened on the day you start your own." },
    writein:"Left open for the next founder.", back:"Printed for Sofía Martínez",
    labels:{ blessings:"Voices from the garage", handwriting:"A page in your own handwriting", writein:"A page left for the next founder", letter:"A letter for the next founder", numbers:"Five years in numbers", tree:"A team tree: from four to forty", timeline:"A timeline: five years at a glance" },
    home:{ entries:71, progress:95, status:"Year 5" },
    people:{ admin:"Sofía", others:["Diego", "Aarav", "Mei"] },
    feedHead:"From the team", feed:[["D", "#B3261E", "Diego", "added the Series A photos"], ["M", "#14A39B", "Mei", "recorded the demo-day story"], ["A", "#7C5CFF", "Aarav", "scanned the first invoice"]],
    startNote:"Good. I’ve picked features for a company’s story — change anything you like on the next screen.",
    question:"Which meeting changed the company?", filed:"Year 5 · filed by the companion",
    newEntry:["“We still have the folding table. It’s in the boardroom now.”", "Year 5 · filed under The garage, by the companion"],
    entries:[["Voice note · 3:02", "“The twelfth investor’s question, word for word.”", "2020 · filed under Eleven nos"], ["4 photos", "Demo day, shaking hands and all.", "2021 · filed under The day it worked"], ["Scanned page", "The first invoice.", "Waiting for your approval"]],
    thread:[["ai", "You said payroll month was the closest you came. What did the team see that Friday?"], ["voice", "Voice note · 2:14"], ["ai", "And what did only the four of you know?"], ["me", "Nine days of cash."], ["page", "Drafted for “Payroll”: three layers, in envelopes — what the team saw, what we knew, what I told Mamá."]],
    replies:["Who noticed first?", "What would you do differently with nine days?", "What do you want the next founder to take from this?", "Good. I’ve added that to “Payroll”."]
  },
  miles: {
    meta:{ title:"Ten Thousand Miles From Home", by:"Liam O’Connor", about:"Leaving Dublin, landing in Melbourne." },
    genre:"migration",
    defaults:{ format:"portrait", mood:"atlas", cover:"poster", voice:"qr", flaps:true, reveal:"auto", comic:true, comicStyle:"bw", comicLayout:"auto", drawings:"page", drawStyle:"watercolour",
               panelPos:"right", panelLabels:"pictures", greeting:false, blessings:true, handwriting:false, writein:false, letter:true, numbers:true, tree:false, treeStyle:"auto" },
    emblem:"emblemGlobe",
    concept:{ kind:"airmail", art:"coverAirmail", to:"to Melbourne, from Dublin" },
    chapters:MILES_CHAPTERS, collage:["suitcase", "tram", "suitcase", "tram"], greet:"v_l_liam", coverVoice:"v_l_liam",
    dedication:{ text:"For Mum. I did eat properly. Mostly.", sign:"Liam" },
    numbers:{ runhead:"A year away, in numbers", h:"One year away", voice:"v_l_mum", items:[["16,900","km"],["52","Sunday calls"],["23","kilos"],["4 p.m.","darkness, in June"],["1","terrible book club"],["2","friends who stuck"]] },
    blessings:{ runhead:"Voices across the world", h:"Two ends of the phone", items:["v_l_mum", "v_l_liam"] },
    hand:{ runhead:"In Liam’s hand", text:"Learn one local joke and tell it badly. It works every time." },
    letter:{ h:"For whoever leaves next", seal:"L", to:"For the next one to leave", note:"To be opened on the day you book a one-way ticket." },
    writein:"Left open for whoever leaves next.", back:"Printed for the O’Connor family",
    labels:{ blessings:"Voices across the world", handwriting:"A page in your own handwriting", writein:"A page left for the next one to leave", letter:"A letter for whoever leaves next", numbers:"A year away, in numbers", tree:"A family tree" },
    home:{ entries:49, progress:80, status:"Month 11" },
    people:{ admin:"Liam", others:["Mum"] },
    feedHead:"From home", feed:[["M", "#2F4A5C", "Mum", "recorded a Sunday call"], ["S", "#B3261E", "Siobhán", "sent photos of the dog"], ["T", "#14A39B", "Tom", "added the five-a-side team photo"]],
    startNote:"Good. I’ve picked features for a story of leaving and arriving — change anything you like on the next screen.",
    question:"What did you miss this week that you didn’t expect to?", filed:"Month 11 · filed by the companion",
    newEntry:["“Someone at five-a-side called me by a nickname today.”", "Month 11 · filed under Two homes, by the companion"],
    entries:[["Voice note · 1:10", "“The first voicemail home, airport announcements and all.”", "Week 1 · filed under Arrivals"], ["3 photos", "The tram stop in June. Dark at four.", "Month 4 · filed under The first winter"], ["Scanned page", "Mum’s note from the suitcase.", "Waiting for your approval"]],
    thread:[["ai", "You said winter was the hardest. What did four o’clock look like?"], ["voice", "Voice note · 0:52"], ["ai", "There’s no photo of that tram stop. Shall I paint it from what you said?"], ["me", "Yes. Watercolour. It always looked a bit blurry."], ["page", "Painted for “The first winter”: the 86 stop at four, in watercolour."]],
    replies:["Who was the first person to know your name?", "What time is it at home right now, and what are they doing?", "What would you tell whoever leaves next?", "Good. I’ve added that to “Two homes”."]
  },
  us: {
    meta:{ title:"The Beginning of Us", by:"Camille & Noah", about:"One evening, and everything it started." },
    genre:"love",
    defaults:{ format:"portrait", mood:"romance", cover:"poster", voice:"flap", flaps:true, reveal:"auto", comic:true, comicStyle:"colour", comicLayout:"auto", drawings:"page", drawStyle:"watercolour",
               panelPos:"right", panelLabels:"pictures", greeting:true, blessings:false, handwriting:true, writein:true, letter:false, numbers:false, tree:true, treeStyle:"auto" },
    coverArt:"harbourCover", coverKicker:"One first date, kept", emblem:"emblemUs",
    concept:{ kind:"napkin", art:"coverNapkin" },
    chapters:US_CHAPTERS, collage:["harbour", "train", "harbour", "train"], greet:"v_us_hello", coverVoice:"v_n_taxi",
    dedication:{ text:"For the two of us, and the night it began.", sign:"C & N" },
    tree:{ title:"Two families, one table", sub:"Where each of us comes from", style:"branches", root:{ n:"Camille & Noah", r:"since that night", p:[
      { n:"Camille", r:"Lyon", face:{ g:"f", skin:"#F1D0B8", hair:"#5A3A22", shirt:"#8E2F48", bg:"#F6E3E3" }, p:[{ n:"Hélène", r:"Maman", face:{ g:"f", style:"short", skin:"#F1D0B8", shirt:"#3C4F5C", bg:"#F6E9E6" }, p:[{ n:"Odette", face:{ g:"f", style:"bun", skin:"#F1D0B8", shirt:"#6B5A8E", glasses:1, bg:"#F3ECE8" } }, { n:"Jean", face:{ g:"m", skin:"#F1D0B8", shirt:"#4E5A32", bg:"#F3ECE8" } }] }, { n:"Marc", r:"Papa", face:{ g:"m", skin:"#EFC9AE", hair:"#7A6A5A", shirt:"#2B2E33", glasses:1, bg:"#F6E9E6" }, p:[{ n:"Lucie", face:{ g:"f", style:"short", skin:"#EFC9AE", shirt:"#A2475F", bg:"#F3ECE8" } }, { n:"Henri", face:{ g:"m", skin:"#EFC9AE", shirt:"#5A4A3A", beard:1, bg:"#F3ECE8" } }] }] },
      { n:"Noah", r:"Leeds", face:{ g:"m", skin:"#8D5A3B", hair:"#1E1612", shirt:"#2F4A5C", bg:"#E4ECEE" }, p:[{ n:"Ruth", r:"Mum", face:{ g:"f", skin:"#8D5A3B", hair:"#1E1612", shirt:"#C26A3A", bg:"#E9EEF0" }, p:[{ n:"Esther", face:{ g:"f", style:"short", skin:"#7A4A30", shirt:"#2E6B5E", glasses:1, bg:"#EDF1F2" } }, { n:"Samuel", face:{ g:"m", skin:"#7A4A30", shirt:"#F1EDE4", beard:1, bg:"#EDF1F2" } }] }, { n:"David", r:"Dad", face:{ g:"m", skin:"#EFC9AE", hair:"#9A948A", shirt:"#4E5A32", bg:"#E9EEF0" }, p:[{ n:"Margaret", face:{ g:"f", style:"bun", skin:"#EFC9AE", shirt:"#6B2340", bg:"#EDF1F2" } }, { n:"Frank", face:{ g:"m", skin:"#EFC9AE", shirt:"#3C4F5C", glasses:1, bg:"#EDF1F2" } }] }] } ] } },
    numbers:{ runhead:"One night, in numbers", h:"One night", voice:null, items:[["6","tables"],["2","wrong dishes"],["3","hours"],["5","lamps on the walk"],["0","phones checked"],["1","boat called Patience"]] },
    blessings:{ runhead:"Their voices", h:"That night", items:["v_c_cam", "v_n_taxi"] },
    hand:{ runhead:"In Noah’s hand", text:"We walked the long way back. I pretended I’d forgotten where the station was. You laughed. You knew. Write this down, I thought. I was already sure." },
    letter:{ h:"Open in five years", seal:"♥", to:"For us, in 2031", note:"To be opened on our fifth anniversary." },
    writein:"", back:"Printed for Camille & Noah",
    labels:{ blessings:"Their voices", handwriting:"A page in your own handwriting", writein:"A page left to write in", letter:"A letter for five years from now", numbers:"One night, in numbers", tree:"Two family trees, meeting" },
    home:{ entries:23, progress:60, status:"Week 1" },
    people:{ admin:"Camille", others:["Noah"] },
    feedHead:"From the two of you", feed:[["C", "#C26A6A", "Camille", "added the receipt from table five"], ["N", "#3C4F5C", "Noah", "scanned a page of his notebook"], ["C", "#C26A6A", "Camille", "recorded the walk back"]],
    startNote:"Lovely. I’ve picked features for a love story — change anything you like on the next screen.",
    question:"What did you notice that you didn’t say out loud?", filed:"Week 1 · filed by the companion",
    newEntry:["“The waiter remembered us when we went back.”", "Week 2 · filed under The table by the window, by the companion"],
    entries:[["Voice note · 0:48", "“From the taxi home, nerves and all.”", "Night 1 · filed under The walk back"], ["6 photos", "From both phones, the window table.", "Night 1 · filed under The table by the window"], ["Scanned page", "Noah’s notebook page.", "Waiting for both of your approvals"]],
    thread:[["ai", "You both said dinner felt like twenty minutes. Camille — what did you notice about Noah?"], ["voice", "Voice note · 1:05"], ["ai", "And Noah — the same question, from your chair?"], ["me", "That she argues with her hands."], ["page", "Drafted for “What we talked about”: the same evening, from both chairs."]],
    replies:["What did you keep from that night?", "Where exactly did you stop on the walk back?", "What do you want to read in five years?", "Lovely. I’ve added that to “The walk back”."]
  }
});
Object.assign(BOOKS, {
  wedding: {
    meta:{ title:"Seven Steps and One Missing Shoe", by:"Ishita & Kabir", about:"Our wedding, the three days before it, and the first year after." },
    genre:"wedding",
    defaults:{ format:"portrait", mood:"warm", cover:"poster", voice:"qr", flaps:true, reveal:"auto", comic:true, comicStyle:"colour", comicLayout:"auto", drawings:"page", drawStyle:"pencil",
               panelPos:"right", panelLabels:"pictures", greeting:true, blessings:true, handwriting:true, writein:true, letter:true, numbers:true, tree:true, treeStyle:"auto" },
    coverPhoto:"c_wedding", coverKicker:"A wedding, kept",
    chapters:WEDDING_CHAPTERS, collage:["pheras", "haldi", "shoes", "vidaai"], greet:"v_w_hello", coverVoice:"v_w_hello",
    dedication:{ text:"For Badal the horse, who sat down, and for everyone who pushed.", sign:"I & K" },
    tree:{ title:"Two families, one mandap", sub:"Bengaluru on one side, Jaipur on the other", style:"branches", root:{ n:"Ishita & Kabir", r:"married in December", p:[
      { n:"Ishita", r:"Bengaluru", face:{ g:"f", skin:"#C68B65", hair:"#1E1612", shirt:"#B3261E", bindi:1, bg:"#FBE6E0" }, p:[
        { n:"Sudha", r:"Amma", face:{ g:"f", style:"bun", skin:"#C68B65", shirt:"#5E7A4A", pallu:"#D9A23A", bindi:1, bg:"#F3E3D3" }, p:[{ n:"Ajji", r:"Kamalamma", face:{ g:"f", style:"bun", skin:"#B9805C", shirt:"#7A2E4A", pallu:"#C9A45C", bindi:1, glasses:1, bg:"#EFE6D6" } }, { n:"Thatha", face:{ g:"m", skin:"#B9805C", hair:"#9A948A", shirt:"#F1EDE4", glasses:1, bg:"#EFE6D6" } }] },
        { n:"Ramesh", r:"Appa", face:{ g:"m", skin:"#B9805C", hair:"#5A5148", shirt:"#2F4A5C", glasses:1, bg:"#E3ECEF" }, p:[{ n:"Savitri", face:{ g:"f", style:"bun", skin:"#B9805C", shirt:"#3C4F5C", pallu:"#B3261E", bindi:1, bg:"#EAEFF2" } }, { n:"Gopal", face:{ g:"m", skin:"#B9805C", shirt:"#F1EDE4", bg:"#EAEFF2" } }] }] },
      { n:"Kabir", r:"Jaipur", face:{ g:"m", skin:"#C99A72", hair:"#1E1612", shirt:"#F1E3C6", glasses:1, beard:1, bg:"#E9EEF2" }, p:[
        { n:"Neelam", r:"Mummy", face:{ g:"f", skin:"#D9A983", hair:"#2B2118", shirt:"#C2566E", pallu:"#D9A23A", bindi:1, bg:"#FBE6E0" }, p:[{ n:"Nani", face:{ g:"f", style:"bun", skin:"#D49A74", shirt:"#6B5A8E", bindi:1, glasses:1, bg:"#F3ECE8" } }, { n:"Nana", face:{ g:"m", skin:"#D49A74", hair:"#9A948A", shirt:"#4E5A32", bg:"#F3ECE8" } }] },
        { n:"Anil", r:"Papa", face:{ g:"m", skin:"#C99A72", hair:"#5A5148", shirt:"#8E4B52", beard:1, bg:"#F3E3D3" }, p:[{ n:"Dadi", face:{ g:"f", style:"bun", skin:"#C99A72", shirt:"#2E6B5E", pallu:"#C9A45C", bindi:1, bg:"#EDF1F2" } }, { n:"Dadaji", face:{ g:"m", skin:"#C99A72", hair:"#D8D2C6", shirt:"#F1EDE4", glasses:1, beard:1, bg:"#EDF1F2" } }] }] } ] } },
    numbers:{ runhead:"One wedding, in numbers", h:"Three days", voice:null, items:[["612","guests, 580 invited"],["7","steps"],["1","horse, sitting"],["₹5,100","for two shoes"],["41","relatives from Jaipur"],["0","hours of sleep"]] },
    blessings:{ runhead:"From the elders", h:"Blessings", items:["v_w_ajji", "v_w_dada"] },
    hand:{ runhead:"In Kabir’s hand", text:"Ishita, I arrived ninety minutes late, on a borrowed scooter, without a band and without a horse. You were on the balcony, laughing. I knew then it would be all right. — K" },
    letter:{ h:"Open on our 25th anniversary", seal:"♥", to:"For us, in 2050", note:"To be opened on our twenty-fifth anniversary." },
    writein:"Left open for the next anniversary.", back:"Printed for the Hegde and Mathur families",
    labels:{ blessings:"Blessings from the elders, with their voices", handwriting:"A page in your own handwriting", writein:"A page left to write in", letter:"A letter for the 25th anniversary", numbers:"The wedding in numbers", tree:"Two family trees, meeting" },
    home:{ entries:58, progress:85, status:"Year 1" },
    people:{ admin:"Ishita", others:["Kabir", "Tara", "Ajji"] },
    feedHead:"From both families",
    feed:[["T", "#C2566E", "Tara", "added 34 photos to “One missing shoe”"], ["A", "#8E3B52", "Ajji", "recorded a blessing · yesterday"], ["K", "#3C4F5C", "Kabir", "told the scooter story, again"]],
    startNote:"Lovely. I’ve picked features that suit a wedding — change anything you like on the next screen.",
    question:"What went wrong that you now laugh about?",
    filed:"Year 1 · filed by the companion",
    newEntry:["“Mama-ji has asked for his nagin dance to get a full page.”", "Year 1 · filed under The baraat, by the companion"],
    entries:[
      ["Voice note · 0:51", "“The horse has sat down. I repeat, the horse has sat down.”", "The evening · filed under The baraat"],
      ["34 photos", "Joota chupai, from Tara’s phone.", "After midnight · filed under One missing shoe"],
      ["Scanned page", "Ajji’s recipe for the wedding payasa, in her handwriting.", "Family · waiting for your approval"]],
    thread:[
      ["ai", "You both mention the baraat being late. Kabir — what was happening on your side of the road?"],
      ["voice", "Voice note · 1:20"],
      ["ai", "A horse that sits down. Ishita, what could you see from the balcony?"],
      ["me", "Him on a scooter, holding his turban, waving."],
      ["page", "Drafted for “The horse sat down”: Arrive however you can. Nobody remembers the horse. Everybody remembers you came."]],
    replies:[
      "What did your father say when he saw the scooter?",
      "Who laughed first?",
      "What do you want to remember about that hour in twenty-five years?",
      "Lovely. I’ve added that to “The horse sat down”."]
  }
});
/* ---------------------------------------------------------------------
   THE VOICE OF EACH BOOK
   A book about a baby does not sound like a book about a hackathon. Each
   sample is written in the voice its subject asks for, and `sample` lists
   the pages the website shows: a short book, 14 pages, that still shows
   every kind of page that book has. (The app composes the full book.)
   --------------------------------------------------------------------- */
BOOKS.habit = {
  meta:{ title:"Show Up Anyway", by:"Dev Kulkarni", about:"One year at the gym, one line in a notebook every day." },
  genre:"habit",
  defaults:{ format:"portrait", mood:"modern", cover:"poster", voice:"qr", flaps:true, reveal:"auto", comic:true, comicStyle:"colour", comicLayout:"auto", drawings:"page", drawStyle:"pencil",
             panelPos:"right", panelLabels:"pictures", greeting:false, blessings:true, handwriting:true, writein:false, letter:true, numbers:true, tree:false, treeStyle:"auto" },
  emblem:"emblemCompass",
  chapters:HABIT_CHAPTERS, collage:["h_bar", "h_form", "h_bench", "h_notebook"], greet:"v_h_dev", coverVoice:"v_h_dev",
  dedication:{ text:"For Amma, who counted the eggs, and for Imran sir, who would not give me a plate.", sign:"Dev" },
  numbers:{ runhead:"The year in numbers", h:"One year", voice:"v_h_amma", items:[["365","lines in the notebook"],[String(HABIT_WENT),"mornings at the gym"],["52 → 61","kilos on the scale"],["20 → 80","kilos on the squat"],["1,460","eggs, Amma’s idea"],["2","weeks lost to a fever"]] },
  blessings:{ runhead:"Two voices from that year", h:"What they kept saying", items:["v_h_amma", "v_h_imran"] },
  hand:{ runhead:"From the notebook, day 147", text:"Did not want to go. Went. Squat 60 × 5. Wrote this down. That is three wins before seven in the morning." },
  letter:{ h:"For whoever is standing outside the door", seal:"D", to:"For the next one to start", note:"To be opened on the morning you nearly do not go." },
  writein:"Left open for your own day one.", back:"Printed for Dev Kulkarni",
  labels:{ blessings:"Two voices from that year", handwriting:"A page from your notebook", writein:"A page left for your own day one", letter:"A letter for whoever starts next", numbers:"The year in numbers", tree:"A family tree" },
  home:{ entries:365, progress:95, status:"Day 365" },
  people:{ admin:"Dev", others:["Amma"] },
  feedHead:"From the people who watched",
  feed:[["A", "#B3541E", "Amma", "recorded what she says every morning"], ["I", "#2B2E33", "Imran sir", "sent a photo of the empty bar"], ["D", "#14A39B", "Dev", "scanned 12 pages of the notebook"]],
  startNote:"Good. I’ve picked features for a year of one habit — change anything you like on the next screen.",
  question:"Which morning did you most want to stay in bed, and what got you out?",
  filed:"Day 365 · filed by the companion",
  newEntry:["“A new boy stood outside the door for ten minutes today. I knew what he was doing.”", "Day 365 · filed under What the year built, by the companion"],
  entries:[["Voice note · 0:07", "“Day one. Empty bar. Five squats and I am finished.”", "Day 1 · filed under Fifty-two kilos"], ["Scanned page", "Day 87: 55.4 kg, same as last week.", "Month 3 · filed under The plateau"], ["2 photos", "The bar, with nothing on it.", "Waiting for your approval"]],
  thread:[["ai", "You wrote the same weight five weeks running. What did you nearly do in week five?"], ["voice", "Voice note · 1:05"], ["ai", "Your notebook has every day of the year. Shall I print the whole year as one page, a dot for each day, with the weight under it?"], ["me", "Yes. Show the fever weeks too. I do not want it to look perfect."], ["page", "Made for “The mirror said nothing”: a year of mornings, one dot a day, gaps included."]],
  replies:["What did the first line in the notebook say?", "Who noticed the change before you did?", "What would you tell someone standing outside the door?", "Good. I’ve added that to “What the year built”."]
};

const voiceOf = (chapters, edits) => Object.entries(edits).forEach(([i, e]) => Object.assign(chapters[i], e));

// A first year: tender, a little poetic, honest about what it cost.
voiceOf(KIARA_CHAPTERS, {
  0:{ sub:"The world, rearranged at 4:52",
      story:[["The night you came","Nineteen hours, and then a cry that split the dark in two: the life before you, and this one. You were furious and perfect and weighed less than my handbag."],["What it asked of me","Everything, at once. My sleep, my body, my certainty. The nurse left the room and I held your head as if the whole sky were balanced on my palm."]],
      lesson:"I did not become your mother that morning. I became her slowly, one feed at a time, in the dark." },
  2:{ sub:"The longest road is eleven minutes",
      story:[["Two in the morning","You were a small furnace against my chest. 103 degrees. We ran to the car in our night clothes and your father drove as if the road could feel it."],["What we carried","A notebook. Every feed, every temperature, every hour, in my shaking handwriting. I would have traded every night of sleep I will ever have for one cool forehead."]],
      lesson:"Love is not only the soft things. Sometimes it is a list of numbers, kept at 2 a.m. by someone too frightened to stop writing." },
  4:{ sub:"Three hundred and sixty-five mornings",
      story:[["One candle","A small cake, one flame, and a whole family singing out of tune. You looked at the candle the way we have looked at you all year: as if nothing so bright had ever existed."],["What the year took, and gave","It took our evenings, our quiet, the people we used to be. It gave us you. We would pay it again."]],
      lesson:"The days were long and the year was a blink. Write it down while your hands still remember the weight of her." }
});

// Four years of engineering: cheeky, fast, pleased with itself.
voiceOf(ENG_CHAPTERS, {
  0:{ sub:"A robot, a rule, and a mess bill",
      story:[["The crime","First year. I spent my mess money on two motors and a sensor, and ate Maggi for nineteen days. The robot followed a black line straight off the table. I have never been prouder of anything that broke."],["The plan","Everyone was chasing marks. I decided to chase one question instead: what can I build that somebody would actually pay for? (Not the robot. Nobody paid for the robot.)"]],
      lesson:"Marks expire in July. Things you built keep working. Mostly." },
  1:{ sub:"Six idiots, one extension cord",
      story:[["The gang","Second year I found five people as unreasonable as me. We entered every hackathon in the state, including one we were not eligible for. Nobody checked."],["What it felt like","Like getting away with something. Thirty-six hours, no sleep, a demo that died at midnight and rose again at 3 a.m. on chai and one print statement."]],
      lesson:"Find friends who will stay up for your bad idea. Then stay up for theirs." },
  2:{ sub:"The year of almost",
      story:[["Confession","Third year I was extremely busy doing nothing. Almost started the project. Almost applied. I reached level 47 of a game I will not name, at 2 a.m., on a Tuesday."],["The ambush","Prof. Shah returned my assignment with six words on it: “Show me something you made.” No marks. Just that. I was furious for a week, and then I built something."]],
      lesson:"Busy is not the same as building. Your laptop knows the difference." },
  3:{ sub:"Dear fresher, sit down",
      story:[["What I would steal back","The first two years. Start building in semester one, when nobody expects anything and you can fail in complete privacy."],["Your homework","Every six months, ask: what can I do today that I could not do in January? If the answer is “nothing”, close the game. Yes, that one."]],
      lesson:"There is less time than you think. It is still enough. Go." }
});

// A company: blunt, dry, told by someone who nearly ran out of money.
voiceOf(COMPANY_CHAPTERS, {
  0:{ story:[["Day one","Four people. A borrowed garage. Two laptops, one of which smoked. An idea we could explain in a sentence and could not sell in ten."],["The honest part","It felt like freedom for about a week. Then I understood that every decision was ours, which meant every mistake was too, and nobody was coming to check."]],
      lesson:"Start before you are ready. Ready is a story you tell yourself to avoid starting." },
  1:{ story:[["Eleven nos","We pitched eleven investors. Eleven said no. Some were polite. One checked his phone. I kept a list, because I am petty and it turned out to be useful."],["The twelfth","She also said no. But first she asked who our customer really was, and we had four different answers. We argued in the lift all the way down."]],
      lesson:"A no costs nothing and teaches plenty. Collect them. They turn into the plan." },
  2:{ story:[["Nine days","A customer paid ninety days late. The account went quiet. Payroll was in nine days and I knew the number to the cent."],["What we did","Called everyone who owed us anything. Two of us skipped our own salaries and told nobody. I did not sleep properly until the 28th."]],
      lesson:"Revenue is an opinion. Cash is a fact. Watch the fact." },
  3:{ story:[["6:12 p.m., a Tuesday","Not a friend. Not a cousin being kind. A stranger found us, used the thing, and paid for it. We printed the receipt and taped it to the wall."],["What it meant","Five years of maybe became one small yes. We celebrated with one pizza and four forks, because that was the budget."]],
      lesson:"Talk to customers before you build the deck. They are the only investors who never lie." }
});

// A new country: quiet, homesick, dryly funny about it.
voiceOf(MILES_CHAPTERS, {
  0:{ story:[["The hallway","One suitcase on Mum’s bathroom scale: 23.0 kilos exactly. A whole life, edited down to what an airline allows. She kept adding tea bags when I was not looking."],["The window seat","I was brave at the gate. Somewhere over the sea I looked down and could not find anything I knew, and I was not brave at all."]],
      lesson:"Pack less. The heavy things are not in the case." },
  1:{ story:[["Arrivals","Thirty degrees in March, which is wrong. A room above a laundrette that smelled of other people’s clean clothes. A phone full of people asleep on the far side of the world."],["What I did instead of talking","I learned the tram map. All of it. I could get anywhere in the city and had nobody to meet when I got there."]],
      lesson:"The flight is the short part. Arriving takes about a year." },
  2:{ story:[["Winter","Dark when I left for work, dark when I came back. The barista knew my order and not my name. I counted that as a friendship, which tells you how it was going."],["The experiment","One month of saying yes to everything: five-a-side, a terrible book club, a colleague’s cousin’s birthday. Two of them stuck. That is a good return."]],
      lesson:"Lonely is not the same as alone. Lonely is being unknown. It mends one person at a time." },
  3:{ story:[["A slip of the tongue","I said “I’m going home” and meant my flat. A week later I said it on the phone and meant Mum’s kitchen. Both were true. Nobody tells you that it splits."],["What I would change","I would ring on Sundays from the very first week. Guilt grows quietly in the gap between calls."]],
      lesson:"Home is not the place you left. You learn to carry it, and then, somehow, to build it twice." }
});

// A first date: shy, close, noticing everything.
voiceOf(US_CHAPTERS, {
  0:{ story:[["The platform","We agreed to meet at the station because neither of us wanted to be late. We were both twenty minutes early, and both pretended we had only just arrived."],["What I noticed","She had made a playlist for the journey. He had made one too, and was far too shy to say so until Lyon."]],
      lesson:"Be early for the things that matter. It is how they find out." },
  1:{ story:[["Table five","The little place by the harbour, six tables, one candle each. We ordered the wrong dish, twice, and shared both plates without discussing it."],["What I noticed","She argues with her hands. He listens with his whole face. Three hours went by like twenty minutes, and I have been trying to slow time down ever since."]],
      lesson:"Pay attention. You are going to want every second of this later." },
  2:{ story:[["Everything except the weather","Books we had only pretended to read. Cities we might live in. What a family is for. Nobody looked at a phone. I kept thinking: do not say anything foolish. Then I did, and she laughed."]],
      lesson:"Listen to the answer, not for your turn." },
  3:{ story:[["The long way","We could have been back in ten minutes. We took forty, along the water, past five lamps and a boat called Patience. Our hands kept nearly touching."],["What I knew","By the third lamp I was sure. I said nothing. I am saying it now."]],
      lesson:"When the company is right, take the long way. Every time." }
});

// A wedding: excitement and nerves, two people guessing at a future, and
// the enormous arrangements around them.
voiceOf(WEDDING_CHAPTERS, {
  0:{ story:[["Two strangers and forty minutes","Two families, one café in Jayanagar, and a biodata that said Kabir enjoyed trekking. He has never trekked. He told me so in the first five minutes, and I thought: at least he is honest."],["What I could not know","Whether a person can be chosen in an afternoon. Whether I would still like his laugh in thirty years. He ordered a second filter coffee so the meeting could not end. I let him. That was my answer, and I was terrified of it."]] },
  2:{ story:[["Ninety days of arrangements","580 invitations. A caterer for 600, in case. Marigolds by the truckload, a mandap rebuilt twice, a seating plan that survived three family arguments, and one white horse named Badal, booked in March."],["The evening itself","The baraat was meant to take twenty minutes. It took ninety, lost its band, and arrived without its horse. From the balcony I watched him come round the corner on a borrowed scooter, holding his turban, waving. Every doubt I had went quiet."]] },
  6:{ story:[["After the lights came down","Nobody arranges the marriage. That part was ours. We learned who cooks and who must never be allowed to. We had our first real fight, about money, and our second, about the first."],["What we hope","A house with a balcony. His parents nearer. Children, perhaps, and we are both a little afraid to say when. We do not know how any of it goes. We know who we will be standing next to."]] }
});

// The cover of each book, as a film poster. `lines` is the title broken the
// way the poster sets it; `bill` is the small credit block along the foot.
Object.entries({
  kiara:  { art:"c_kiara", top:"A first year, kept", lines:["The Year", "You Taught Us"], tag:"365 nights. One very small teacher.", bill:"Kiara Rao · with Mumma & Papa · Dadi on the phone · Bruno as the dog · 1,100 night feeds" },
  eng:    { art:"c_eng", top:"Four years · one robot · zero sleep", lines:["What", "Engineering", "Taught Me"], tag:"Nobody paid for the robot.", badge:["2nd", "place!"], bill:"Written & survived by Arjun Nair · Hall B · Prof. Shah · five unreasonable friends · chai" },
  company:{ art:"garagec", top:"Issue No. 1", lines:["The", "Company", "We Built"], tag:"Eleven nos. One stranger. One pizza.", badge:["5", "years"], bill:"Sofía Martínez · Diego · Aarav · Mei · Mamá’s empanadas · one laptop that smoked" },
  miles:  { art:"c_miles", top:"Dublin to Melbourne · one way", lines:["10,000", "Miles From Home"], tag:"The flight is the short part.", bill:"Liam O’Connor · 23.0 kg · a room above a laundrette · Mum, every Sunday" },
  us:     { art:"c_us", top:"A first date, kept", lines:["The Beginning", "of Us"], tag:"Three hours that felt like twenty minutes.", bill:"Camille & Noah · table five · the wrong dish, twice · five lamps · a boat called Patience" },
  wedding:{ art:"c_wedding", top:"Bengaluru · Jaipur · three days in December", lines:["Seven Steps", "and One Missing Shoe"], tag:"The horse sat down. They got married anyway.", bill:"Ishita Hegde · Kabir Mathur · Badal the horse · Tara, 14, shoe thief · 612 guests · one borrowed scooter" },
  habit:  { art:"c_habit", top:"One year · one notebook · one empty bar", lines:["Show Up", "Anyway"], tag:"Day 1: 52 kilos. Day 365: still going.", badge:["365", "days"], bill:"Dev Kulkarni · Amma’s four eggs · Imran sir, who would not give him a plate · a 5:10 alarm" }
}).forEach(([id, poster]) => BOOKS[id].poster = poster);

// A book whose pictures are not all painted yet is kept off the shelf (the
// website's tab and the app's library drop it). Empty the list to show all.
const HELD_BACK = [];
HELD_BACK.forEach(id => delete BOOKS[id]);

const SAMPLE_PAGES = {
  kiara:  ["cover", "title", "photo0", "story0", "sketch2", "story2", "inside2", "story3", "comic4", "tree", "blessings", "letter", "strip", "back"],
  eng:    ["cover", "title", "photo0", "story0", "comic1", "story1", "sketch2", "story2", "photo3", "story3", "inside3", "numbers", "handwriting", "back"],
  company:["cover", "title", "comic0", "story0", "story1", "tally1", "story2", "inside2", "comic3", "story3", "timeline", "tree", "letter", "back"],
  miles:  ["cover", "title", "photo0", "story0", "story1", "map1", "sketch2", "story2", "story3", "clocks3", "numbers", "blessings", "letter", "back"],
  us:     ["cover", "title", "pullquote0", "spreadL0", "spreadR0", "story0", "story1", "inside1", "story2", "twov2", "story3", "foldout3", "tree", "back"],
  wedding:["cover", "title", "sketch0", "story0", "photo1", "inside1", "comic2", "story2", "photo3", "twov3", "tally4", "comic6", "story6", "back"],
  habit:  ["cover", "title", "photo0", "story0", "comic1", "story1", "sketch2", "story2", "streak2", "inside2", "photo3", "story3", "numbers", "back"]
};
// Cut the composed book down to its sample pages (the website calls this).
function sampleOnly(){
  const want = SAMPLE_PAGES[state.book];
  if (want) state.plan = want.map(k => state.plan.find(p => p.block + (p.ci ?? "") === k)).filter(Boolean);
}

let BOOK = BOOKS.kiara, CHAPTERS = KIARA_CHAPTERS;


/* ---------------------------------------------------------------------
   2. STATE
   f      = the features the person chose (screen 3)
   tweaks = changes made by asking the designer (screen 6)
   --------------------------------------------------------------------- */
const state = { book:null, saved:{}, meta:null, f:null, tweaks:null, plan:[], strip:[], notes:[], cur:0, history:[], copies:1, entries:0 };

// Open a book: keep the one you were in exactly as you left it.
function loadBook(id){
  if (state.book) state.saved[state.book] = { meta:state.meta, f:state.f, tweaks:state.tweaks, history:state.history, cur:state.cur, copies:state.copies, entries:state.entries };
  BOOK = BOOKS[id]; CHAPTERS = BOOK.chapters; state.book = id;
  Object.assign(state, state.saved[id] || { meta:{ ...BOOK.meta }, f:{ ...BOOK.defaults }, tweaks:{ photo:null, text:"full" }, history:[], cur:0, copies:1, entries:BOOK.home.entries });
  compose();
}


/* ---------------------------------------------------------------------
   3. THE COMPOSER
   Turns features + material into a layout plan: a list of pages, each
   naming a block and what fills it. This is the job the AI does in the
   real app (constrained to the same blocks and rules); here the rules
   are written out by hand so you can see them.
   --------------------------------------------------------------------- */
const MOODS = {
  classic:{ name:"Classic", desc:"ivory paper, olive cloth, a Didot serif, framed photos" },
  warm:   { name:"Warm",    desc:"cream paper, rose cloth, Garamond with handwritten accents, taped-in photos" },
  modern: { name:"Modern",  desc:"white paper, charcoal cloth, a light sans-serif, full-bleed photos" },
  playful:{ name:"Playful", desc:"warm white paper, sage cloth, rounded headings, taped-in photos" },
  bright: { name:"Bright",  desc:"board-book colours: a bold colour behind every chapter, stories in white boxes, rounded heavy headings, photos in thick white frames" }
};
// The board around the pages and the sound panel's housing take the book's colour.
MOODS.romance = { name:"Romance", desc:"light and quiet: warm white paper, pale blush linen, rose-gold foil, fine italic serif headings and generous white space" };
MOODS.comic   = { name:"Comic book", desc:"a comic-book edition: halftone paper, bold ink, primary colours, shouting lettering, stories in caption boxes" };
MOODS.atlas   = { name:"Atlas", desc:"map-paper cream, deep sea-blue cloth, a red route line, chapter openers like a travel journal" };
const BOARD = { classic:"#4E5A32", warm:"#8E4B52", modern:"#2B2E33", playful:"#5E9C86", bright:"#1B2350", romance:"#E9D6CF", atlas:"#2F4A5C", comic:"#14141C" };
const FORMATS = {
  portrait: { name:"Portrait A5",      size:"148 × 210 mm", ratio:148/210 },
  square:   { name:"Square",           size:"210 × 210 mm", ratio:1 },
  landscape:{ name:"Landscape album",  size:"297 × 210 mm", ratio:297/210 }
};
const STRIP_MAX = 8;
const ART_STYLE = { colour:"full colour", bw:"black-and-white ink", pencil:"pencil sketch", watercolour:"watercolour" };

function compose(){
  const f = state.f, t = state.tweaks;
  const photoStyle = t.photo || { classic:"framed", modern:"full", warm:"taped", playful:"taped", bright:"framed", romance:"full", atlas:"framed", comic:"framed" }[f.mood];
  const openers = f.mood === "classic" || f.mood === "modern" || f.mood === "atlas" || f.mood === "comic";
  const wide = f.format === "landscape";
  const plan = [];
  const add = (block, extra = {}) => plan.push({ block, ...extra });

  add("cover", { voices: f.voice === "cover" ? [BOOK.coverVoice] : [] });
  add("dedication");
  add("title");
  add("contents");
  CHAPTERS.forEach((c, ci) => {
    const v = c.voice ? [c.voice] : [];
    // One special device per chapter, so no book feels over-designed: an
    // event with many moments becomes a comic page (in place of its photo
    // page); a story with layers gets a lift-the-flap page. A moment with
    // no photo is drawn from the person's words — that stands in for the
    // photo, it isn't a device.
    const comic = f.comic && c.comic, inside = !comic && f.flaps && c.inside;
    const drawn = !c.photo && c.scene && f.drawings === "page";
    if (openers) add("opener", { ci });
    // A picture across both pages must start on a left-hand page.
    if (c.spread){ if (plan.length % 2 === 0) add("pullquote", { ci }); add("spreadL", { ci }); add("spreadR", { ci }); }
    // A comic strip sits on the story page itself; other comic layouts get a page.
    const onStory = comic && comicLayoutOf(c) === "strip";
    if (comic) add("comic", { ci, voices: [...(c.comic.voice ? [c.comic.voice] : []), ...(onStory ? v : [])] });
    if (wide && !comic) add("side", { ci, voices:v });
    else {
      if (c.photo && !comic) add("photo", { ci, photoStyle });
      if (drawn) add("sketch", { ci });
      if (!onStory) add("story", { ci, voices:v });
    }
    if (inside) add("inside", { ci });
    // The other devices, each chosen because of what the chapter is.
    if (c.tally)   add("tally", { ci });
    if (c.map)     add("map", { ci });
    if (c.clocks)  add("clocks", { ci });
    if (c.twov)    add("twov", { ci });
    if (c.foldout) add("foldout", { ci });
    if (c.streak)  add("streak", { ci });
  });
  if (f.timeline && BOOK.timeline) add("timeline");
  if (f.tree && BOOK.tree)         add("tree");
  const nv = BOOK.numbers.voice;
  if (f.numbers)     add("numbers", { voices: f.voice === "cover" || !nv ? [] : [nv], tone:"sun" });
  if (f.blessings)   add("blessings", { voices:BOOK.blessings.items, tone:"teal" });
  if (f.handwriting) add("handwriting");
  if (f.letter)      add("letter");
  if (f.writein)     add("writein");
  if (f.voice === "strip") add("strip");
  if (plan.length % 2 === 0) add("blank");        // a book ends on a right-hand page before its back cover
  add("back");

  // Which recordings go on the physical sound strip, in page order.
  const strip = [];
  if (f.voice === "strip")
    plan.forEach(p => (p.voices || []).forEach(v => { if (!strip.includes(v) && strip.length < STRIP_MAX) strip.push(v); }));

  // Where each chapter starts, for the contents page.
  CHAPTERS.forEach((c, ci) => { c.page = plan.findIndex(p => p.ci === ci); });

  // The designer's notes: why the book looks the way it does.
  const voiceNote = {
    app:   "Voice in the app only: every recording plays here beside its page; the printed book stays quiet.",
    qr:    "QR codes: each voice moment is printed as a code that plays the recording on any phone, for as long as the book exists.",
    strip: `Sound panel ${PANEL_POS[f.panelPos]}: ${strip.length} recordings on ${f.panelLabels === "pictures" ? "picture buttons (each shows its moment)" : "numbered buttons"}, built into the book itself: the board is made wider to hold the panel, so pages and panel are one object. Each voice page shows which button to press.`,
    cover: "Cover button: one recording plays when the cover is pressed; the others play in the app.",
    wave:  "Printed sound waves: each recording is printed as its own waveform in foil; hold a phone over it and the app plays the voice. No electronics in the book.",
    flap:  "Buttons under flaps: each voice page has its own small press-to-play button, hidden under a flap that says ‘lift to hear’."
  }[f.voice];
  const extras = ["blessings", "handwriting", "letter", "writein", "numbers"]
    .filter(k => f[k]).map(k => BOOK.labels[k].toLowerCase());
  state.notes = [
    `${FORMATS[f.format].name} (${FORMATS[f.format].size}): ${wide ? "each moment’s photo sits beside its story on one wide page" : "each moment gets a photo page and a story page"}.`,
    `${MOODS[f.mood].name} mood: ${MOODS[f.mood].desc}.`,
    `Photos: ${{ framed:"framed with a thin border and an italic caption", full:"printed edge to edge with the caption over the picture", taped:"taped in at a slight angle with a handwritten caption" }[photoStyle]}${t.photo ? " (changed at your request)" : ""}.`,
    openers ? "Each chapter opens on its own page with a large number — calm and formal." : "Chapters run straight into their photos — warmer, more like an album.",
    voiceNote,
    extras.length ? `Added because you chose them: ${extras.join(", ")}.` : "No extra pages chosen.",
    CHAPTERS.some(c => c.comic) ? (f.comic ? `Comic page: “${CHAPTERS.find(c => c.comic).comic.title}” had too many moments for one photo, so it is told in ${CHAPTERS.find(c => c.comic).comic.panels.length} panels in rows, with captions and speech balloons, in ${ART_STYLE[f.comicStyle]}, laid out as ${{ grid:"rows of panels", splash:"one big panel with four small ones", strip:"a strip of three above the story", vertical:"panels stacked like a scroll" }[comicLayoutOf(CHAPTERS.find(c => c.comic))]}.` : "Comic pages off: busy events stay as photo and story pages.") : "",
    CHAPTERS.some(c => c.scene) ? (f.drawings === "off" ? "Moments with no photo stay as text." : `Drawn from memory: “${CHAPTERS.find(c => c.scene).title}” has no photo, so it is drawn from ${CHAPTERS.find(c => c.scene).scene.by}’s description, in ${ART_STYLE[f.drawStyle]}, ${f.drawings === "page" ? "as a full page" : "small, on the story page"}.`) : "",
    f.flaps ? `How hidden things open${f.reveal && f.reveal !== "auto" ? " (set by you for every page)" : ", chosen for each story"}: ${plan.filter(p => p.block === "inside").map(p => { const c = CHAPTERS[p.ci], M = MECHANISMS[mechanismFor(c)]; return `“${c.inside.title}” as ${M.name.toLowerCase()}, because ${M.why}`; }).join("; ") || "no page needs it"}.${CHAPTERS.some(c => c.behind && c.photo) ? " Photos lift to show what was just outside the frame." : ""}` : "Nothing opens: every page prints flat.",
    ({ poster:"Cover: a film poster — one picture across the whole cover, the title set into it, a line of credits along the foot.", collage:"Cover: the book’s moments as a collage in angled panels, the title on a band across the middle.", window:"Cover: cloth with a window cut into it, showing one moment; the title below.", type:"Cover: no picture — the title alone, set large, one word to a line." })[f.cover] || `Cover: ${f.cover}, foil title.`,
    ...CHAPTERS.filter(c => c.spread).map(c => `Across both pages: “${c.title}” opens with one picture spread over two facing pages — the composer starts it on a left-hand page.`),
    ...CHAPTERS.filter(c => c.foldout).map(c => `Fold-out: “${c.foldout.title}” is a panorama that folds into the page and opens out to three pages wide.`),
    ...CHAPTERS.filter(c => c.map).map(c => `Route map: “${c.title}” is a journey, so it gets a map with pins; tap a pin to read what happened there.`),
    ...CHAPTERS.filter(c => c.clocks).map(c => `Two clocks: “${c.title}” is about two places at once, so it shows both times side by side.`),
    ...CHAPTERS.filter(c => c.twov).map(c => `Two voices: “${c.title}” is told from both chairs, side by side.`),
    ...CHAPTERS.filter(c => c.streak).map(c => `A year at a glance: “${c.title}” was kept one day at a time, so the whole year is printed as one page: a dot for every day, missed ones included, and the number on the scale under it.`),
    ...CHAPTERS.filter(c => c.tally).map(c => `Tally: “${c.title}” was eleven nos and a question, so it is printed as eleven stamps and one question mark.`),
    f.tree && BOOK.tree ? `Tree: “${BOOK.tree.title}”, drawn as ${BOOK.tree.style === "team" ? "a growth chart, one dot per person and one column per year" : (f.treeStyle === "fan" ? "a fan of generations" : (BOOK.tree.root.p && BOOK.tree.root.p.length === 2 && BOOK.tree.root.n.includes("&") ? "two family trees whose branches meet" : "a tree with branches, the oldest generation at the top"))}.` : "",
    f.timeline && BOOK.timeline ? `Timeline: “${BOOK.timeline.title}”.` : "",
    f.greeting ? "Greeting: a light-sensitive sound module plays a welcome the moment the cover is opened, like a musical greeting card." : "No greeting on opening.",
    `${plan.length} pages${t.text === "short" ? ", short text (changed at your request)" : ", full stories"}. In the real app the print rules — safe area, photo resolution, page count in multiples of four — are checked here before ordering.`
  ].filter(Boolean);
  state.plan = plan;
  state.strip = strip;
  state.cur = Math.min(state.cur, plan.length - 1);
}


/* ---------------------------------------------------------------------
   4. THE RENDERER
   One page of the plan -> HTML, using the page designs in
   css/book-pages.css plus the blocks in app.css section 6.
   --------------------------------------------------------------------- */
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[ch]));

function voiceEl(id){
  if (!id) return "";
  const v = VOICES[id], mode = state.f.voice;
  const n = state.strip.indexOf(id) + 1;
  // A film is shown the same way in every book: a still from it with a play
  // mark, what it is and who filmed it. A click opens it and it plays.
  if (v.film)
    return `<div class="qr vq kc kfilm" data-v="${id}" role="button" tabindex="0" aria-label="Play the video: ${esc(v.label)}"><span class="kc-film" style="background-image:url('${FILM_BASE}${v.film}.jpg')"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.5v11l9-5.5z"/></svg></span><p><span class="kc-kind"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h10v10H3zM13 8.5l5-3v9l-5-3z"/></svg>Video · ${v.len}</span><b>${esc(v.label)}</b><i>${esc(v.who)}</i></p></div>`;
  if (mode === "strip" && n)
    return state.f.panelLabels === "pictures"
      ? `<button type="button" class="vbtn" data-v="${id}"><span class="vnum pic">${picEl(id)}</span>${esc(v.label)}</button>`
      : `<button type="button" class="vbtn" data-v="${id}"><span class="vnum">${n}</span>${esc(v.label)}</button>`;
  if (mode === "wave")
    return `<button type="button" class="vwave" data-v="${id}">${waveSVG(v.seed)}<span><b>${esc(v.label)}</b>${esc(v.who)} · ${v.len}</span></button>`;
  if (mode === "flap")
    return `<div class="vflap">${flapEl(`<span class="vlid">♪ ${esc(v.label)}</span>`, `<button type="button" class="vbtn" data-v="${id}"><span class="play">▶</span>${esc(v.label)} · ${v.len}</button>`, "mini")}</div>`;
  if (mode === "qr"){
    // A keepsake card: the printed code (a stand-in here), what it holds,
    // and a play mark. In print it is scanned; on screen a click plays it.
    const kind = v.kind || "Voice note";
    const icon = kind === "Video" ? '<path d="M3 5h10v10H3zM13 8.5l5-3v9l-5-3z"/>' : kind === "Photograph" ? '<path d="M2 5h16v11H2zM6 3h8v2H6z"/><circle cx="10" cy="10.5" r="3" fill="var(--page)"/>' : '<path d="M4 8v4M7 5v10M10 3v14M13 6v8M16 8v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
    return `<div class="qr vq kc" data-v="${id}" role="button" tabindex="0" aria-label="Play: ${esc(v.label)}"><span class="kc-code"><canvas class="qrc" data-seed="${v.seed}" width="25" height="25"></canvas></span><p><span class="kc-kind"><svg viewBox="0 0 20 20" aria-hidden="true">${icon}</svg>${kind} · ${v.len}</span><b>${esc(v.label)}</b><i>${esc(v.who)}</i></p><span class="kc-play" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M7 4.5v11l9-5.500z"/></svg></span></div>`;
  }
  return `<button type="button" class="vbtn" data-v="${id}"><span class="play">▶</span>${esc(v.label)} · ${v.len}</button>`;
}

// The recording drawn as its own sound wave (printed in foil or ink).
function waveSVG(seed){
  let x = seed * 7919, bars = "";
  for (let i = 0; i < 56; i++){
    x = (x * 9301 + 49297) % 233280;
    const env = Math.sin(Math.PI * (i + .5) / 56) ** .6, h = 3 + env * (6 + (x / 233280) * 26);
    bars += `<rect x="${i * 3.6}" y="${20 - h / 2}" width="2" height="${h}" rx="1"/>`;
  }
  return `<svg viewBox="0 0 200 40" aria-hidden="true">${bars}</svg>`;
}

function photoEl(key, cap, style, behind){
  let svg = style === "full" ? pictureOf(key).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ') : pictureOf(key);
  if (state.f.flaps && behind)
    svg = `<div class="explore ph">${flapEl(svg.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ') + '<span class="ltab">Lift</span>',
      `<div class="layer l0"><span class="lk">Behind the photo</span><p>${esc(behind)}</p></div>`)}</div>`;
  return `<figure class="photo ${style === "taped" ? "" : style}">${svg}<figcaption>${esc(cap)}</figcaption></figure>`;
}

// A flap: the lid (what you see) on top, the inside underneath. An inside
// can hold another, smaller flap, so a picture opens in layers.
function flapEl(lid, inside, cls = ""){
  return `<div class="flap ${cls}"><div class="flap-in">${inside}<button type="button" class="fclose" aria-label="Fold the flap back">↺</button></div><button type="button" class="lid" aria-expanded="false">${lid}</button></div>`;
}
// A picture on a flap shows whole, on its own background colour.
const bgOf = svg => (svg.match(/<rect[^>]*fill="(#[0-9A-Fa-f]{3,6})"/) || [])[1] || "#1B2350";
function lidArt(l, k){
  if (l.photo || l.art){
    const svg = pictureOf(l.photo || l.art);
    return `<span class="lart" style="background:${bgOf(svg)}">${svg}</span><span class="ltab">${esc(l.label)}</span>`;
  }
  return `<span class="licon l${k}">${ICONS[l.icon]}<b>${esc(l.label)}</b></span>`;
}
function layerHTML(s, k, skin){
  const L = s.layers[k], n = s.layers.length;
  const sub = k + 1 < n ? flapEl(skin === "envelope" ? envLid(L.lid) : lidArt(L.lid, k + 1), layerHTML(s, k + 1, skin), "inner") : "";
  return `${layerCard(L, k, n)}${sub}`;
}
const layerCard = (L, k, n, tag = "div") => `<${tag} class="layer l${k}${L.mono ? " mono" : ""}"><h5>${esc(L.h)}</h5><p>${esc(L.t)}</p></${tag}>`;
const lidPic = l => { const svg = pictureOf(l.photo || l.art); return `<span class="lart" style="background:${bgOf(svg)}">${svg}</span>`; };
// An envelope: the picture as its stamp, the label as its address.
const envLid = (l, pic) => `<span class="env"><span class="envflap"></span>${pic ? `<span class="stamp">${pic}</span>` : (l.icon ? `<span class="stamp ic">${ICONS[l.icon]}</span>` : "")}<b>${esc(l.label)}</b></span>`;

/* The ways a hidden page can open. Each suits some kinds of story and some
   kinds of book; the composer picks the best fit for every page, so two
   books (or two pages) rarely open the same way. The person can override. */
const MECHANISMS = {
  layers:    { name:"Layered flaps", cue:"Lift", kinds:["mind"], genres:["baby", "family", "kids"],
               why:"it goes deeper into one person, layer by layer",
               render:s => flapEl(lidArt(s.lid, 0), layerHTML(s, 0)) },
  drawer:    { name:"A pull-out drawer", cue:"Pull", kinds:["record", "hidden"], genres:[],
               why:"it is something that was kept, so it slides out like a drawer",
               render:s => flapEl(lidPic(s.lid) + '<span class="handle"></span><span class="ltab">' + esc(s.lid.label) + "</span>", layerHTML(s, 0)) },
  envelope:  { name:"Envelopes inside envelopes", cue:"Open", kinds:["secret", "letter"], genres:["wedding", "love"],
               why:"it was said once, privately, so each layer is opened rather than lifted",
               render:s => flapEl(envLid({ ...s.lid, label:"Open" }, pictureOf(s.lid.photo || s.lid.art)), layerHTML(s, 0, "envelope")) },
  wheel:     { name:"A turning wheel", cue:"Turn", kinds:["perspectives", "steps"], genres:["family"],
               why:"it is one moment seen several ways, so you turn from one to the next",
               render:s => wheelHTML(s) },
  scratch:   { name:"Scratch to reveal", cue:"Scratch", kinds:["surprise"], genres:["kids"],
               why:"the last line is a surprise, so the reader uncovers it",
               render:s => scratchHTML(s) },
  pocket:    { name:"A pocket of keepsakes", cue:"Pull", kinds:["keepsakes"], genres:["love", "travel", "migration", "wedding"],
               why:"they are things that were kept — tickets, receipts, notes — so they live in a pocket you can pull them from",
               render:s => `<div class="pocket"><div class="pk-cards">${s.layers.map((L, k) => `<div class="pkc ${L.look || "ticket"}" style="--k:${k};--n:${s.layers.length}"><b>${esc(L.h)}</b><span>${esc(L.t)}</span></div>`).join("")}</div><div class="pk-front"><span>${esc(s.title)}</span></div><button type="button" class="pk-pull">Pull</button></div>` },
  blueprint: { name:"An annotated blueprint", cue:"Key", kinds:["mind", "how-it-works"], genres:["engineering", "work", "science"],
               why:"in a book about engineering, the inside of a moment is drawn like a technical drawing, with numbered callouts",
               render:s => blueprintHTML(s) }
};
function mechanismFor(c){
  const r = state.f.reveal;
  if (r && r !== "auto" && MECHANISMS[r]) return r;
  const k = c.inside.kind, g = BOOK.genre;
  const score = id => (MECHANISMS[id].kinds.includes(k) ? 2 : 0) + (MECHANISMS[id].genres.includes(g) ? 1 : 0);
  return Object.keys(MECHANISMS).reduce((best, id) => score(id) > score(best) ? id : best, "layers");
}

// A disc behind the page turns; a window shows one view at a time.
function wheelHTML(s){
  const n = s.layers.length + 1;
  const views = [lidPic(s.lid), ...s.layers.map((L, k) => layerCard(L, k, s.layers.length))];
  return `<div class="wheel" data-k="0" data-n="${n}"><div class="disc"><i></i></div><div class="wwin">${views.map((v, k) => `<div class="ws${k ? "" : " on"}">${v}</div>`).join("")}</div><button type="button" class="wturn">Turn ↻</button></div>`;
}
// Everything printed, except the last line, which is under a scratch panel.
function scratchHTML(s){
  const n = s.layers.length, last = s.layers[n - 1];
  return `<div class="scratch"><div class="sc-pic">${lidPic(s.lid)}</div>${s.layers.slice(0, -1).map((L, k) => `<p class="sc-l"><b>${esc(L.h)}.</b> ${esc(L.t)}</p>`).join("")}<div class="scbox layer l${n - 1}"><span class="lk">${n} of ${n}</span><h5>${esc(last.h)}</h5><p>${esc(last.t)}</p><canvas class="scratchc" aria-label="Scratch to reveal"></canvas></div></div>`;
}
// The picture as a technical drawing; numbered callouts open notes.
function blueprintHTML(s){
  const pts = s.points || [[25, 30], [55, 25], [80, 45]];
  return `<div class="blueprint callouts${RASTER[s.lid.photo || s.lid.art] ? " sketchbook" : ""}"><div class="bp-art">${pictureOf(s.lid.photo || s.lid.art)}</div>${s.layers.map((L, k) => `<button type="button" class="bpn" data-k="${k}" style="left:${pts[k][0]}%;top:${pts[k][1]}%" aria-label="${esc(L.h)}">${k + 1}</button>`).join("")}<ol class="bp-key">${s.layers.map((L, k) => `<li class="bpc" data-k="${k}"><b>${esc(L.h)}</b> ${esc(L.t)}</li>`).join("")}</ol><span class="bp-title">Drawn from memory · scale 1:1</span></div>`;
}
// Scratch panels are painted once the page is on screen.
function initScratch(){
  _qq("canvas.scratchc:not([data-ready])").forEach(cv => {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const d = devicePixelRatio || 1, g = cv.getContext("2d");
    cv.width = r.width * d; cv.height = r.height * d; cv.dataset.ready = 1;
    const gr = g.createLinearGradient(0, 0, cv.width, cv.height);
    gr.addColorStop(0, "#C9CBD1"); gr.addColorStop(.5, "#EDEEF1"); gr.addColorStop(1, "#AFB2BA");
    g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = "#6B6E78"; g.font = `600 ${12 * d}px Commissioner, sans-serif`; g.textAlign = "center";
    g.fillText("✦ Scratch ✦", cv.width / 2, cv.height / 2 + 4 * d);
    let on = false;
    const rub = e => { if (!on) return; const b = cv.getBoundingClientRect(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc((e.clientX - b.left) * d, (e.clientY - b.top) * d, 14 * d, 0, 7); g.fill(); };
    cv.addEventListener("pointerdown", e => { on = true; cv.setPointerCapture(e.pointerId); rub(e); e.stopPropagation(); });
    cv.addEventListener("pointermove", rub);
    cv.addEventListener("pointerup", e => { on = false; e.stopPropagation(); });
  });
}

function storyBody(c){
  if (state.tweaks.text === "short") return `<p class="lead">${esc(c.story[0][1])}</p>`;
  return `<dl>${c.story.map(([dt, dd]) => `<div><dt>${esc(dt)}</dt><dd>${esc(dd)}</dd></div>`).join("")}</dl>`;
}

function renderPage(i){
  const p = state.plan[i], f = state.f, m = state.meta;
  const num = `<span class="num">${i}</span>`;
  const c = p.ci != null ? CHAPTERS[p.ci] : null;
  switch (p.block){
    case "cover": {
      const btn = f.voice === "cover" ? `<button type="button" class="coverbtn" data-v="${BOOK.coverVoice}"><i></i>Press</button>` : "";
      if (f.cover === "collage"){
        const shards = BOOK.collage.map((k, n) => `<div class="sh s${n}">${pictureOf(k).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ')}</div>`).join("");
        return `<div class="cover collage"><div class="shards">${shards}</div><div class="cband"><div class="ct">${esc(m.title)}</div><div class="ca">${esc(m.by)}</div></div><div class="cb"><i role="img" aria-label="Empeirya"></i></div>${btn}</div>`;
      }
      if (f.cover === "window"){
        const pic = pictureOf(BOOK.collage[0]).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
        return `<div class="cover window"><div class="cwin">${pic}</div><div class="ct">${esc(m.title)}</div><div class="ca">${esc(m.by)}</div><div class="cb"><i role="img" aria-label="Empeirya"></i></div>${btn}</div>`;
      }
      // A cover made from what is inside the book: the thing becomes the cover, the title is written on it.
      if (f.cover === "concept" && BOOK.concept){
        const k = BOOK.concept, art = uniq(ART[k.art]).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
        if (k.kind === "blueprint")
          return `<div class="cover concept cn-blueprint">${art}<div class="bpc-head"><span>${esc(k.sheet)}</span><div class="ct">${esc(m.title)}</div></div><div class="bpc-block">${k.block.map(([a, b]) => `<div><i>${esc(a)}</i><b>${esc(b === "{by}" ? m.by : b)}</b></div>`).join("")}</div>${btn}</div>`;
        if (k.kind === "airmail")
          return `<div class="cover concept cn-airmail">${art}<div class="am-addr"><span class="am-to">${esc(k.to)}</span><div class="ct">${esc(m.title)}</div><div class="ca">${esc(m.by)}</div></div>${btn}</div>`;
        if (k.kind === "napkin")
          return `<div class="cover concept cn-napkin">${art}<div class="nk-title"><div class="ct">${esc(m.title)}</div></div><div class="nk-by">${esc(m.by)}</div>${btn}</div>`;
      }
      if (f.cover === "art" && BOOK.coverArt){
        const pic = uniq(ART[BOOK.coverArt]).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
        return `<div class="cover artc ${BOOK.coverArt}">${pic}<div class="ac-frame"></div><div class="ac-title"><span class="ac-kicker">${esc(BOOK.coverKicker || "")}</span><div class="ct foil">${esc(m.title)}</div><div class="ca">${esc(m.by)}</div></div><div class="cb foil">Empeirya</div>${btn}</div>`;
      }
      if (f.cover === "foil" && BOOK.emblem){
        return `<div class="cover foilc"><div class="fc-frame"><i></i><i></i><i></i><i></i></div><div class="fc-emblem foil-ink">${uniq(ART[BOOK.emblem])}</div><div class="ct foil">${esc(m.title)}</div><div class="fc-rule foil-ink">◆</div><div class="ca foil">${esc(m.by)}</div><div class="cb foil">Empeirya</div>${btn}</div>`;
      }
      if (f.cover === "comic"){
        const pic = pictureOf(BOOK.comicArt || BOOK.collage[0]).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
        return `<div class="cover comicc"><div class="cc-top"><span class="cc-issue">No. 1</span><span class="cc-yrs">${esc(m.about)}</span></div><div class="cc-title">${m.title.split(" ").map(w => `<span>${esc(w)}</span>`).join(" ")}</div><div class="cc-panel">${pic}</div><div class="cc-by">${esc(m.by)}</div>${btn}</div>`;
      }
      // A film poster: the picture fills the cover and the title is set
      // into it, the way a film's is. Each book carries its own poster.
      if (f.cover === "poster" && BOOK.poster){
        const P = BOOK.poster, pic = pictureOf(P.art).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
        const lines = m.title === BOOK.meta.title ? P.lines : [m.title];
        return `<div class="cover poster p-${state.book}"><div class="po-img">${pic}</div><div class="po-fx"></div>${P.top ? `<div class="po-top">${esc(P.top)}</div>` : ""}${P.badge ? `<div class="po-badge">${P.badge.map(esc).join("<br>")}</div>` : ""}<div class="po-main"><div class="po-tag">${esc(P.tag)}</div><div class="po-title">${lines.map(l => `<span>${esc(l)}</span>`).join("")}</div><div class="po-by">${esc(m.by)}</div></div><div class="po-bill">${esc(P.bill)}</div>${btn}</div>`;
      }
      if (f.cover === "photo"){
        const pic = pictureOf(BOOK.coverPhoto || BOOK.collage[0]).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ');
        return `<div class="cover photoc"><div class="pcimg">${pic}</div><div class="pct"><div class="ct">${esc(m.title)}</div><span class="pcr"></span><div class="ca">${esc(m.by)}</div></div>${btn}</div>`;
      }
      if (f.cover === "type")
        return `<div class="cover typo"><div class="tt">${m.title.split(" ").map(w => `<span>${esc(w)}</span>`).join("")}</div><div class="ca">${esc(m.by)}</div>${btn}</div>`;
      return `<div class="cover ${f.cover === "cloth" ? "" : f.cover}"><svg class="emb"><use href="#heart"/></svg><div class="ct">${esc(m.title)}</div><div class="cr"></div><div class="ca">${esc(m.by)}</div><div class="cb"><i role="img" aria-label="Empeirya"></i></div>${btn}</div>`;
    }
    case "dedication":
      return `<div class="pg endp"><div class="dedic">${esc(BOOK.dedication.text)}<small>${esc(BOOK.dedication.sign)}</small></div></div>`;
    case "title":
      return `<div class="pg titlepg"><span class="tb"><i role="img" aria-label="Empeirya"></i></span><h4>${esc(m.title)}</h4><span class="sub">${esc(m.about)}</span><span style="font-size:1.2em">${esc(m.by)}</span>${num}</div>`;
    case "contents":
      return `<div class="pg"><span class="runhead">Contents</span><ul class="toc">${CHAPTERS.map(ch => `<li><b>${ch.num}</b><div>${esc(ch.title)}<i>${esc(ch.sub)}</i></div><span>${ch.page}</span></li>`).join("")}</ul>${num}</div>`;
    case "opener":
      return `<div class="pg chap"><span class="roman">${c.num}</span><h4>${esc(c.title)}</h4><blockquote>“${esc(c.lesson)}”</blockquote><span class="meta">${c.when}</span>${num}</div>`;
    case "photo": {
      if (p.photoStyle === "full") return photoEl(c.photo, c.cap, "full", c.behind);
      const head = (f.mood === "warm" || f.mood === "playful") ? `<h4>${esc(c.title)}</h4>` : "";
      return `<div class="pg photopg"><span class="runhead">${c.when}</span>${head}${photoEl(c.photo, c.cap, p.photoStyle, c.behind)}${num}</div>`;
    }
    case "comic": {
      const cm = c.comic, lay = comicLayoutOf(c), list = lay === "strip" ? cm.panels.slice(0, 3) : cm.panels;
      const story = lay === "strip" ? `<h4>${esc(c.title)}</h4>${storyBody(c)}<p class="hl">${esc(c.lesson)}</p>` : "";
      const panels = list.map(pn => `<div class="cp${pn.wide && lay === "grid" ? " wide" : ""}">${pictureOf(pn.art).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ')}<span class="ccap">${esc(pn.cap)}</span>${pn.say ? `<span class="cbub">${esc(pn.say)}</span>` : ""}${pn.sfx ? `<span class="csfx">${esc(pn.sfx)}</span>` : ""}</div>`).join("");
      return `<div class="pg comicpg art-${f.comicStyle} lay-${lay}"><span class="runhead">${c.when} · ${esc(cm.title)}</span><div class="comic ${lay}">${panels}</div>${story}${(p.voices || []).map(voiceEl).join("")}${num}</div>`;
    }
    case "sketch":
      return `<div class="pg sketchpg art-${f.drawStyle}"><span class="runhead">${c.when} · ${esc(c.sub)}</span>${sketchEl(c)}${num}</div>`;
    case "story":
      return `<div class="pg${!c.photo && c.scene && f.drawings === "spot" ? ` art-${f.drawStyle}` : ""}"><span class="runhead">${c.when} · ${esc(c.title)}</span><h4>${esc(c.title)}</h4>${!c.photo && c.scene && f.drawings === "spot" ? sketchEl(c, true) : ""}${storyBody(c)}<p class="hl">${esc(c.lesson)}</p>${voiceEl(c.voice)}${num}</div>`;
    case "inside": {
      const mech = mechanismFor(c), M = MECHANISMS[mech];
      return `<div class="pg insidepg"><span class="runhead">${c.when} · ${esc(c.sub)}</span><h4>${esc(c.inside.title)}</h4><div class="explore rv-${mech}">${M.render(c.inside)}</div>${num}</div>`;
    }
    case "side":
      return `<div class="pg side">${c.photo ? photoEl(c.photo, c.cap, state.tweaks.photo === "full" ? "framed" : (f.mood === "warm" || f.mood === "playful" ? "taped" : "framed"), c.behind) : `<div class="col"><span class="roman" style="font-family:var(--display);font-size:5em;color:var(--gold-ink);line-height:1">${c.num}</span></div>`}<div class="col"><span class="runhead" style="text-align:left">${c.when}</span><h4>${esc(c.title)}</h4>${storyBody(c)}<p class="hl">${esc(c.lesson)}</p>${voiceEl(c.voice)}</div>${num}</div>`;
    case "numbers":
      return `<div class="pg"><span class="runhead">${esc(BOOK.numbers.runhead)}</span><h4>${esc(BOOK.numbers.h)}</h4><div class="nums">${BOOK.numbers.items.map(([b, t]) => `<div><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join("")}</div>${(p.voices || []).map(voiceEl).join("")}${num}</div>`;
    case "blessings":
      return `<div class="pg"><span class="runhead">${esc(BOOK.blessings.runhead)}</span><h4>${esc(BOOK.blessings.h)}</h4><div class="bless">${BOOK.blessings.items.map(id => `<div class="bl"><b>${esc(VOICES[id].who)}</b><q>${esc(VOICES[id].text)}</q>${voiceEl(id)}</div>`).join("")}</div>${num}</div>`;
    case "handwriting":
      return `<div class="pg handpg"><span class="runhead">${esc(BOOK.hand.runhead)}</span><p class="hn">${esc(BOOK.hand.text)}</p>${num}</div>`;
    case "letter":
      return `<div class="pg"><span class="runhead">Letters for later</span><h4>${esc(BOOK.letter.h)}</h4><div class="envelope"><span class="seal">${esc(BOOK.letter.seal)}</span></div><p class="letter-to">${esc(BOOK.letter.to)}</p><p class="sub" style="text-align:center">${esc(BOOK.letter.note)}</p>${num}</div>`;
    case "writein":
      return `<div class="pg handpg"><span class="runhead">Your page</span><div class="hn empty" aria-hidden="true"></div>${num}</div>`;
    case "strip": {
      const pics = f.panelLabels === "pictures";
      const art = state.strip.map((id, k) => pics ? `<i class="pa">${picEl(id)}</i>` : `<i>${k + 1}</i>`).join("");
      const list = state.strip.map((id, k) => `<li data-v="${id}" role="button" tabindex="0"><span class="sn ${pics ? "pic" : ""}">${pics ? picEl(id) : k + 1}</span>${esc(VOICES[id].label)} — ${esc(VOICES[id].who)}</li>`).join("");
      return `<div class="pg"><span class="runhead">The voices</span><h4>Voices in this book</h4><div class="stripart ${pics ? "pics" : ""}" aria-hidden="true">${art}</div><ol class="striplist">${list}</ol>${num}</div>`;
    }
    case "pullquote":
      return `<div class="pg pullq"><span class="pqn">${c.num}</span><blockquote>“${esc(c.lesson)}”</blockquote><span class="meta">${esc(c.sub)}</span>${num}</div>`;
    case "spreadL": case "spreadR": {
      const sp = c.spread, pic = pictureOf(sp.art).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" '), L = p.block === "spreadL";
      // The picture runs across the top of both pages; the words sit below it, on paper.
      return `<div class="pg spreadpg ${L ? "sl" : "sr"}"><div class="spimg">${pic}</div><div class="spband">${L ? `<span class="runhead">${c.when} · ${esc(c.sub)}</span><h4>${esc(c.title)}</h4>` : `<p>${esc(sp.line)}</p>${voiceEl(c.voice)}`}</div></div>`;
    }
    case "foldout": {
      const fo = c.foldout, pic = pictureOf(fo.art).replace("<svg ", '<svg preserveAspectRatio="xMinYMid slice" ');
      return `<div class="pg foldpg"><span class="runhead">${c.when} · ${esc(c.sub)}</span><h4>${esc(fo.title)}</h4><button type="button" class="fold" data-fold="${fo.art}" data-cap="${esc(fo.line)}"><span class="fold-img">${pic}</span><span class="fold-panel"></span><span class="ltab">Unfold</span></button><p class="foldline">${esc(fo.line)}</p>${num}</div>`;
    }
    case "map": {
      const mp = c.map;
      return `<div class="pg mappg"><span class="runhead">${c.when} · ${esc(c.sub)}</span><h4>${esc(mp.title)}</h4><div class="mapv callouts">${mapSVG(mp)}<ol class="bp-key">${mp.pins.map((pn, k) => `<li class="bpc" data-k="${k}"><b>${esc(pn.n)}</b> ${esc(pn.t)}</li>`).join("")}</ol></div>${num}</div>`;
    }
    case "clocks": {
      const ck = c.clocks, one = x => `<div class="clk">${clockSVG(x.h, x.m)}<b>${esc(x.city)}</b><span>${String(x.h).padStart(2, "0")}:${String(x.m).padStart(2, "0")}</span><p>${esc(x.note)}</p></div>`;
      return `<div class="pg clockpg"><span class="runhead">${c.when} · ${esc(c.sub)}</span><h4>${esc(ck.title)}</h4><div class="clocks">${one(ck.a)}<i class="clk-line"></i>${one(ck.b)}</div><p class="hl">${esc(c.lesson)}</p>${num}</div>`;
    }
    case "twov": {
      const tv = c.twov;
      return `<div class="pg twovpg"><span class="runhead">${c.when} · ${esc(c.sub)}</span><h4>${esc(tv.title)}</h4><div class="twov"><div class="tv a"><b>${esc(tv.a.who)}</b><p>${esc(tv.a.text)}</p></div><svg class="tvh"><use href="#heart"/></svg><div class="tv b"><b>${esc(tv.b.who)}</b><p>${esc(tv.b.text)}</p></div></div>${num}</div>`;
    }
    case "tally": {
      const tl = c.tally;
      return `<div class="pg tallypg"><span class="runhead">${c.when} · ${esc(c.sub)}</span><h4>${esc(tl.title)}</h4><ol class="ledger${tl.nos.length < 8 ? " few" : ""}">${tl.nos.map(([who, why], k) => `<li><span>${String(k + 1).padStart(2, "0")}</span><b>${esc(who)}</b><i>${esc(why)}</i></li>`).join("")}</ol><div class="ledger-q"><span>${String(tl.nos.length + 1).padStart(2, "0")}</span><p>${esc(tl.q)}</p></div>${voiceEl(c.voice)}${num}</div>`;
    }
    case "streak": {
      const sk = c.streak;
      return `<div class="pg streakpg"><span class="runhead">${c.when} · ${esc(c.sub)}</span><h4>${esc(sk.title)}</h4>${streakSVG(sk)}<p class="sk-key"><span><i class="k-on"></i>Went</span><span><i class="k-miss"></i>Meant to, did not</span><span><i class="k-rest"></i>Rest day</span><span><i class="k-last"></i>Day 365</span></p><p class="sk-note">${esc(sk.note)}</p>${num}</div>`;
    }
    case "timeline": {
      const tm = BOOK.timeline;
      return `<div class="pg timepg"><span class="runhead">The whole story</span><h4>${esc(tm.title)}</h4><ol class="tline">${tm.items.map(([y, e, n]) => `<li><b>${esc(y)}</b><span>${esc(e)}</span><i>${esc(n)}</i></li>`).join("")}</ol>${num}</div>`;
    }
    case "tree": {
      const tr = BOOK.tree, st = tr.style === "team" ? "team" : (f.treeStyle === "fan" ? "fan" : "branches");
      const svg = st === "team" ? teamSVG(tr.team) : st === "fan" ? fanSVG(tr.root) : branchesSVG(tr.root);
      return `<div class="pg treepg tree-${st}"><span class="runhead">${esc(tr.sub)}</span><h4>${esc(tr.title)}</h4><div class="treebox">${svg}</div>${num}</div>`;
    }
    case "blank":
      return `<div class="pg"></div>`;
    case "back":
      return backCover();
  }
  return "";
}

// Comic layout: the person's choice, or the one that suits the story.
const comicLayoutOf = c => (state.f.comicLayout && state.f.comicLayout !== "auto") ? state.f.comicLayout : (c.comic.layout || "grid");

// A moment with no photo, drawn from the person's words.
function sketchEl(c, spot){
  return `<figure class="sketch${spot ? " spot" : ""}">${pictureOf(c.scene.art)}${spot ? "" : `<figcaption>“${esc(c.scene.said)}”<small>— ${esc(c.scene.by)}</small></figcaption>`}</figure>`;
}

// A page element at a given size, carrying the book's design tokens.
function pageEl(i, w, h){
  const el = document.createElement("div");
  el.className = "bpage book";
  el.dataset.mood = state.f.mood;
  const p = state.plan[i], tone = p.tone || (p.ci != null ? CHAPTERS[p.ci].tone : null);
  if (tone) el.dataset.tone = tone;
  el.style.setProperty("--pw", w + "px");
  el.style.setProperty("--ph", h + "px");
  el.innerHTML = renderPage(i);
  return el;
}

// Largest page of the book's shape that fits a box.
function fitPage(boxW, boxH){
  const r = FORMATS[state.f.format].ratio;
  let w = boxW, h = w / r;
  if (h > boxH){ h = boxH; w = h * r; }
  return [Math.floor(w), Math.floor(h)];
}

function miniCover(el, size){
  const r = FORMATS[state.f.format].ratio;
  const w = r >= 1 ? size * 1.25 : size, h = w / r;
  el.style.width = w + "px"; el.style.height = h + "px";
  el.innerHTML = "";
  const page = pageEl(0, w, h);
  el.appendChild(page);
}



/* ---------------------------------------------------------------------
   5. INTERACTION: anything on a page that opens, turns or reveals
   --------------------------------------------------------------------- */
// Turn a wheel; tap a blueprint callout.
document.addEventListener("click", e => {
  const tw = e.target.closest(".wturn");
  if (tw){
    const w = tw.closest(".wheel"), n = +w.dataset.n, k = (+w.dataset.k + 1) % n, turns = (+w.dataset.t || 0) + 1;
    w.dataset.k = k; w.dataset.t = turns;
    w.querySelector(".disc").style.transform = `rotate(${turns * 360 / n}deg)`;
    w.querySelectorAll(".ws").forEach((x, i) => x.classList.toggle("on", i === k));
    return;
  }
  const bn = e.target.closest(".bpn, .mpin");
  if (bn){
    const b = bn.closest(".callouts");
    b.querySelectorAll(".bpn, .mpin").forEach(x => x.classList.toggle("on", x === bn));
    bn.classList.add("seen");
    b.querySelectorAll(".bpc").forEach(x => x.classList.toggle("on", x.dataset.k === bn.dataset.k));
  }
});

// Pull keepsakes out of a pocket (and push them back).
document.addEventListener("click", e => {
  const pk = e.target.closest(".pk-pull");
  if (pk){ const p = pk.closest(".pocket"); p.classList.toggle("out"); pk.textContent = p.classList.contains("out") ? "Back" : "Pull"; }
});

// Unfold a fold-out: the panorama opens out across the screen.
document.addEventListener("click", e => {
  const fo = e.target.closest(".fold");
  if (fo){
    let ov = _q("#unfold");
    if (!ov){
      ov = document.createElement("div"); ov.id = "unfold"; ov.className = "unfold"; ov.setAttribute("role", "dialog");
      ov.innerHTML = '<div class="uf-paper"><div class="uf-img"></div><p class="uf-cap"></p></div><button type="button" class="uf-close">Fold it back ✕</button>';
      document.body.appendChild(ov);
      ov.addEventListener("click", ev => { if (ev.target === ov || ev.target.closest(".uf-close")) ov.classList.remove("on"); });
    }
    ov.querySelector(".uf-img").innerHTML = pictureOf(fo.dataset.fold);
    ov.querySelector(".uf-cap").textContent = fo.dataset.cap;
    requestAnimationFrame(() => ov.classList.add("on"));
  }
});

// Lift a flap / fold it back (and every flap inside it).
document.addEventListener("click", e => {
  const lid = e.target.closest(".lid");
  if (lid){ lid.parentElement.classList.add("open"); lid.setAttribute("aria-expanded", "true"); return; }
  const fc = e.target.closest(".fclose");
  if (fc){
    const fl = fc.closest(".flap");
    [fl, ...fl.querySelectorAll(".flap.open")].forEach(x => { x.classList.remove("open"); x.querySelector(":scope > .lid").setAttribute("aria-expanded", "false"); });
  }
});



/* ---------------------------------------------------------------------
   6. VOICE PLAYBACK
   Any element with data-v="<voice id>" plays that recording from
   app/audio/<id>.m4a. If the file can't play, the browser's speech voice
   reads the words instead, so there is always something to hear.
   --------------------------------------------------------------------- */
let speakingId = null;
const audio = new Audio();
audio.preload = "auto";

function play(id){
  const v = VOICES[id]; if (!v) return;
  stopVoice();
  if (v.film){ openFilm(id); return; }
  playSound(id);
}
function playSound(id){
  const v = VOICES[id];
  speakingId = id;
  if (_q("#playing")){
    _q("#plLabel").textContent = `${v.label} · ${v.who}`;
    _q("#plText").textContent = `“${v.text}”`;
    _q("#playing").hidden = false;
  }
  _qq(`.strip button[data-v="${id}"]`).forEach(b => b.classList.add("playing"));
  audio.src = `${AUDIO_BASE}${id}.m4a`;
  audio.onended = () => { if (speakingId === id) stopVoice(); };
  audio.play().catch(() => speak(id));
}

/* A film inside a book. It opens over the page, plays at once with its own
   sound, and closes with the Close button, a click outside it, or Escape.
   If the file cannot play, the recording is heard instead. */
let filmBox = null, filmFrom = null;
function openFilm(id){
  const v = VOICES[id];
  if (!filmBox){
    filmBox = document.createElement("div");
    filmBox.className = "filmbox"; filmBox.hidden = true;
    filmBox.setAttribute("role", "dialog"); filmBox.setAttribute("aria-modal", "true");
    filmBox.innerHTML = `<div class="film-card"><button type="button" class="film-x">Close</button><video playsinline controls loop preload="metadata"></video><p class="film-cap"><b></b><span></span></p></div>`;
    document.body.appendChild(filmBox);
    filmBox.addEventListener("click", e => { if (e.target === filmBox || e.target.closest(".film-x")) closeFilm(); });
    // While a film is open the keys belong to it, not to the book behind.
    window.addEventListener("keydown", e => {
      if (filmBox.hidden) return;
      if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); closeFilm(); }
      else if (e.key.startsWith("Arrow")) e.stopPropagation();
    }, true);
  }
  const vid = filmBox.querySelector("video");
  filmFrom = document.activeElement;
  filmBox.setAttribute("aria-label", `${v.label}, ${v.who}`);
  filmBox.querySelector(".film-cap b").textContent = `${v.label} · ${v.who}`;
  filmBox.querySelector(".film-cap span").textContent = v.note || `“${v.text}”`;
  vid.poster = `${FILM_BASE}${v.film}.jpg`;
  vid.src = `${FILM_BASE}${v.film}.mp4`;
  vid.onerror = () => { closeFilm(); playSound(id); };
  filmBox.hidden = false;
  filmBox.querySelector(".film-x").focus();
  vid.play().catch(() => {});
}
function closeFilm(){
  if (!filmBox || filmBox.hidden) return;
  const vid = filmBox.querySelector("video");
  vid.onerror = null; vid.pause(); vid.removeAttribute("src"); vid.load();
  filmBox.hidden = true;
  if (filmFrom && filmFrom.focus) filmFrom.focus();
  filmFrom = null;
}

// Fallback: the browser reads the words aloud.
function speak(id){
  const v = VOICES[id];
  if (!("speechSynthesis" in window) || speakingId !== id){ setTimeout(() => { if (speakingId === id) stopVoice(); }, 3500); return; }
  const u = new SpeechSynthesisUtterance(v.text);
  const voices = speechSynthesis.getVoices();
  u.voice = voices.find(x => x.lang === "en-IN") || voices.find(x => x.lang.startsWith("en")) || null;
  u.pitch = v.pitch; u.rate = .95;
  u.onend = () => { if (speakingId === id) stopVoice(); };
  speechSynthesis.speak(u);
}
function stopVoice(){
  audio.pause();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  speakingId = null;
  if (_q("#playing")) _q("#playing").hidden = true;
  _qq(".strip button.playing").forEach(b => b.classList.remove("playing"));
}
_q("#plStop")?.addEventListener("click", stopVoice);
document.addEventListener("click", e => {
  const v = e.target.closest("[data-v]");
  if (v){ e.preventDefault(); play(v.dataset.v); }
});
document.addEventListener("keydown", e => {
  const v = e.target.closest?.("[data-v]");
  if (v && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); play(v.dataset.v); }
});


