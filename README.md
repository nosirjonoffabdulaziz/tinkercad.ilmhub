# IlmHub Circuits

**IlmHub — ilmlilar yetishib chiqadigan maskan!**

IlmHub Circuits is an educational, browser-based electronic circuit **drawing and wiring** studio
(a Tinkercad-Circuits-style workspace with original code, original artwork and IlmHub branding).
Students place realistic top-view components from the IlmHub Arduino kit, connect exact pins with
wires, plug parts into an 830-hole breadboard and check their wiring with basic design checks.

> It is **not** an electrical simulator. The app never claims that a circuit was simulated or is
> guaranteed to work physically.

![Editor](docs/screenshots/editor-light.png)

## Features

- **Circuit editor** — infinite canvas, dot grid, zoom (wheel, pinch) and pan (drag the empty canvas,
  Space+drag), Shift+drag box selection, multi-selection, group move, 90° rotation, duplicate, delete, notes, undo/redo (full state incl. wires).
- **35 kit entries** (44 selectable items incl. variants: LEDs in four colours, long/short breadboard, SMD/DIP UNO, DHT11/DHT22, 1- and 4-channel relays). Part pictures come from the IlmHub 27-part photo pack (`assets/components-27`, converted by `scripts/build-parts.py` into `public/parts/*.webp` + pin maps); the newer modules (PIR, MQ-2, soil sensor, HC-05, DS1302, DHT11/22, MAX7219, 4-relay, 28BYJ-48 + ULN2003, TT motor, USB cable, classic UNO) are original vector drawings in `src/library/parts/modules.ts`, and
  structured definitions: id, name, category, artwork, size, pin list (local coordinates, electrical role,
  label, mating type), configurable properties and explicitly identified hardware variant + pinout source.
- **Pin system** — every real pin is interactive: hover (desktop) or tap (touch) shows a small label with
  the pin name; all pins in the same electrical net are highlighted. Full pin details (role, voltage, tags)
  are in the component library and the properties panel.
- **MB102 breadboard engine** — 630 terminal holes (63 × A–J) + 200 rail holes; A–E / F–J strips;
  rails split (25 + 25, as on many MB-102 boards) or continuous. Leads and male headers snap into holes and
  are connected through the hole strips automatically (connectivity is recomputed from geometry, never stale).
- **Wiring engine** — pin → (bend points) → pin, straight or orthogonal routing, editable bend points
  (drag; double-click a wire to add, double-click a point to remove), recolouring from a Tinkercad-style colour menu (12 named colours + Auto: red for supply,
  black for ground; picking a colour recolours the selected wires), jumper types M–M / M–F / F–F, junction dots vs. plain crossings, Escape cancels.
  Wires reference stable component/pin ids, so they stay attached when parts move or rotate.
- **Basic design checks** — unconnected required pins, missing supply/ground, power-to-ground short,
  different supply voltages joined, over-voltage (e.g. 5 V on RC522 3.3 V), 3.3 V logic on 5 V I/O,
  LED without series resistor, two leads in the same breadboard strip, partial breadboard insertion,
  Arduino without power source, parts wired to a breadboard row/rail that leads nowhere (e.g. the
  unpowered half of a split rail). Clearly labelled as basic checks, not simulation or certification.
- **Projects** — dashboard with search, sort, rename, duplicate, delete (with confirmation), live
  thumbnails; autosave to IndexedDB with a versioned JSON schema (`schema: "ilmhub-circuits", version: 1`).
- **Import / export** — PNG, SVG (whole circuit, not only the viewport), project JSON, JSON import with
  validation (malformed/unsupported files rejected; nothing executed), printable component list,
  printable pin-to-pin connection table and CSV.
- **30 ready-made projects** in three levels (easy / medium / hard) on a long (830) or short (400) breadboard.
  The Arduino sits under the board with its header facing it; signal wires run through lanes chosen for the
  fewest crossings, analog pins come round the right side of the Arduino. On the long board 5 V / GND enter the
  left end of the bottom rails (right side stays free for modules); on the short board they enter the right end.
  Top rails, when needed, are bridged through rail gaps. Every project passes the design checks (unit-tested).
- **Tinkercad-like editing** — one clean toolbar row (rarely used tools in a "⋯" menu), plain canvas, a
  small floating inspector (name + settings) for the selected part or wire, wires drawn live in their
  colour with rounded bends and blue alignment guides, parts dragged from the panel follow the cursor as
  themselves, legs snap into breadboard holes with the receiving 5-hole strips highlighted green, and
  parts plugged into a breadboard travel with it. Tooltips are rendered in a portal, so toolbars never jump.
- **Smooth input** — pointer moves are handled once per animation frame (high-rate gaming mice do not
  flood the app), net highlighting is computed off the drag path, library thumbnails are cached images,
  and toolbars do not re-render while panning. One plain arrow cursor everywhere.
- **Placement** — a part added from the library lands in a free spot (boards and modules never on top of
  the breadboard) and the view zooms out only if needed so the whole part is visible. The properties
  panel opens only on double-click or the toolbar's properties button.
- **Day / night mode** — animated switch, smooth colour transition, both themes tuned for every page.
- **Languages** — exactly four: Özbekça (Latin), Ўзбекча (Cyrillic), English, Русский. Uzbek Latin is
  always shown in the new alphabet (Ö Ğ Ş Ç); there is no separate alphabet picker.
  Pin labels (GND, VCC, SDA…) are never translated.
- **Light / dark theme**, responsive layouts for desktop, tablet (overlay panel) and phones
  (full-screen canvas, bottom toolbar, parts drawer, bottom sheets), touch pinch-zoom and tap-to-connect.

## Quick start

Requirements: **Node.js 20.19+ (LTS)**.

| Windows | Any OS |
| --- | --- |
| `install.bat` | `npm install` (first time; creates `package-lock.json`) |
| `start.bat` | `npm run dev` → http://localhost:5173 |
| `build.bat` | `npm run build && npm run preview` → http://localhost:4173 |

After the first `npm install`, commit the generated `package-lock.json`; from then on `npm ci` works
(the lockfile could not be generated in the offline environment where this project was written —
see [TESTING.md](TESTING.md)).

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | production build to `dist/` |
| `npm run preview` | serve `dist/` |
| `npm run typecheck` | `tsc --noEmit` (strict mode) |
| `npm test` | unit tests (Vitest) |
| `npm run test:e2e` | end-to-end tests (Playwright; builds and serves automatically). First run: `npx playwright install chromium` |
| `npm run check` | typecheck + unit tests + build |
| `npm run assets` | regenerate `public/components/*.svg` from the component definitions |
| `npm run i18n:cyrl` | regenerate the Uzbek Cyrillic dictionary from the Latin one (Node 22.6+) |

## Architecture

```
src/
  canvas/       Canvas (pointer/touch interaction), layers, pin tooltip, viewport maths
  editor/       top bar, toolbar, properties panel, status bar, mobile bar, reports, actions
  library/      component registry, breadboard engine, parts/*.ts (definitions + SVG art), component panel
  library/art/  SVG drawing helpers and shared gradients
  wiring/       netlist (union-find), plug/socket mating, pin spatial index, wire colours
  validation/   basic design checks
  stores/       Zustand editor store (undo/redo, transactions), settings, IndexedDB repository
  i18n/         dictionaries (en, ru, uz, uz-cyrl), orthography (new alphabet, Cyrillic transliteration)
  templates/    30 projects + kit.ts (board/Arduino layout, lane router, header placement)
  pages/        Dashboard, Templates, Library, Editor
  utils/        geometry, exporters (SVG/PNG/JSON), importer/validator, formatting, ids
  hooks/        routing, keyboard shortcuts, autosave
public/         logo.svg, favicon.svg (yellow diamond only), components/*.svg + index.json
tests/unit      Vitest tests  ·  tests/e2e  Playwright tests
```

Coordinates use **1 unit = 0.254 mm (0.01")**; every 0.1" pin pitch is 10 units, rotation pivots are on
the 0.1" grid, so pins land exactly on breadboard holes after any rotation.

## Pin maps — sources and honesty notes

Each definition carries its source (shown in the app under *Pinout source*). Highlights:

- Arduino UNO R3: header coordinates from the UNO reference layout (D7→D8 gap 0.160"), SDA/SCL = A4/A5.
- 5641AS/5461AS: 1 E, 2 D, 3 DP, 4 C, 5 G, 6 D4, 7 B, 8 D3, 9 D2, 10 F, 11 A, 12 D1 (common cathode).
- 5161AS: a=7 b=6 c=4 d=2 e=1 f=9 g=10 DP=5, COM 3 & 8. 1088AS: Arduino Row-Column-Scanning table.
- VS1838B: OUT · GND · VCC facing the dome. KY-022: S · + · −. KY-019 relay: S · + · −.
- **Not fully verified:** the physical header *order* of the 1-digit 74HC595 module (signal names SDI / SCK /
  LATCH / SDO are from the OSL10564-74HC595 datasheet) — the app shows a warning for this part.
  The 1088AS pin-row spacing is drawn approximately. Relay screw-terminal order differs between boards.

## Data & privacy

Projects are stored only in the current browser (IndexedDB). Clearing site data deletes them — export
JSON for backups. No accounts, no backend, no external APIs, no tracking.

## Component artwork

Part pictures and pin positions come from `assets/components-27/*.png` + `*.json`. After changing that pack run
`python3 scripts/build-parts.py` — it regenerates `public/parts/*.webp` and `src/library/photoSpecs.ts`.
The breadboard is labelled as on the picture: rows **j…f** on the top half, **e…a** on the bottom half; the
power rails run along the whole board.

## Testing

See **[TESTING.md](TESTING.md)** for exactly what was executed and what still has to be run on a
machine with internet access.

---

# Oʻzbekcha qoʻllanma: GitHub va Vercelga joylash

Quyidagi qadamlar Windows uchun yozilgan (macOS/Linuxda ham xuddi shunday, faqat `.bat` oʻrniga
`npm` buyruqlari ishlatiladi).

## 1. Kompyuterda ishga tushirish

1. **Node.js** oʻrnating: https://nodejs.org → *LTS* versiya (20.19 yoki undan yangi).
2. `ILMHUB-CIRCUITS-FINAL.zip` arxivini oching, masalan `C:\Projects\ilmhub-circuits` papkasiga.
3. Papkadagi **`install.bat`** faylini ikki marta bosing. Paketlar oʻrnatiladi va
   `package-lock.json` fayli yaratiladi (bu fayl muhim — uni ham GitHubga yuklang).
4. **`start.bat`** ni bosing — brauzerda http://localhost:5173 ochiladi.
5. Tekshirish uchun: terminalda `npm run check` (TypeScript + testlar + build).
   E2E testlar uchun bir marta `npx playwright install chromium`, keyin `npm run test:e2e`.

## 2. GitHubga yuklash

### A variant — GitHub Desktop (eng oson)
1. https://desktop.github.com dan **GitHub Desktop** ni oʻrnating va GitHub akkauntingiz bilan kiring.
2. *File → Add local repository…* → loyiha papkasini tanlang → *create a repository* havolasini bosing.
3. *Name*: `ilmhub-tinkercad` (yoki istalgan nom), *Git ignore*: None (bizda `.gitignore` bor) → *Create repository*.
4. Chap pastda *Summary* ga `Birinchi versiya` deb yozing → **Commit to main**.
5. Yuqoridagi **Publish repository** tugmasini bosing (*Keep this code private* — xohishingizga qarab).

### B variant — buyruq qatori (git)
```bash
cd C:\Projects\ilmhub-circuits
git init
git add .
git commit -m "IlmHub Circuits v1.0"
git branch -M main
git remote add origin https://github.com/<akkauntingiz>/ilmhub-tinkercad.git
git push -u origin main
```
(`<akkauntingiz>` oʻrniga GitHub foydalanuvchi nomingizni yozing; avval GitHub saytida *New repository*
orqali boʻsh `ilmhub-tinkercad` repozitoriysini yarating, README qoʻshmang.)

> `node_modules` va `dist` papkalari `.gitignore` sababli yuklanmaydi — bu toʻgʻri.

## 3. Vercelga joylash

1. https://vercel.com ga kiring → **Continue with GitHub**.
2. **Add New… → Project** → roʻyxatdan `ilmhub-tinkercad` repozitoriysini tanlang → **Import**.
3. Sozlamalar (odatda avtomatik aniqlanadi, `vercel.json` ham bor):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install` (lockfile yuklangan boʻlsa `npm ci` ham ishlaydi)
   - **Environment Variables:** kerak emas.
4. **Project Name** maydoniga `ilmhub-tinkercad` deb yozing → **Deploy**.
5. 1–2 daqiqadan soʻng sayt manzili: **https://ilmhub-tinkercad.vercel.app** (agar bu nom band boʻlmasa).

### Manzil haqida muhim eslatma
- `ilmhub.tinkercad.vercel.app` koʻrinishidagi manzil **olib boʻlmaydi**: `*.vercel.app` da faqat bitta
  darajali nom beriladi (nuqtasiz), shuning uchun `ilmhub-tinkercad.vercel.app` ishlatiladi.
  Nom band boʻlsa, Vercel `ilmhub-tinkercad-xxxx.vercel.app` beradi — *Settings → Domains* boʻlimida
  boshqa boʻsh nom tanlash mumkin.
- Oʻz domeningiz boʻlsa (masalan `circuits.ilmhub.uz`): *Project → Settings → Domains → Add* →
  domenni yozing va Vercel koʻrsatgan **CNAME** (`cname.vercel-dns.com`) yozuvini domen
  provayderingiz DNS sozlamalariga qoʻshing.
- "Tinkercad" — Autodesk kompaniyasining savdo belgisi; rasmiy domen va brend uchun oʻz nomingizdan
  (masalan `ilmhub-circuits`) foydalanish tavsiya etiladi.

## 4. Yangilash
Kodni oʻzgartirgandan soʻng GitHub Desktop'da *Commit* → *Push origin* (yoki `git push`) qiling —
Vercel saytni avtomatik qayta yigʻadi.

## 5. Muhim
- Loyihalar faqat foydalanuvchi brauzerida saqlanadi. Boshqa kompyuterga koʻchirish uchun
  *Eksport → Loyiha fayli (JSON)* va keyin *Import* dan foydalaning.
- Ilova elektr simulyatsiyasi qilmaydi; tekshiruvlar faqat asosiy ulanish tekshiruvlaridir.
