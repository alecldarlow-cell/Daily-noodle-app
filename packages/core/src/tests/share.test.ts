import {
  dnDay,
  shareBorders,
  shareDoku,
  shareInvite,
  shareLink,
  shareMessage,
  shareMini,
  sharePath,
  shareReckon,
  shareSweep,
  shareTally,
  shareTangle,
  shortLink,
} from '../share';

const DAY = '2026-12-04';

describe('GIVEN a finished puzzle', () => {
  describe('WHEN its date is written after the number (#285)', () => {
    it('THEN it reads as Sweep’s day, after a comma', () => {
      expect(dnDay(DAY)).toBe(', 4 Dec');
      expect(dnDay('2026-01-31')).toBe(', 31 Jan');
      expect(dnDay('reports/2026-07-21-logic-path-0003.html')).toBe(', 21 Jul');
    });
    it('THEN no date writes nothing', () => {
      expect(dnDay('')).toBe('');
      expect(dnDay(undefined)).toBe('');
      expect(dnDay('4 Dec')).toBe('');
    });
  });

  describe('WHEN Mini, Doku, Path or Tally builds its share line', () => {
    it('THEN it matches the agreed examples, dated after the number', () => {
      expect(shareMini('DP·MINI·0146', '01:27', '5', DAY)).toBe('✏️ Mini #146, 4 Dec — 1:27 · 🔥5');
      expect(shareDoku('DP·LEXI·0144', '00:58', 5, DAY)).toBe('🔢 Doku #144, 4 Dec — 0:58 · 🔥5');
      expect(sharePath('DP·PATH·0139', '00:41', '5', DAY)).toBe('〰️ Path #139, 4 Dec — 0:41 · 🔥5');
      expect(shareTally('DP·TALLY·0041', '2:05', '5', DAY)).toBe(
        '🧮 Tally #41, 4 Dec — 2:05 · 🔥5',
      );
    });
    it('THEN a streak of one is left off', () => {
      expect(shareMini('DP·MINI·0146', '01:27', '1', DAY)).toBe('✏️ Mini #146, 4 Dec — 1:27');
    });
    it('THEN an archive puzzle keeps its own date', () => {
      expect(shareMini('DP·MINI·0120', '01:27', '5', '2026-11-08')).toBe(
        '✏️ Mini #120, 8 Nov — 1:27 · 🔥5',
      );
    });
  });

  describe('WHEN Sweep builds its share line', () => {
    it('THEN win, boom and revealed read as on the site, already dated', () => {
      expect(shareSweep('win', '01:52', '5', 'DP·SWEEP·2026-12-04')).toBe(
        '💣 Sweep 4 Dec — swept in 1:52 · 🔥5',
      );
      expect(shareSweep('loss', '00:35', '5', 'DP·SWEEP·2026-12-04')).toBe('💥 Sweep 4 Dec — boom');
      expect(shareSweep('gave', '00:35', '5', 'DP·SWEEP·2026-12-04')).toBe(
        '💣 Sweep 4 Dec — revealed',
      );
    });
  });

  describe('WHEN Link builds its share line', () => {
    const g = [
      [1, 1, 1, 1],
      [2, 3, 2, 2],
      [2, 2, 2, 2],
      [3, 3, 3, 3],
      [4, 4, 4, 4],
    ];
    it('THEN a win shows the time and the streak', () => {
      expect(shareLink(g, true, '02:41', '5', 'DP·LINK·0118', DAY)).toBe(
        '🔗 Link #118, 4 Dec — 🟩❌🟦🟨⬛ · 2:41 · 🔥5',
      );
    });
    it('THEN a lost round keeps its time, without the streak', () => {
      const lost = [
        [1, 1, 1, 1],
        [2, 3, 2, 2],
        [2, 3, 3, 2],
        [2, 2, 2, 2],
        [3, 4, 3, 3],
        [4, 3, 4, 4],
      ];
      expect(shareLink(lost, false, '03:05', '5', 'DP·LINK·0118', DAY)).toBe(
        '🔗 Link #118, 4 Dec — 🟩❌❌🟦❌❌ · 3:05',
      );
    });
  });

  describe('WHEN Tangle builds its share line', () => {
    it('THEN points and words are counted, singular when one', () => {
      expect(shareTangle(9, 30, 20, false, DAY)).toBe('🧶 Tangle #9, 4 Dec — 30 points, 20 words');
      expect(shareTangle(1, 1, 1, false, DAY)).toBe('🧶 Tangle #1, 4 Dec — 1 point, 1 word');
    });
    it('THEN finding the longest word adds a star', () => {
      expect(shareTangle(59, 42, 11, true, DAY)).toBe(
        '🧶 Tangle #59, 4 Dec — 42 points, 11 words ★',
      );
    });
  });

  describe('WHEN Borders builds its share line', () => {
    it('THEN it shows the score, points and a live streak of two or more', () => {
      expect(shareBorders('DP·BORD·0061', 8, 10, 640, 5, DAY)).toBe(
        '🌍 Borders #61, 4 Dec — 8/10 · 640 pts · 🔥5',
      );
      expect(shareBorders('DP·BORD·0061', 7, 10, 640, 1, DAY)).toBe(
        '🌍 Borders #61, 4 Dec — 7/10 · 640 pts',
      );
    });
    it('THEN an id without a number leaves the number and the date out', () => {
      expect(shareBorders('DP·BORD·xxxx', 2, 10, 90, 0, DAY)).toBe('🌍 Borders — 2/10 · 90 pts');
    });
  });

  describe('WHEN Reckon builds its share line', () => {
    it('THEN each question becomes its zone square', () => {
      expect(shareReckon('DP·RECK·0046', [0, 1, 2, 1, 1, 0, 1, 2, 0, 1], 820, 5, DAY)).toBe(
        '🎯 Reckon #46, 4 Dec — 🎯🟩🟨🟩🟩🎯🟩🟨🎯🟩 · 820 pts · 🔥5',
      );
    });
  });

  describe('WHEN the message’s second line is chosen (#285)', () => {
    it('THEN a win of today’s puzzle with no help challenges', () => {
      expect(shareInvite({ today: true, solved: true, help: false })).toBe('Can you beat me?');
    });
    it('THEN a lost round of today’s puzzle invites', () => {
      expect(shareInvite({ today: true, solved: false, help: false })).toBe('Have a go:');
    });
    it('THEN an archive puzzle or help used adds nothing', () => {
      expect(shareInvite({ today: false, solved: true, help: false })).toBe('');
      expect(shareInvite({ today: false, solved: false, help: false })).toBe('');
      expect(shareInvite({ today: true, solved: true, help: true })).toBe('');
    });
  });

  describe('WHEN the message is shared', () => {
    it('THEN the short link follows the line on its own line', () => {
      expect(shortLink('mini')).toBe('dailynoodle.co.uk/mini');
      expect(shareMessage('mini', 'line')).toBe('line\ndailynoodle.co.uk/mini');
    });
    it('THEN an invite goes between the line and the short link', () => {
      expect(shareMessage('mini', '✏️ Mini #146, 4 Dec — 1:27 🏆', 'Can you beat me?')).toBe(
        '✏️ Mini #146, 4 Dec — 1:27 🏆\nCan you beat me?\ndailynoodle.co.uk/mini',
      );
    });
  });
});
