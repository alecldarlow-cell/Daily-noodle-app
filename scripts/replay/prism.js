/**
 * Prism's half of scripts/replay.js: its pages, controls (the edge arrows, the squares,
 * Check and Reveal: the controls a phone has; Show a prism went on 21 Dec 2026), board reader and finish reader.
 */
const model = require('../../src/features/puzzles/prism/model.ts');
const { scenario, startAt, VARIANTS } = require('../../src/features/puzzles/prism/oracle.ts');
const { simulate } = require('../../src/features/puzzles/prism/simulate.ts');

/** The board as the page paints it, in simulate.ts's snapshot shape. */
const webSnapshot = (p) =>
  p.evaluate(() => {
    const box = document.getElementById('box');
    const n = window.DN_PUZZLE.n;
    const all = [];
    for (const s of 'TRBL') for (let i = 0; i < n; i++) all.push(s + i);
    // markers are drawn in port order for the ports already shone; a ring is a rect round its
    // port's strip, centred on the port (21 Dec 2026: strips in a 28-unit ring, PR)
    const marks = [...box.querySelectorAll('.mk-t')].map((t) => t.textContent);
    const rings = new Set(
      [...box.querySelectorAll('rect.ring')].map(
        (c) =>
          `${+c.getAttribute('x') + c.getAttribute('width') / 2},${+c.getAttribute('y') + c.getAttribute('height') / 2}`,
      ),
    );
    const CS = 40;
    const PR = 28;
    const at = (v) => (v <= -1 ? PR / 2 : v >= n ? PR + n * CS + PR / 2 : PR + (v + 0.5) * CS);
    const xy = (port) => {
      const s = port[0];
      const i = +port.slice(1);
      return [at(s === 'L' ? -1 : s === 'R' ? n : i), at(s === 'T' ? -1 : s === 'B' ? n : i)].join(
        ',',
      );
    };
    let m = 0;
    const ports = all
      .map((port) => {
        const open = !!box.querySelector(`[data-port="${port}"]`);
        const mark = open ? '.' : marks[m++];
        return `${port}=${mark}${rings.has(xy(port)) ? '!' : ''}`;
      })
      .join(' ');
    const prisms = [...box.querySelectorAll('polygon.pz')]
      .map(
        (g) =>
          `${[...g.classList].filter((c) => c !== 'pz').join(' ')} ${g.getAttribute('points')}`,
      )
      .join('|');
    const beams = [...box.querySelectorAll('polyline.beam')]
      .map((b) => `${b.getAttribute('stroke')} ${b.getAttribute('points')}`)
      .join('|');
    const $ = (id) => document.getElementById(id);
    return {
      ports,
      prisms,
      beams,
      score: $('beams').textContent,
      placed: $('placed').textContent,
      msg: $('msg').textContent,
      bad: $('msg').classList.contains('bad'),
      hintOff: $('hintBtn') ? $('hintBtn').disabled : $('checkBtn').disabled,
      checkOff: $('checkBtn').disabled,
      revealHidden: $('revealBtn').hidden,
      revealText: $('revealBtn').textContent,
      timer: $('timer').textContent,
      streak: $('streakn').textContent,
      sheet: !!document.querySelector('#modal.fin-open'),
    };
  });

async function drive(p, move, H) {
  switch (move.t) {
    case 'port':
      return H.tap(p, p.locator(`#box [data-port="${move.port}"] rect.pt`));
    case 'cell':
      return H.tap(p, p.locator(`#box rect[data-cell="${move.cell}"]`));
    case 'hint':
      return H.tap(p, p.locator('#hintBtn'));
    case 'check':
      return H.tap(p, p.locator('#checkBtn'));
    case 'reveal':
      return H.tap(p, p.locator('#revealBtn'));
    default:
      throw new Error(`replay: no control for move ${JSON.stringify(move)}`);
  }
}

const finishRead = (p) =>
  p.evaluate(() => {
    const ls = (k) => {
      try {
        return JSON.parse(localStorage.getItem(k));
      } catch (_e) {
        return null;
      }
    };
    const txt = (sel) => ((document.querySelector(sel) || {}).textContent || '').trim();
    return {
      save: ls('digi-prism-v1'),
      streak: ls('digi-prism-streak'),
      share: txt('.fin-share-text'),
      note: txt('.fin-note'),
      hero: txt('.fin-hero-val'),
      time: txt('#statTime'),
      title: txt('#winTitle'),
      kick: txt('.fin-kick'),
      streakLine: txt('.fin-streak'),
      open: !!document.querySelector('#modal.fin-open'),
    };
  });

module.exports = {
  type: 'prism',
  label: 'Prism',
  pattern: /^(\d{4}-\d{2}-\d{2})-logic-prism(?:-\d+)?\.html$/,
  VARIANTS,
  validate: model.validate,
  scenario,
  startAt,
  native: (pg, sc, t) => simulate(pg.data, sc, t.openAt, t.playAt, t.firstAt),
  webSnapshot,
  drive,
  finishRead,
  finalPairs: (w, n) => [
    ['digi-prism-v1', w.save, n.save],
    ['digi-prism-streak', w.streak, n.streak],
    ['share line', w.share, n.share],
    ['finish note', w.note, n.note],
    ['finish result', w.hero, n.hero],
    ['finish time', w.time, n.time],
    ['finish title', w.title, n.title],
    ['finish kicker', w.kick, n.kick],
    ['finish streak line', w.streakLine, n.streakLine],
  ],
  reopenPairs: (r, nr) => [
    ['reopened share line', r.share, nr.share],
    ['reopened note', r.note, nr.note],
    ['reopened result', r.hero, nr.hero],
    ['reopened time', r.time, nr.time],
    ['reopened streak line', r.streakLine, nr.streakLine],
  ],
  refused: (p) => p.evaluate(() => document.querySelectorAll('#box rect[data-cell]').length === 0),
};
