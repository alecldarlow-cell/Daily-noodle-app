#!/usr/bin/env node
/*
 * Is a start card's Play (or Resume) wholly on screen? (#253)
 *
 *   adb shell uiautomator dump /sdcard/fit.xml && adb shell cat /sdcard/fit.xml \
 *     | node scripts/start-fit.js <dpi> [name]
 *
 * Reads an Android uiautomator dump on stdin. Finds the button whose label is Play or Resume,
 * and the card's scroll view (`start-card-scroll`, `lab-start-scroll`, `<type>-home-scroll`;
 * the app's content area if there is none). The dump clips bounds to what is on screen, so
 * a button cut off by the bottom edge shows shorter than its 52 pt: it must be inside the
 * scroll view and at least that tall. Prints one line; exits 1 when it doesn't fit.
 */
'use strict';

/** Play's height on the card (StartLayout's pill: minHeight 52). */
const PILL_PT = 52;

/** The dump's nodes as a tree: {attrs, kids, parent}. */
function parse(xml) {
  const root = { attrs: {}, kids: [], parent: null };
  let cur = root;
  const re = /<node\b([^>]*?)(\/?)>|<\/node>/g;
  let m;
  while ((m = re.exec(xml))) {
    if (m[0] === '</node>') {
      cur = cur.parent || root;
      continue;
    }
    const attrs = {};
    for (const a of m[1].matchAll(/([\w-]+)="([^"]*)"/g)) attrs[a[1]] = a[2];
    const node = { attrs, kids: [], parent: cur };
    cur.kids.push(node);
    if (!m[2]) cur = node;
  }
  return root;
}

function all(node, out = []) {
  for (const k of node.kids) {
    out.push(k);
    all(k, out);
  }
  return out;
}

/** [left, top, right, bottom] in pixels, or null. */
function box(node) {
  const m = /\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/.exec((node && node.attrs.bounds) || '');
  return m ? m.slice(1).map(Number) : null;
}

/** {ok, why} for a dump taken at `dpi` (Android's density: 160 is one pixel a point). */
function startFit(xml, dpi) {
  const nodes = all(parse(xml));
  const label = nodes.find((n) => /^(Play|Resume)$/.test(n.attrs.text || ''));
  if (!label) return { ok: false, why: 'no Play or Resume on screen' };
  let button = label;
  while (button.parent && button.attrs.clickable !== 'true') button = button.parent;
  if (button.attrs.clickable !== 'true') button = label;
  const view =
    nodes.find((n) =>
      /^(start-card|lab-start|[a-z]+-home)-scroll$/.test(n.attrs['resource-id'] || ''),
    ) || nodes.find((n) => n.attrs['resource-id'] === 'android:id/content');
  const b = box(button);
  const v = box(view);
  if (!b || !v) return { ok: false, why: 'no bounds for the button or the screen' };
  const need = Math.round((PILL_PT * dpi) / 160) - 2;
  const ok = b[1] >= v[1] && b[3] <= v[3] && b[3] - b[1] >= need;
  const why = `${label.attrs.text} at y ${b[1]}-${b[3]} (${b[3] - b[1]} px of ${need + 2}), card y ${v[1]}-${v[3]}`;
  return { ok, why };
}

module.exports = { startFit, PILL_PT };

if (require.main === module) {
  const dpi = Number(process.argv[2]);
  const name = process.argv[3] || '';
  if (!(dpi > 0)) {
    console.error('Usage: … | node scripts/start-fit.js <dpi> [name]');
    process.exit(2);
  }
  let xml = '';
  process.stdin.on('data', (d) => (xml += d));
  process.stdin.on('end', () => {
    const r = startFit(xml, dpi);
    console.log(`${name ? name + ': ' : ''}${r.ok ? 'fits' : 'cut off'}: ${r.why}`);
    process.exit(r.ok ? 0 : 1);
  });
}
