#!/usr/bin/env node
/**
 * Tests for Tiny Throttle Tour (../tiny-throttle-tour.html).
 *
 * The game ships as one self-contained HTML file. The rules tests pull the pure
 * engine <script> (tracks, physics, rivals, progression) straight out of that
 * file and run it in Node, so the code under test is byte-for-byte the code that
 * players run. The page tests at the end open the real page in headless Chromium
 * (offline, seeded, see browser-harness.mjs) and play it through its controls.
 *
 * Run from the repo root:
 *   node --test tools/test-tiny-throttle-tour.mjs
 */
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openGame, repoFile } from './browser-harness.mjs';

const html = readFileSync(repoFile('tiny-throttle-tour.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

/** Evaluate the engine with a CommonJS-style `module` so it touches no globals. */
function loadEngine() {
  const mod = { exports: {} };
  new Function('module', scripts[0])(mod);
  return mod.exports;
}
const C = loadEngine();

const DT = 1 / 60;
const tracks = C.TRACKS.map(C.buildTrack);

/** Runs a race. `pilot(race)` returns the player's input; default is the rival driver. */
function run(o, pilot, maxSecs = 240) {
  const race = new C.Race({ track: tracks[o.raceIndex || 0], car: 'junebug', seed: 7, ...o });
  const log = {};
  for (let i = 0; i < maxSecs * 60 && !race.done; i++) {
    race.step(pilot ? pilot(race) : race.drive(race.player, DT), DT);
    for (const e of race.events) log[e.type] = (log[e.type] || 0) + 1;
    race.events.length = 0;
  }
  return { race, log };
}

test('every track is a clean loop: no crossings, room between sections, drivable bends', () => {
  tracks.forEach(T => {
    let closest = 1e9, tight = 0;
    for (let i = 0; i < T.n; i += 3) {
      tight = Math.max(tight, Math.abs(T.K[i]));
      for (let j = i + 3; j < T.n; j += 3) {
        const along = Math.min(j - i, T.n - (j - i)) * T.step;
        if (along > 260) closest = Math.min(closest, Math.hypot(T.X[i] - T.X[j], T.Y[i] - T.Y[j]));
      }
    }
    assert.ok(closest > C.WALL * 2, `${T.def.name}: sections only ${closest.toFixed(0)} apart`);
    assert.ok(1 / tight > C.HW, `${T.def.name}: tightest radius ${(1 / tight).toFixed(0)}`);
    assert.ok(T.L > 2000 && T.L < 4600, `${T.def.name}: length ${T.L.toFixed(0)}`);
  });
});

test('locate() and at() agree with each other', () => {
  for (const T of tracks) for (let s = 5; s < T.L; s += 97) for (const side of [-30, 0, 30]) {
    const p = C.at(T, s, side), l = C.locate(T, p.x, p.y);
    const ds = Math.min(Math.abs(l.s - s), T.L - Math.abs(l.s - s));
    assert.ok(ds < 14, `${T.def.name} s=${s} side=${side} off by ${ds}`);
    assert.ok(Math.abs(l.side - side) < 4, `${T.def.name} side ${l.side} vs ${side}`);
  }
});

test('every track gets its pickups and all of them sit on the road', () => {
  for (const T of tracks) {
    const kinds = new Set(T.features.items.map(i => i.t));
    assert.deepEqual([...kinds].sort(), ['bolt', 'box', 'cell'], T.def.name);
    assert.equal(T.features.ramps.length, T.def.ramps, T.def.name + ' ramps');
    for (const i of T.features.items) assert.ok(C.locate(T, i.x, i.y).d < C.HW, T.def.name);
  }
});

test('cars wait for the countdown, which counts 3-2-1-go', () => {
  const race = new C.Race({ track: tracks[0], car: 'junebug' }), seen = [];
  const x = race.player.x;
  while (race.time < 0) { race.step({ gas: true }, DT); if (race.time < 0) assert.equal(race.player.x, x); }
  for (const e of race.events) seen.push(e.type === 'count' ? e.n : e.type);
  assert.deepEqual(seen.slice(0, 4), [3, 2, 1, 'go']);
});

test('a race can be finished on every track, and nobody leaves the course', () => {
  tracks.forEach((T, raceIndex) => {
    const race = new C.Race({ track: T, car: 'junebug', raceIndex, seed: 3 });
    for (let i = 0; i < 260 * 60 && !race.done; i++) {
      race.step(race.drive(race.player, DT), DT);
      if (race.time > 0) for (const c of race.cars) assert.ok(c.loc.d <= C.WALL + 2, `${T.def.name}: ${c.name} at ${c.loc.d}`);
    }
    assert.ok(race.done, T.def.name + ' never finished');
    assert.ok(race.player.fin > 40 && race.player.fin < 170, `${T.def.name} took ${race.player.fin.toFixed(1)}s`);
  });
});

test('same seed, same race', () => {
  const a = run({ seed: 5 }).race, b = run({ seed: 5 }).race;
  assert.equal(a.player.fin, b.player.fin);
  assert.deepEqual(a.order.map(c => c.name), b.order.map(c => c.name));
});

test('parking on the grid never finishes and comes last', () => {
  const { race } = run({}, () => ({}), 60);
  assert.equal(race.player.fin, 0);
  assert.equal(race.player.place, 6);
});

test('driving backwards over the line earns no laps', () => {
  const race = new C.Race({ track: tracks[0], car: 'junebug' });
  race.time = 0; race.cars = [race.player]; race.player.h += Math.PI;
  for (let i = 0; i < 40 * 60; i++) {
    const p = C.at(race.T, race.player.s - 60, 0);
    race.step({ gas: true, aim: Math.atan2(p.y - race.player.y, p.x - race.player.x) }, DT);
  }
  assert.ok(race.player.prog < -race.T.L, 'should have gone round the wrong way');
  assert.equal(race.player.lap, 0);
  assert.ok(race.player.wrong > 0);
});

test('steering right turns clockwise; the aim stick turns toward its heading', () => {
  for (const [inp, check] of [[{ steer: 1 }, d => d > 0.3], [{ steer: -1 }, d => d < -0.3]]) {
    const race = new C.Race({ track: tracks[0], car: 'junebug' }); race.time = 0; race.cars = [race.player];
    const h = race.player.h;
    for (let i = 0; i < 30; i++) race.step({ gas: true, ...inp }, DT);
    assert.ok(check(race.player.h - h));
  }
  const race = new C.Race({ track: tracks[0], car: 'junebug' }); race.time = 0; race.cars = [race.player];
  const aim = race.player.h + 0.5;
  for (let i = 0; i < 40; i++) race.step({ gas: true, aim }, DT);
  assert.ok(Math.abs(C.wrapAngle(race.player.h - aim)) < 0.12);
});

test('boost drains the battery, adds speed, and stops when empty', () => {
  const go = boost => {
    const race = new C.Race({ track: tracks[0], car: 'junebug' }); race.time = 0; race.cars = [race.player]; race.items = [];
    race.player.charge = 1; let top = 0;
    for (let i = 0; i < 400; i++) { const d = race.drive(race.player, DT); race.step({ steer: d.steer, gas: true, boost }, DT); if (!race.player.pad) top = Math.max(top, Math.hypot(race.player.vx, race.player.vy)); }
    return { top, charge: race.player.charge };
  };
  const a = go(false), b = go(true);
  assert.ok(b.top > a.top * 1.12, `${b.top} vs ${a.top}`);
  assert.equal(a.charge, 1);
  assert.ok(b.charge < 0.02);
});

test('gadgets: gum slows, pulse spins, spring jumps', () => {
  const setup = g => {
    const race = new C.Race({ track: tracks[0], car: 'junebug' }); race.time = 0; race.items = [];
    const [r] = race.cars, p = race.player; race.cars = [r, p]; p.gadget = g; return { race, r, p };
  };
  let { race, r, p } = setup('gum');
  race.step({ use: true }, DT); assert.equal(race.blobs.length, 1); assert.equal(p.gadget, null);
  r.x = race.blobs[0].x; r.y = race.blobs[0].y; race.updateItems(DT);
  assert.ok(r.slow > 1); assert.equal(race.blobs.length, 0);
  ({ race, r, p } = setup('pulse')); r.x = p.x + 40; r.y = p.y; race.step({ use: true }, DT);
  assert.ok(r.spin > 0); assert.equal(p.spin, 0);
  ({ race, r, p } = setup('spring')); r.x += 300; race.step({ use: true }, DT); race.step({}, DT);
  assert.ok(p.air && p.z > 0);
});

test('top three moves the tour on; fourth does not, but still pays', () => {
  const s = C.newSave();
  let r = C.applyResult(s, 0, 4, 5);
  assert.equal(r.advanced, false); assert.equal(s.next, 0); assert.equal(s.bank, C.PRIZE[3] + 50);
  r = C.applyResult(s, 0, 3, 0); assert.equal(r.advanced, true); assert.equal(s.next, 1);
  r = C.applyResult(s, 0, 1, 0); assert.equal(r.advanced, false, 'replaying an old race does not skip ahead'); assert.equal(s.next, 1);
  assert.equal(s.best[0], 1);
});

test('cars unlock on schedule and winning the last race starts a harder tour', () => {
  const s = C.newSave(), got = [];
  let last;
  for (let i = 0; i < C.TRACKS.length; i++) { last = C.applyResult(s, i, 1, 0); got.push(...last.unlocked.map(u => [i, C.CARS[u].id])); }
  assert.deepEqual(got, [[2, 'starling'], [5, 'gus']]);
  assert.ok(last.champion); assert.equal(s.tour, 1); assert.equal(s.next, 0);
  assert.ok(C.CARS.every((_, i) => C.isUnlocked(s, i)), 'champions keep every car');
  const pace = tour => new C.Race({ track: tracks[0], car: 'junebug', tour }).cars[0].st.top;
  assert.ok(pace(1) > pace(0));
});

test('upgrades cost bolts, cap out, and make the car better', () => {
  const s = C.newSave();
  assert.equal(C.buyUpgrade(s, 'motor'), false);
  s.bank = 5000; let n = 0; while (C.buyUpgrade(s, 'motor')) n++;
  assert.equal(n, C.UPGRADE_COST.length);
  assert.equal(s.bank, 5000 - C.UPGRADE_COST.reduce((a, b) => a + b));
  assert.ok(C.stats(C.CARS[0], s.up).top > C.stats(C.CARS[0]).top);
});

test('damaged saves load safely', () => {
  for (const bad of [null, '', '{', '[]', '42', '{"next":99,"car":77,"bank":-5,"up":{"motor":50}}']) {
    const s = C.loadSave(bad);
    assert.ok(s.next >= 0 && s.next < C.TRACKS.length); assert.ok(s.bank >= 0);
    assert.ok(s.up.motor <= C.UPGRADE_COST.length); assert.ok(C.isUnlocked(s, s.car));
  }
  const s = C.newSave(); s.next = 4; s.bank = 777; s.car = 4; s.stick = true;
  assert.deepEqual(C.loadSave(JSON.stringify(s)), s);
});

test('text helpers', () => {
  assert.deepEqual([1, 2, 3, 4, 6].map(C.ordinal), ['1ST', '2ND', '3RD', '4TH', '6TH']);
  assert.equal(C.clock(83.456), '1:23.46');
});

// ------------------------------------------------------------- page structure

test('the page is self-contained: engine, art, sound and UI scripts, nothing external', () => {
  assert.equal(scripts.length, 4);
  for (const s of scripts) assert.doesNotThrow(() => new Function(s));
  assert.doesNotMatch(html, /<script[^>]*\ssrc=|<link[^>]*rel="stylesheet"|https?:\/\/(?!www\.w3\.org)/);
});

test('every element the UI script looks up exists in the markup', () => {
  const ids = new Set([...scripts[3].matchAll(/\$\('([\w-]+)'\)/g)].map((m) => m[1]));
  assert.ok(ids.size >= 10, `found only ${ids.size} element lookups`);
  for (const id of ids) assert.match(html, new RegExp(`id="${id}"`), `missing element #${id}`);
});

// ------------------------------------------------------- the page in a browser

let game, page;
before(async () => {
  game = await openGame('tiny-throttle-tour.html', { seed: 7, readyWhen: 'typeof __ttt === "object" && !!__ttt.race' });
  page = game.page;
  await countCheers();
});
after(async () => { await game?.close(); });

/** Record every crowd cheer the game starts, while still letting it play. */
const countCheers = () => page.evaluate(() => {
  const cheer = Sound.crowd; window.cheers = 0;
  Sound.crowd = (...a) => { window.cheers++; return cheer(...a); };
});
const mode = () => page.evaluate(() => __ttt.mode);
const until = (m) => page.waitForFunction((m) => __ttt.mode === m, m);
const centre = async (sel) => { const b = await page.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const tap = async (sel) => page.mouse.click(...(await centre(sel)));

/** From the garage: start the race, then fast-forward so the player crosses the line at `place`. */
async function raceToPlace(place) {
  await tap('#go');
  await until('race');
  await page.evaluate((place) => { const r = __ttt.race; r.done = true; r.player.fin = 60; r.player.place = place; __ttt.finishRace(); }, place);
  assert.equal(await mode(), 'result');
}

test('controls sit along the bottom and stay on screen on a Fold6, folded, open and sideways', async () => {
  for (const [width, height] of [[360, 760], [707, 750], [820, 330]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction((w) => document.getElementById('app').clientWidth === w, width);
    await page.waitForTimeout(150); // let the ResizeObserver lay the page out again
    const boxes = [];
    for (const sel of ['#left', '#right', '#go', '#boost', '#gad']) {
      const b = await page.locator(sel).boundingBox(), where = `${sel} at ${width}x${height}`;
      assert.ok(b.x >= 0 && b.x + b.width <= width && b.y + b.height <= height, `${where} is cut off`);
      assert.ok(b.y + b.height / 2 > height / 2, `${where} is not in the bottom half`);
      assert.ok(Math.min(b.width, b.height) >= 48, `${where} is too small for a thumb`);
      boxes.push({ sel, x: b.x + b.width / 2, y: b.y + b.height / 2, r: Math.min(b.width, b.height) / 2 });
    }
    for (const a of boxes) for (const b of boxes) if (a !== b) {
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r - 2, `${a.sel} overlaps ${b.sel} at ${width}x${height}`);
    }
  }
  await page.setViewportSize({ width: 360, height: 760 });
  await page.waitForTimeout(150);
});

test('title, then the garage, where a different car can be picked before each race', async () => {
  assert.equal(await mode(), 'title');
  await tap('#go');
  assert.equal(await mode(), 'garage');
  const seen = [];
  for (let i = 0; i < 4; i++) { seen.push(await page.evaluate(() => Core.CARS[__ttt.save.car].id)); await tap('#right'); }
  assert.equal(new Set(seen).size, 4, `starting cars: ${seen}`);
  assert.equal(await page.evaluate(() => Core.CARS[__ttt.save.car].id), seen[0], 'locked cars are skipped');
  await tap('#right');
  await tap('#go');
  await until('race');
  assert.equal(await page.evaluate(() => __ttt.race.player.model), seen[1], 'the picked car is the one that races');
});

test('two thumbs steer and accelerate at once, and lifting them lets go', async () => {
  const [go, left] = [await centre('#go'), await centre('#left')];
  const held = () => page.evaluate(() => [...__ttt.held.values()].sort());
  const touch = (type, sel, id, [x, y]) => page.evaluate(({ type, sel, id, x, y }) => {
    document.querySelector(sel).dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }));
  }, { type, sel, id, x, y });
  await touch('pointerdown', '#go', 11, go);
  await touch('pointerdown', '#left', 12, left);
  assert.deepEqual(await held(), ['go', 'left']);
  await touch('pointerup', '#left', 12, left);
  assert.deepEqual(await held(), ['go']);
  await touch('pointerup', '#go', 11, go);
  assert.deepEqual(await held(), []);
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(() => !!__ttt.menu), 'Escape pauses');
  await page.evaluate(() => __ttt.menu.rows.at(-1).fn()); // quit race
  assert.equal(await mode(), 'garage');
});

test('the crowd cheers a win, stays quiet for fifth, and only a top-three finish opens the next race', async () => {
  await page.evaluate(() => { window.cheers = 0; });
  await raceToPlace(5);
  assert.deepEqual(await page.evaluate(() => [window.cheers, __ttt.save.next]), [0, 0]);
  await page.waitForTimeout(1700); // the results card ignores taps while it counts up
  await tap('#go');
  await until('garage');

  await raceToPlace(1);
  assert.deepEqual(await page.evaluate(() => [window.cheers, __ttt.save.next, __ttt.save.wins]), [1, 1, 1]);
});

test('progress and the chosen car survive closing the page, with no page errors', async () => {
  const saved = () => page.evaluate(() => JSON.stringify(__ttt.save));
  const kept = await saved();
  await game.reload();
  assert.equal(await saved(), kept);
  assert.equal(await page.evaluate(() => __ttt.save.next), 1);
  assert.deepEqual(game.errors, []);
});
