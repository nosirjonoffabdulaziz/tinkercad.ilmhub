import { expect, test, type Page } from '@playwright/test';

type Hooks = {
  state: () => {
    project: { components: { name: string; type: string; x: number; y: number; rot: number }[]; wires: unknown[]; name: string } | null;
    past: unknown[];
  };
  pinClient: (c: string, p: string) => { x: number; y: number } | null;
  connected: (a: string, ap: string, b: string, bp: string) => boolean;
};

const hooks = (page: Page) => page.evaluate(() => (window as unknown as { __ilmhub: Hooks }).__ilmhub.state().project);
const pin = async (page: Page, comp: string, p: string) => {
  const pt = await page.evaluate(([c, pp]) => (window as unknown as { __ilmhub: Hooks }).__ilmhub.pinClient(c, pp), [comp, p] as const);
  if (!pt) throw new Error(`pin ${comp}.${p} not found`);
  return pt;
};
const connected = (page: Page, a: string, ap: string, b: string, bp: string) =>
  page.evaluate(([x, xp, y, yp]) => (window as unknown as { __ilmhub: Hooks }).__ilmhub.connected(x, xp, y, yp), [a, ap, b, bp] as const);

async function freshEditor(page: Page) {
  await page.addInitScript(() => localStorage.setItem('ilmhub-circuits:settings', JSON.stringify({ theme: 'light', lang: 'en', orthography: 'classic' })));
  await page.goto('/#/');
  await page.getByTestId('new-circuit').click();
  await expect(page.getByTestId('canvas')).toBeVisible();
}

async function openTemplate(page: Page, id: string) {
  await page.addInitScript(() => localStorage.setItem('ilmhub-circuits:settings', JSON.stringify({ theme: 'light', lang: 'en', orthography: 'classic' })));
  await page.goto('/#/templates');
  await page.getByTestId(`open-tpl-${id}`).click();
  await expect(page.getByTestId('canvas')).toBeVisible();
  await page.waitForTimeout(400);
}

test.describe('desktop editor', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('all 35 kit entries are listed and every component can be added', async ({ page }) => {
    await freshEditor(page);
    const entries = page.locator('[data-testid^="lib-"]');
    await expect(entries).toHaveCount(44); // 35 kit numbers incl. variants / sub-components
    const kitNumbers = await entries.evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-kit')))].length);
    expect(kitNumbers).toBe(35);
    const ids = await entries.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid') as string));
    expect(ids.some((i) => i.startsWith('lib-jumper'))).toBe(false);
    for (const id of ids) await page.getByTestId(id).click();
    const p = await hooks(page);
    expect(p?.components.length).toBe(ids.length);
  });

  test('LED legs snap into breadboard holes while dragging; parts move with the breadboard', async ({ page }) => {
    await openTemplate(page, 'led');
    const zoom = await page.evaluate(() => (window as unknown as { __ilmhub: { state: () => { view: { zoom: number } } } }).__ilmhub.state().view.zoom);
    const led0 = (await hooks(page))!.components.find((c) => c.name === 'LED1')!;
    const a = await pin(page, 'LED1', 'anode');
    // grab the LED body (above its legs), drag by an amount that is not a multiple of the hole pitch
    await page.mouse.move(a.x + 5 * zoom, a.y - 26 * zoom);
    await page.mouse.down();
    await page.mouse.move(a.x + 5 * zoom + 40, a.y - 26 * zoom - 7, { steps: 8 });
    await page.mouse.move(a.x + 5 * zoom + 83, a.y - 26 * zoom - 3, { steps: 8 });
    await page.mouse.up();
    const p1 = (await hooks(page))!;
    const bb = p1.components.find((c) => c.name === 'BB1')!;
    const led = p1.components.find((c) => c.name === 'LED1')!;
    // anode (local 10, 50) must sit exactly on a hole: columns every 10 from x 40, rows j…f / e…a
    const ax = led.x + 10 - bb.x;
    const ay = led.y + 50 - bb.y;
    expect((ax - 40) % 10).toBe(0);
    expect([60, 70, 80, 90, 100, 130, 140, 150, 160, 170]).toContain(ay);
    expect(led.x).toBeGreaterThan(led0.x);

    // drag the breadboard by its top edge: the LED and resistor travel with it
    const r1 = p1.components.find((c) => c.name === 'R1')!;
    const tp = await pin(page, 'BB1', 'TP1');
    await page.mouse.move(tp.x - 10, tp.y - 9);
    await page.mouse.down();
    await page.mouse.move(tp.x + 20, tp.y + 10, { steps: 8 });
    await page.mouse.move(tp.x + 50, tp.y + 30, { steps: 8 });
    await page.mouse.up();
    const p2 = (await hooks(page))!;
    const bb2 = p2.components.find((c) => c.name === 'BB1')!;
    const dx = bb2.x - bb.x;
    const dy = bb2.y - bb.y;
    expect(dx !== 0 || dy !== 0).toBe(true);
    expect(p2.components.find((c) => c.name === 'LED1')!.x).toBe(led.x + dx);
    expect(p2.components.find((c) => c.name === 'LED1')!.y).toBe(led.y + dy);
    expect(p2.components.find((c) => c.name === 'R1')!.x).toBe(r1.x + dx);
  });

  test('a rotated resistor drops into holes and bends its leads into the power rail', async ({ page }) => {
    await openTemplate(page, 'led');
    const a1 = await pin(page, 'R1', '1');
    const a2 = await pin(page, 'R1', '2');
    // select the resistor by its body and turn it round (180°)
    await page.mouse.click((a1.x + a2.x) / 2, (a1.y + a2.y) / 2);
    await page.getByTestId('tool-rotr').click();
    await page.getByTestId('tool-rotr').click();
    // after rotating, both leads sit in holes again
    let p1 = await pin(page, 'R1', '1');
    let p2 = await pin(page, 'R1', '2');
    const bbPins = await page.evaluate(() => {
      const h = (window as unknown as { __ilmhub: Hooks }).__ilmhub;
      const out: { id: string; x: number; y: number }[] = [];
      for (const r of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'])
        for (let c = 1; c <= 63; c++) {
          const q = h.pinClient('BB1', `${r}${c}`);
          if (q) out.push({ id: `${r}${c}`, ...q });
        }
      for (const r of ['TN', 'TP', 'BN', 'BP'])
        for (let k = 1; k <= 60; k++) {
          const q = h.pinClient('BB1', `${r}${k}`);
          if (q) out.push({ id: `${r}${k}`, ...q });
        }
      return out;
    });
    const holeAt = (q: { x: number; y: number }) => bbPins.find((b) => Math.hypot(b.x - q.x, b.y - q.y) < 1.5);
    expect(holeAt(p1)).toBeTruthy();
    expect(holeAt(p2)).toBeTruthy();
    // drag it so the upper lead goes to row a and the lower lead hangs over the bottom rails
    const top = p1.y < p2.y ? p1 : p2;
    const target = bbPins.find((b) => b.id === 'A30')!;
    const grab = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    await page.mouse.move(grab.x, grab.y);
    await page.mouse.down();
    await page.mouse.move(grab.x + (target.x - top.x) / 2, grab.y + (target.y - top.y) / 2, { steps: 6 });
    await page.mouse.move(grab.x + target.x - top.x + 2, grab.y + target.y - top.y + 2, { steps: 6 });
    await page.mouse.up();
    p1 = await pin(page, 'R1', '1');
    p2 = await pin(page, 'R1', '2');
    const h1 = holeAt(p1);
    const h2 = holeAt(p2);
    expect(h1).toBeTruthy();
    expect(h2).toBeTruthy();
    const ids = [h1!.id, h2!.id].sort();
    expect(ids.some((i) => i === 'A30')).toBe(true);
    expect(ids.some((i) => i.startsWith('BN') || i.startsWith('BP'))).toBe(true);
    expect(await connected(page, 'R1', h1!.id === 'A30' ? '1' : '2', 'BB1', 'A30')).toBe(true);
  });

  test('wire connects exact pins and stays attached after move and rotate', async ({ page }) => {
    await freshEditor(page);
    await page.getByTestId('lib-led-red').click();
    await page.getByTestId('lib-resistor').click();
    await page.getByTestId('zoom-fit').click();
    // start a wire on the LED anode, add a bend point, finish on resistor pin 2
    const a = await pin(page, 'LED1', 'anode');
    await page.mouse.click(a.x, a.y);
    await expect(page.getByTestId('wire-banner')).toBeVisible();
    await page.mouse.click(a.x + 40, a.y + 60);
    const b = await pin(page, 'R1', '2');
    await page.mouse.click(b.x, b.y);
    await expect(page.getByTestId('status-wires')).toContainText('1');
    expect(await connected(page, 'LED1', 'anode', 'R1', '2')).toBe(true);
    expect(await connected(page, 'LED1', 'cathode', 'R1', '2')).toBe(false);

    // drag the resistor body
    const before = (await hooks(page))!.components.find((c) => c.name === 'R1')!;
    const body = await pin(page, 'R1', '1');
    await page.mouse.move(body.x + 30, body.y);
    await page.mouse.down();
    await page.mouse.move(body.x + 120, body.y + 90, { steps: 8 });
    await page.mouse.up();
    const after = (await hooks(page))!.components.find((c) => c.name === 'R1')!;
    expect(after.x !== before.x || after.y !== before.y).toBe(true);
    expect(await connected(page, 'LED1', 'anode', 'R1', '2')).toBe(true);

    // rotate with the keyboard (component still selected)
    await page.keyboard.press('r');
    expect((await hooks(page))!.components.find((c) => c.name === 'R1')!.rot).toBe(90);
    expect(await connected(page, 'LED1', 'anode', 'R1', '2')).toBe(true);
    // the rendered wire ends exactly on the rotated pin
    const end = await pin(page, 'R1', '2');
    const d = await page.locator('[data-hit="wire"] path').nth(2).getAttribute('d');
    const nums = (d ?? '').match(/-?\d+(\.\d+)?/g)!.map(Number);
    const st = await page.evaluate(() => (window as unknown as { __ilmhub: { state: () => { view: { x: number; y: number; zoom: number } } } }).__ilmhub.state().view);
    const box = (await page.getByTestId('canvas').boundingBox())!;
    const ex = box.x + nums[nums.length - 2] * st.zoom + st.x;
    const ey = box.y + nums[nums.length - 1] * st.zoom + st.y;
    expect(Math.abs(ex - end.x)).toBeLessThan(1);
    expect(Math.abs(ey - end.y)).toBeLessThan(1);
  });

  test('wire colour menu lists 12 colours and recolours the selected wire', async ({ page }) => {
    await freshEditor(page);
    await page.getByTestId('lib-led-red').click();
    await page.getByTestId('lib-resistor').click();
    const a = await pin(page, 'LED1', 'anode');
    const b = await pin(page, 'R1', '2');
    await page.mouse.click(a.x, a.y);
    await page.mouse.click(b.x, b.y);
    await page.getByTestId('wire-color').click();
    await expect(page.getByTestId('wire-color-menu').locator('[role="menuitemradio"]')).toHaveCount(13);
    await page.getByTestId('color-turquoise').click();
    await expect(page.getByTestId('wire-color-menu')).toBeHidden();
    const p = await page.evaluate(() => (window as unknown as { __ilmhub: { state: () => { project: { wires: { color: string }[] } } } }).__ilmhub.state().project.wires[0].color);
    expect(p).toBe('turquoise');
  });

  test('new parts stay fully visible; empty-area drag pans; properties open only on request', async ({ page }) => {
    await freshEditor(page);
    await page.getByTestId('lib-breadboard').click();
    const canvas = (await page.getByTestId('canvas').boundingBox())!;
    const part = (await page.locator('[data-hit="comp"]').first().boundingBox())!;
    expect(part.x).toBeGreaterThanOrEqual(canvas.x);
    expect(part.y).toBeGreaterThanOrEqual(canvas.y);
    expect(part.x + part.width).toBeLessThanOrEqual(canvas.x + canvas.width);
    expect(part.y + part.height).toBeLessThanOrEqual(canvas.y + canvas.height);
    await expect(page.getByTestId('props-section')).toHaveCount(0);

    const view = () => page.evaluate(() => (window as unknown as { __ilmhub: { state: () => { view: { x: number; y: number } } } }).__ilmhub.state().view);
    const v0 = await view();
    const sx = canvas.x + 12;
    const sy = canvas.y + canvas.height - 12;
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(sx + 60, sy - 30, { steps: 6 });
    await page.mouse.move(sx + 120, sy - 60, { steps: 6 });
    await page.mouse.up();
    const v1 = await view();
    expect(Math.round(v1.x - v0.x)).toBe(120);
    expect(Math.round(v1.y - v0.y)).toBe(-60);

    const moved = (await page.locator('[data-hit="comp"]').first().boundingBox())!;
    // the centre channel of the breadboard has no holes, so a double-click there hits the board itself
    await page.mouse.dblclick(moved.x + moved.width / 2 + 3, moved.y + moved.height * 0.49);
    await expect(page.getByTestId('props-section')).toBeVisible();
    await page.getByTestId('props-close').click();
    await expect(page.getByTestId('props-section')).toHaveCount(0);
  });

  test('undo / redo restore complete circuit state including connections', async ({ page }) => {
    await freshEditor(page);
    await page.getByTestId('lib-led-green').click();
    await page.getByTestId('lib-resistor').click();
    const a = await pin(page, 'LED1', 'cathode');
    const b = await pin(page, 'R1', '1');
    await page.mouse.click(a.x, a.y);
    await page.mouse.click(b.x, b.y);
    expect((await hooks(page))!.wires.length).toBe(1);
    await page.keyboard.press('Control+z');
    expect((await hooks(page))!.wires.length).toBe(0);
    await page.keyboard.press('Control+Shift+z');
    expect((await hooks(page))!.wires.length).toBe(1);
    expect(await connected(page, 'LED1', 'cathode', 'R1', '1')).toBe(true);
  });

  test('deleting a component removes its wires; Escape cancels an unfinished wire', async ({ page }) => {
    await freshEditor(page);
    await page.getByTestId('lib-led-red').click();
    await page.getByTestId('lib-resistor').click();
    const a = await pin(page, 'LED1', 'anode');
    await page.mouse.click(a.x, a.y);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('wire-banner')).toBeHidden();
    const b = await pin(page, 'R1', '1');
    await page.mouse.click(a.x, a.y);
    await page.mouse.click(b.x, b.y);
    expect((await hooks(page))!.wires.length).toBe(1);
    // select the LED by clicking its body and delete it
    await page.mouse.click(a.x + 5, a.y - 25);
    await page.keyboard.press('Delete');
    const p = await hooks(page);
    expect(p!.components.map((c) => c.name)).toEqual(['R1']);
    expect(p!.wires.length).toBe(0);
  });

  test('breadboard holes connect inserted parts (template) and hover shows pin info', async ({ page }) => {
    await openTemplate(page, 'led');
    // LED cathode (E17) and the resistor's top lead (A17) share strip 17 a–e; the resistor's other lead is in the − rail
    expect(await connected(page, 'LED1', 'anode', 'UNO1', 'D13')).toBe(true);
    expect(await connected(page, 'LED1', 'cathode', 'R1', '1')).toBe(true);
    expect(await connected(page, 'R1', '2', 'UNO1', 'GND_T')).toBe(true);
    const h = await pin(page, 'UNO1', 'D13');
    await page.mouse.move(h.x, h.y);
    await expect(page.getByTestId('pin-tooltip-label')).toHaveText('D13');
    await page.getByTestId('tool-check').click();
    await expect(page.getByTestId('check-ok')).toBeVisible();
  });

  test('design check flags an LED without a resistor', async ({ page }) => {
    await freshEditor(page);
    await page.getByTestId('lib-arduino').click();
    await page.getByTestId('lib-led-red').click();
    await page.getByTestId('zoom-fit').click();
    for (const [p1, p2] of [
      ['anode', 'D13'],
      ['cathode', 'GND_T'],
    ]) {
      const a = await pin(page, 'LED1', p1);
      const b = await pin(page, 'UNO1', p2);
      await page.mouse.click(a.x, a.y);
      await page.mouse.click(b.x, b.y);
    }
    await page.getByTestId('tool-check').click();
    await expect(page.getByTestId('check-list')).toContainText('current-limiting resistor');
  });

  test('projects survive reload; JSON export → import preserves the circuit; PNG/SVG export', async ({ page }) => {
    await openTemplate(page, 'traffic');
    await expect(page.getByTestId('save-status')).toHaveAttribute('data-state', 'saved');
    const before = await hooks(page);
    await page.reload();
    await expect(page.getByTestId('canvas')).toBeVisible();
    await page.waitForTimeout(300);
    const after = await hooks(page);
    expect(after!.components.length).toBe(before!.components.length);
    expect(after!.wires.length).toBe(before!.wires.length);

    await page.getByTestId('export-menu').click();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-json').click()]);
    const path = await dl.path();
    const fs = await import('node:fs');
    const json = JSON.parse(fs.readFileSync(path!, 'utf8'));
    expect(json.schema).toBe('ilmhub-circuits');
    expect(json.components.length).toBe(before!.components.length);

    for (const kind of ['png', 'svg'] as const) {
      await page.getByTestId('export-menu').click();
      const [d2] = await Promise.all([page.waitForEvent('download'), page.getByTestId(`export-${kind}`).click()]);
      expect(fs.statSync((await d2.path())!).size).toBeGreaterThan(2000);
    }

    await page.getByTestId('import-input').setInputFiles(path!);
    await page.waitForURL(/#\/editor\//);
    await page.waitForTimeout(500);
    const imported = await hooks(page);
    expect(imported!.components.length).toBe(before!.components.length);
    expect(imported!.wires.length).toBe(before!.wires.length);
  });

  test('rejects malformed project files safely', async ({ page }) => {
    await freshEditor(page);
    await page.getByTestId('import-input').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"schema":"x","<script>":1}') });
    await expect(page.getByText('not a valid IlmHub Circuits project')).toBeVisible();
  });

  test('four languages, new Uzbek alphabet and both themes', async ({ page }) => {
    await page.goto('/#/');
    const checks: [string, string][] = [
      ['en', 'My circuits'],
      ['ru', 'Мои схемы'],
      ['uzc', 'Менинг схемаларим'],
      ['uz', 'Mening sxemalarim'],
    ];
    for (const [lang, text] of checks) {
      await page.getByTestId('lang-menu').click();
      await page.getByTestId(`lang-${lang}`).click();
      await expect(page.locator('h2').first()).toHaveText(text);
    }
    await page.getByTestId('lang-menu').click();
    await expect(page.getByTestId('ortho-new')).toHaveCount(0);
    await expect(page.getByTestId('ortho-classic')).toHaveCount(0);
    await expect(page.getByTestId('lang-uz')).toHaveText('Özbekça');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('new-circuit')).toContainText('Yangi sxema');
    await expect(page.getByText('Yangi sxema yarating yoki tayyor loyihadan boşlang.')).toBeVisible();
    await page.getByTestId('theme-toggle').click();
    const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    await page.getByTestId('theme-toggle').click();
    const dark2 = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(dark).not.toBe(dark2);
  });
});

test.describe('mobile editor', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('touch: add parts from the drawer, tap-to-connect and pin info', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ilmhub-circuits:settings', JSON.stringify({ theme: 'light', lang: 'en', orthography: 'classic' })));
    await page.goto('/#/');
    await page.getByTestId('new-circuit').tap();
    await expect(page.getByTestId('mobile-bar')).toBeVisible();
    await page.getByTestId('m-parts').tap();
    await page.getByTestId('lib-led-yellow').tap();
    await page.getByTestId('m-parts').tap();
    await page.getByTestId('lib-resistor').tap();
    const a = await pin(page, 'LED1', 'anode');
    await page.touchscreen.tap(a.x, a.y);
    await expect(page.getByTestId('pin-tooltip-label')).toHaveText('Anode');
    const b = await pin(page, 'R1', '2');
    await page.touchscreen.tap(b.x, b.y);
    expect(await connected(page, 'LED1', 'anode', 'R1', '2')).toBe(true);
  });
});
