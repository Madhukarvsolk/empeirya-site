# Empeirya website

**Know thyself.**
*Who are you, if you cannot remember what made you!*

This repository is the published copy of the Empeirya website:
https://madhukarvsolk.github.io/empeirya-site/

This file is the guide to it. If you are joining the team (design, front end, or the backend that will stand behind it), everything you need to know about the website is here.

---

## 1. Read this first

- **Do not commit to this repository.** It is written by a publish step, which replaces the whole repository with one fresh commit every time the website changes. Anything committed here directly is lost at the next publish. Changes are made in the source, which is kept separately, and published from there. Send your change to the founder, or make it in the source if you have it.
- **It is one static page.** No build step, no framework, no server code, no database. HTML, CSS and plain JavaScript.
- **It sends nothing anywhere.** No forms, no API calls, no cookies, no analytics. The only outside request is for web fonts.
- **Everyone in the pictures and books is invented.** Names, faces and stories are samples.

---

## 2. What Empeirya is

In a busy life you forget what you faced and what you achieved. Empeirya keeps it, year after year, so you can see the person it built.

It is an AI companion that keeps a record of what a person lived, achieved and learned, as it happens:

1. **You capture.** Speak, film, add photos, type, or photograph a handwritten page.
2. **It asks.** Like a good biographer, it asks the follow-up questions: who that was, what happened next, what it taught you.
3. **It writes and designs.** Your words come back as finished pages. Where no photograph of a moment exists, the picture is recreated from your own words. The book and its cover are designed from your own material.
4. **You change anything by saying it.**
5. **You keep it.** The book lives in the app as a digital book, with voices and videos playing inside it. A printed hardcover is a choice, not the finish line.

Over a year, the experiences add up to qualities: patience, responsibility, tenderness. Showing a person those qualities is the "know thyself" in the headline.

**How to speak about it**

- Lead with knowing yourself. Empeirya is **not** described as a memoir maker, a biography service or a photo-book printer.
- Short, plain sentences. No dramatic statements, no sales language.
- **No prices on the website.**
- The first people it is for: married couples, and expecting or new parents.
- English only, for now.
- The name is from the Greek *empeiria*: experience, knowledge gained by living and doing.

---

## 3. Run it

```bash
python3 -m http.server 8010
```

Then open http://localhost:8010. Any static file server works. Opening `index.html` by double-click also works in most browsers.

---

## 4. The page, top to bottom

| # | Section | What it is for | Content lives in |
|---|---|---|---|
| 1 | **Top bar** | The logo and the name, nothing else beside them. Links: Sample books, How it works, Sign in, Create account | `index.html` (`<nav>`) |
| 2 | **First screen** (`#top`) | "Know thyself." and its line stay. Under them five short stories take turns: a film of someone telling a memory, the words being recorded, and the same memory a minute later as a page of a book | `STORIES` in `js/main.js` (section 2) |
| 3 | **What made you** (`#know`) | One invented life as a line of years. A success lifts the line, a failure dips it. Each milestone adds a strand for the quality it built, and the strands run into the root of the logo's tree, which grows one part per milestone | `MILESTONES` in `js/lifeprint.js` |
| 4 | **Sample books** (`#inside`) | Seven books to open and page through, with voices, short videos and things that open | `BOOKS` in `js/book-engine.js`; the stage is `js/main.js` section 3 |
| 5 | **How it works** (`#how`) | One book followed from start to finish in seven steps, with a film, a laptop screen and a phone screen for each | `TOUR` in `js/main.js` (section 4) and the step list in `index.html` |
| 6 | **Handwriting** (`#handwritten`) | Pages kept in the person's own hand (English, Hindi, Kannada, Sanskrit, a child's hand), each flipping to its typed version. The sample pages are set in handwriting fonts; real scans can replace them | `index.html` and `js/main.js` (section 5) |
| 7 | **Join** (`#join`) | "Be one of the first 333." Create account, Sign in | `index.html` |
| 8 | **Footer** | Name, domain, "Your experiences belong to you." | `index.html` |

**The seven sample books**

| Kind | Title |
|---|---|
| Wedding memory book | *Seven Steps and One Missing Shoe* |
| Baby's first year book | *The Year You Taught Us* |
| School and college life book | *What Engineering Taught Me* |
| Business story book | *The Company We Built* |
| Travel trips book | *Ten Thousand Miles From Home* |
| Love story book | *The Beginning of Us* |
| Sports and fitness book | *Show Up Anyway* |

---

## 5. The look

**Colours** (CSS variables at the top of `css/styles.css`)

| Variable | Value | Use |
|---|---|---|
| `--bg` | `#E8DCC0` | The page's paper |
| `--surface` | `#F3EAD3` | Lighter paper, for alternate sections |
| `--ink` | `#0E2B2D` | Text |
| `--olive` | `#00565B` | The logo's teal; accents |
| `--band` | `#062B2E` | Dark sections |
| `--foil` | `#D9B56A` | Gold |
| `--win` / `--loss` | `#E3BD6C` / `#9ADCD3` | A success / a failure in the line of years |

Deep teal on cream paper, with gold. **No brown.** Two sections in a row should differ in colour. The wall behind the sample books is the page's own paper.

**Type** (Google Fonts)

| Variable | Face | Use |
|---|---|---|
| `--display` | GFS Didot | Headlines |
| `--body` | Commissioner | Running text, buttons |
| `--book` | EB Garamond | Text on book pages; the line under "Know thyself." |
| `--hand` | Caveat | Spoken lines and handwritten notes |

**Space.** Keep it tight. No tall empty bands and no large gaps between a heading and its content. Section padding is `clamp(44px, 5.4vw, 72px)`.

**The first screen** must fit one screen, on a phone (375 × 812) and on a laptop (1280 × 720), without scrolling. Lettering there is plain type only. Nothing is ever laid over a person's face: in each film the people are on the right, and the words sit on the dark left side.

**Motion.** A few deliberate movements: the first screen's stories changing, the line of years growing once when it comes into view, pages turning. Nothing replays on a button. Visitors who ask their device for less motion get the finished state with no automatic animation.

**The logo.** A thumbprint pressed on a stem, which reads as a banyan tree. Teal with the stem and its curl in gold on paper; gold on dark.

- It is drawn from numbers in `js/mark.js`. `img/logo.svg` and `img/logo-full.svg` are written from that drawing by a script kept with the source. Do not edit the SVG files by hand, and do not redraw the logo.
- On a book it appears alone. The word "Empeirya" is never written on a book.
- A cover carries the book's title only.

---

## 6. Files

```
index.html              The page
css/
  styles.css            Look of the website, section by section
  book-engine.css       The sample books' stage and controls
  book-pages.css        The pages inside the books
js/
  main.js               First screen stories, sample-book stage, How it works, handwriting
  book-engine.js        The seven sample books: pages, voices, videos, things that open
  lifeprint.js          The line of years that grows into the tree
  mark.js               The logo's one drawing
  qr.js                 Draws the small codes on book pages
img/
  film/                 Short films (mp4) for the first screen, How it works and inside books
  photos/               Photographs for the books and the film stills
  handwriting/          Where real handwriting scans go (see its README.txt). Today the sample pages are set in handwriting fonts
  logo.svg, logo-full.svg
app/
  audio/                The voice recordings the sample books play
  index.html, app.js    An older phone prototype. Not linked from the page; do not build on it
pdf/                    Two older sample books as PDFs. Not linked from the page
```

Every code file starts with a comment saying what it does, and each section inside is commented. Scripts load in this order: `qr.js`, `book-engine.js`, `mark.js`, `lifeprint.js`, `main.js`. `lifeprint.js` needs `mark.js` before it.

---

## 7. Changing things

| To change | Edit |
|---|---|
| "Know thyself." and its line | `index.html`, the `.know` block in the first screen |
| A story on the first screen | One entry of `STORIES` in `js/main.js`: its film (`shots`), its sentence (`head`), the spoken lines (`heard`) and the two book pages (`spreads`) |
| The life shown in the line of years | `MILESTONES` in `js/lifeprint.js`. Seven of them: year, success or failure, the quality it built, one sentence. The sentence must make the reader feel why that moment built that quality |
| A sample book | Its entry in `BOOKS` in `js/book-engine.js`; its chip in the `#inside` section of `index.html` |
| A step of How it works | `TOUR` in `js/main.js` and the matching `<li>` in `index.html` |
| A colour or a font | The variables at the top of `css/styles.css` |
| The logo | Not here. It is one drawing, with generated copies |

**Pictures and films**

- They must look like real photographs and real footage, not flat illustrations and not obviously machine-made.
- A picture must match the sentence beside it and be physically possible. Check hands, faces, objects and any lettering before using one. One mistake is enough to reject it.
- No real person, no real brand, nothing copied from a published book or artist.
- Films are 16:9 mp4, a few seconds long, kept as small as they can be. The folder is already about 105 MB.

---

## 8. What the website needs from a backend

The page works today with no backend at all. These are the places where one connects.

| Place on the page | Today | What the backend provides |
|---|---|---|
| **Create account** (top bar, "Start your book" on the first screen, the Join section) | Links to `https://empeirya.com/sign-up` | The sign-up page at that address |
| **Sign in** (top bar, Join section) | Links to `https://empeirya.com/sign-in` | The sign-in page at that address |
| **"Be one of the first 333"** | A heading only. Nothing is counted | If the first 333 places are to be real, the count and the cut-off happen at sign-up. The page can show a live number later; it does not today |
| **Sample books** | Data inside `js/book-engine.js`; voices in `app/audio/`; videos in `img/film/` | Nothing. They are samples and stay static |
| **Hosting** | GitHub Pages | Any static host. It must serve mp4 with byte-range requests, or the films will not play on phones |
| **Domain** | The GitHub Pages address | `empeirya.com`: a `CNAME` file at the root, and DNS records at the registrar |

If the sign-up and sign-in addresses change, change the five links in `index.html` (search for `empeirya.com/sign`).

**What the page promises, which the product must then do**

The "How it works" section tells a visitor these seven things. The product behind the sign-up has to keep them:

1. Capture by voice, video, photos, typing, or a photograph of a handwritten page, at any time.
2. A biographer that looks at what was added and asks follow-up questions.
3. Finished pages written from the person's own words, and pictures recreated where no photograph exists.
4. A Book board that shows the whole book at once, where anything can be changed.
5. A cover designed from the person's own story and pictures, changeable until they like it.
6. A digital book to read in the app and share with the people in it, with every book kept in one library.
7. A printed hardcover that can be ordered when they want it. Printing is a choice.

The handwriting section adds an eighth: a handwritten page is kept as it is, in the person's own hand, with a typed version beside it.

---

## 9. Before a change goes live

- Look at it on a phone width (375 × 812) and on a laptop (1280 × 720 and larger).
- The first screen still fits one screen on both.
- No sideways scrolling anywhere.
- The line of years plays once and ends with the whole tree.
- Every sample book opens, turns its pages, and plays its voices and videos.
- The browser's console shows no errors.
- With "reduce motion" switched on, the page shows its finished state and nothing moves by itself.

Published pages get a version number on their CSS and JavaScript links (`?v=…`), so browsers pick up new files without a hard refresh.

---

## 10. What is not in this repository

The engine that makes books, its design rules, the backend hand-over notes and the business documents are kept with the private source, not here. Ask the founder for access to what you need.
