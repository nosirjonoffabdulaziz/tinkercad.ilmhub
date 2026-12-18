# Test report — IlmHub Circuits 1.0.0

Date: 7 December 2026. This report lists only what was actually executed.

## Environment limitation (important)

The project was written in a sandbox **without access to the npm registry**. Therefore the exact
toolchain in `package.json` (Vite, Vitest, Zustand, lucide-react, @types/react, @tailwindcss/vite) could
**not** be installed there, and `package-lock.json` could not be generated. Verification used the
packages that were available offline:

| Purpose | Used for verification | Production (package.json) |
| --- | --- | --- |
| Bundling | esbuild 0.28 (same engine Vite uses) | Vite 6 |
| CSS | Tailwind CSS 4.3 compiler API | Tailwind 4 via @tailwindcss/vite |
| React | React / React DOM 19.2 | React 19 |
| State | 30-line Zustand-v5-compatible `create` stand-in | zustand 5 |
| Icons | stand-in icon components with the same names | lucide-react 0.460 |
| Types | TypeScript 6.0 strict, minimal React type stand-ins | TypeScript 5.7 + @types/react 19 |
| Unit tests | small Vitest-compatible runner (describe / it / expect) | Vitest 3 |
| E2E | Playwright 1.63 test runner + Google Chrome | @playwright/test |

None of the stand-ins are part of the delivered source code.

## Results

| Check | Result |
| --- | --- |
| Production bundle (esbuild + Tailwind) | ✅ built, 0 warnings (JS 517 kB minified, CSS 48 kB) |
| TypeScript `strict` (all of `src/` and `tests/unit/`) | ✅ 0 errors (with React type stand-ins — see below) |
| Unit tests (5 files) | ✅ **44 passed, 0 failed** |
| End-to-end tests in Chrome (desktop 1440×900 + mobile 390×844 touch) | ✅ **13 passed, 0 failed** |
| Page errors / console errors in screenshot runs | ✅ none |

### Unit tests cover
- all 33 kit numbers present; every definition renders, has unique, in-bounds, labelled pins and a source;
- verified pin orders (Arduino UNO R3 incl. 0.16" D7–D8 gap, HC-SR04, LCD I2C, TM1637, MAX7219, RC522,
  joystick, DS3231, both keypads, VS1838B, DHT11, SG90, LED, RGB LED, 5161AS, 5641AS, 1088AS);
- MB102: 830 unique holes, A–E / F–J strips, split and continuous rails;
- rotation/transform maths, grid alignment after rotation, resistor colour codes;
- netlist: breadboard insertion, internal nets (SDA = A4), re-evaluation after moving;
- design checks: short, voltage conflict, over-voltage, missing resistor, same-strip short, unconnected pins,
  part wired only to the unpowered half of a split rail;
- all 30 projects: valid pins, no error/warning findings, specific connections (LED, RFID SPI, LCD I2C, HC-05 divider);
- store: add, wire with bend point, auto colour, undo/redo, duplicate with wires, delete removes wires,
  drag transaction = one undo step;
- JSON import/export round-trip, malformed/unsupported files rejected, unknown parts skipped,
  props sanitised, text escaped in SVG export;
- all four dictionaries have identical keys; new-alphabet conversion and Cyrillic transliteration.

### End-to-end tests cover
1. all 44 library items (35 kit numbers) listed; every component can be added;
2. wire colour menu: 12 colours + Auto, recolours the selected wire;
2c. LED legs snap into breadboard holes while dragging; parts plugged into a breadboard move with it;
2a. a new part is fully visible; dragging the empty canvas pans; properties open only on double-click;
2b. pin-to-pin wire with a bend point; stays attached after drag and keyboard rotation; rendered wire end
   coincides with the rotated pin (< 1 px);
3. undo/redo restores wires and connections;
4. Escape cancels an unfinished wire; deleting a part deletes its wires;
5. breadboard strip connectivity (template), hover tooltip shows exact pin name + "Connected", checks OK;
6. design check reports LED without resistor;
7. autosave → reload keeps the project; JSON export → import keeps components and wires; PNG and SVG export;
8. malformed JSON import rejected with a message;
9. all four languages (no extra alphabet option in the menu), new Uzbek alphabet, theme toggle;
10. mobile: parts drawer, tap-to-add, tap a pin shows info, tap-to-connect.

## Still to run on a machine with internet access

```bash
npm install            # creates package-lock.json — commit it
npm run typecheck      # with the real @types/react
npm test               # with real Vitest
npx playwright install chromium
npm run test:e2e       # builds with Vite, serves on :4173, runs the same 13 tests
```

Not tested yet: Firefox and Safari engines, real iOS/Android devices (touch behaviour was tested with
Chrome's mobile emulation), very large circuits (> 200 parts).
