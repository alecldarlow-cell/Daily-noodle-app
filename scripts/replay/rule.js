/**
 * Rule's half of scripts/replay.js: its pages, controls (the sixteen tiles, each rule and its
 * ✕, Lock in), board reader and finish reader.
 */
const model = require('../../src/features/puzzles/rule/model.ts');
const { scenario, startAt, VARIANTS } = require('../../src/features/puzzles/rule/oracle.ts');
const { simulate } = require('../../src/features/puzzles/rule/simulate.ts');

const webSnapshot = (p) =>
  p.evaluate(() => {
    const $ = (id) => document.getElementById(id);
    return {
      tiles: [...document.querySelectorAll('#tiles .tile')]
        .map((t) => (t.classList.contains('lit') ? 'L' : t.classList.contains('off') ? 'O' : '.'))
        .join(''),
      opts: [...document.querySelectorAll('#opts .opt')]
        .map((o) => {
          const cls =
            ['right', 'wrong', 'crossed', 'sel'].find((c) => o.classList.contains(c)) || '';
          const xb = o.querySelector('[data-x]');
          return `${cls}:${o.querySelector('.t').textContent}:${!xb ? '-' : xb.getAttribute('aria-pressed') === 'true' ? 'X' : 'x'}`;
        })
        .join('|'),
      tests: $('tests').textContent,
      parline: $('parline').textContent,
      msg: $('msg').textContent,
      bad: $('msg').classList.contains('bad'),
      timer: $('timer').textContent,
      streak: $('streakn').textContent,
      sheet: !!document.querySelector('#modal.fin-open'),
    };
  });

async function drive(p, move, H) {
  switch (move.t) {
    case 'tile':
      return H.tap(p, p.locator(`#tiles [data-t="${move.i}"]`));
    case 'opt':
      return H.tap(p, p.locator(`#opts [data-o="${move.i}"]`));
    case 'x':
      return H.tap(p, p.locator(`#opts [data-x="${move.i}"]`));
    case 'lock':
      return H.tap(p, p.locator('#lockBtn'));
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
      save: ls('digi-rule-v1'),
      streak: ls('digi-rule-streak'),
      share: txt('.fin-share-text'),
      note: txt('.fin-note'),
      hero: txt('#statScore'),
      time: txt('#statTime'),
      title: txt('#winTitle'),
      kick: txt('.fin-kick'),
      streakLine: txt('.fin-streak'),
      open: !!document.querySelector('#modal.fin-open'),
    };
  });

module.exports = {
  type: 'rule',
  label: 'Rule',
  pattern: /^(\d{4}-\d{2}-\d{2})-logic-rule(?:-\d+)?\.html$/,
  VARIANTS,
  validate: model.validate,
  scenario,
  startAt,
  native: (pg, sc, t) => simulate(pg.data, sc, t.openAt, t.playAt, t.firstAt),
  webSnapshot,
  drive,
  finishRead,
  finalPairs: (w, n) => [
    ['digi-rule-v1', w.save, n.save],
    ['digi-rule-streak', w.streak, n.streak],
    ['share line', w.share, n.share],
    ['finish note', w.note, n.note],
    ['finish score', w.hero, n.hero],
    ['finish time', w.time, n.time],
    ['finish title', w.title, n.title],
    ['finish kicker', w.kick, n.kick],
    ['finish streak line', w.streakLine, n.streakLine],
  ],
  reopenPairs: (r, nr) => [
    ['reopened share line', r.share, nr.share],
    ['reopened note', r.note, nr.note],
    ['reopened score', r.hero, nr.hero],
    ['reopened time', r.time, nr.time],
    ['reopened streak line', r.streakLine, nr.streakLine],
  ],
  refused: (p) => p.evaluate(() => document.querySelectorAll('#tiles .tile').length === 0),
};
