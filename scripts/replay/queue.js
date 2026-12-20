/**
 * Queue's half of scripts/replay.js: its pages, controls (the six places, the clues and Check
 * the queue), board reader and finish reader.
 */
const model = require('../../src/features/puzzles/queue/model.ts');
const { scenario, startAt, VARIANTS } = require('../../src/features/puzzles/queue/oracle.ts');
const { simulate } = require('../../src/features/puzzles/queue/simulate.ts');

const webSnapshot = (p) =>
  p.evaluate(() => {
    const $ = (id) => document.getElementById(id);
    return {
      queue: [...document.querySelectorAll('#queue .slot')]
        .map(
          (b) => `${b.querySelector('.nm').textContent}${b.classList.contains('sel') ? '*' : ''}`,
        )
        .join(' '),
      clues: [...document.querySelectorAll('#clues .clue')]
        .map((b) => `${b.classList.contains('done') ? '✓' : ''}${b.textContent}`)
        .join('|'),
      msg: $('msg').textContent,
      bad: $('msg').classList.contains('bad'),
      timer: $('timer').textContent,
      streak: $('streakn').textContent,
      sheet: !!document.querySelector('#modal.fin-open'),
    };
  });

async function drive(p, move, H) {
  switch (move.t) {
    case 'slot':
      return H.tap(p, p.locator(`#queue [data-i="${move.i}"]`));
    case 'clue':
      return H.tap(p, p.locator(`#clues [data-c="${move.i}"]`));
    case 'check':
      return H.tap(p, p.locator('#checkBtn'));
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
      save: ls('digi-queue-v1'),
      streak: ls('digi-queue-streak'),
      share: txt('.fin-share-text'),
      note: txt('.fin-note'),
      hero: txt('#statTime'),
      title: txt('#winTitle'),
      kick: txt('.fin-kick'),
      streakLine: txt('.fin-streak'),
      open: !!document.querySelector('#modal.fin-open'),
    };
  });

module.exports = {
  type: 'queue',
  label: 'Queue',
  pattern: /^(\d{4}-\d{2}-\d{2})-logic-queue(?:-\d+)?\.html$/,
  VARIANTS,
  validate: model.validate,
  scenario,
  startAt,
  native: (pg, sc, t) => simulate(pg.data, sc, t.openAt, t.playAt, t.firstAt),
  webSnapshot,
  drive,
  finishRead,
  finalPairs: (w, n) => [
    ['digi-queue-v1', w.save, n.save],
    ['digi-queue-streak', w.streak, n.streak],
    ['share line', w.share, n.share],
    ['finish note', w.note, n.note],
    ['finish time', w.hero, n.hero],
    ['finish title', w.title, n.title],
    ['finish kicker', w.kick, n.kick],
    ['finish streak line', w.streakLine, n.streakLine],
  ],
  reopenPairs: (r, nr) => [
    ['reopened share line', r.share, nr.share],
    ['reopened note', r.note, nr.note],
    ['reopened time', r.hero, nr.hero],
    ['reopened streak line', r.streakLine, nr.streakLine],
  ],
  refused: (p) => p.evaluate(() => document.querySelectorAll('#queue .slot').length === 0),
};
