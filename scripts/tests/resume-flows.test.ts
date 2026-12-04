import { LAB_TYPES, PUZZLE_TYPES } from '@noodle/core';

declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as {
  readFileSync: (p: string, e: 'utf8') => string;
  existsSync: (p: string) => boolean;
};

const root = `${__dirname}/../..`;
const DIR = `${root}/.maestro/review/resume`;
const read = (p: string) => fs.readFileSync(p, 'utf8');

/**
 * #202: leave mid-puzzle in every player (half a minute away, then closed by Android while
 * away) and it comes back as it was, its clock neither reset nor counting the time away.
 * The emulator run plays these flows; these tests keep every player covered and every flow
 * doing both kinds of leaving, with a check after each.
 */
const PLAYERS = [...PUZZLE_TYPES, ...LAB_TYPES];
/** Borders and Reckon show a score in the bar, not a clock. */
const NO_CLOCK = new Set<string>(['borders', 'reckon']);

const script = read(`${root}/scripts/emulator-checks.sh`);
const listed = (/^RESUME_TYPES="([^"]*)"/m.exec(script)?.[1] ?? '').split(/\s+/).filter(Boolean);

describe('GIVEN the emulator checks script (#202)', () => {
  it('THEN it runs a resume check for every player, and only for players', () => {
    expect([...listed].sort()).toEqual([...PLAYERS].sort());
    expect(script).toMatch(/flow "resume-\$t" "\.maestro\/review\/resume\/\$t\.yaml"/);
  });
});

describe.each(PLAYERS)('GIVEN the %s player (#202)', (type) => {
  const file = `${DIR}/${type}.yaml`;

  it('THEN it has a resume flow', () => {
    expect(fs.existsSync(file)).toBe(true);
  });

  describe('WHEN its resume flow is read', () => {
    const text = fs.existsSync(file) ? read(file) : '';
    const away = text.indexOf('runFlow: away.yaml');
    const killed = text.indexOf('runFlow: killed.yaml');

    it('THEN it starts from a fresh install', () => {
      expect(text).toMatch(/^- launchApp:\n {4}clearState: true$/m);
    });

    it('THEN it leaves for half a minute first, then is closed while away', () => {
      expect(away).toBeGreaterThan(0);
      expect(killed).toBeGreaterThan(away);
    });

    it('THEN it checks the puzzle after each way of leaving', () => {
      expect(text.slice(away, killed)).toMatch(/- assertVisible:/);
      expect(text.slice(killed)).toMatch(/- assertVisible:/);
    });

    const clockCheck = /- assertVisible:\n {4}id: puzzle-clock\n {4}text: /;
    if (NO_CLOCK.has(type)) {
      it('THEN it has no clock to check (a score instead)', () => {
        expect(text).not.toMatch(/puzzle-clock/);
      });
    } else {
      it('THEN it checks the clock after each way of leaving', () => {
        expect(text.slice(away, killed)).toMatch(clockCheck);
        expect(text.slice(killed)).toMatch(clockCheck);
      });
    }

    it('THEN every flow it runs exists', () => {
      const runs = [...text.matchAll(/runFlow:(?: (\S+\.yaml)|\n\s+file: (\S+\.yaml))/g)];
      expect(runs.length).toBeGreaterThan(0);
      for (const m of runs) expect(fs.existsSync(`${DIR}/${m[1] ?? m[2]}`)).toBe(true);
    });
  });
});

describe('GIVEN the shared ways of leaving (#202)', () => {
  it('WHEN away THEN the app goes to the home screen for 30 s and comes back without a restart', () => {
    const away = read(`${DIR}/away.yaml`);
    expect(away).toMatch(/- pressKey: home/);
    expect(away).toMatch(/timeout: 30000\n {4}optional: true/);
    expect(away).toMatch(/- launchApp:\n {4}stopApp: false/);
    expect(away).not.toMatch(/killApp|stopApp\n|clearState/);
  });

  it('WHEN killed THEN the app is closed by the system while away and opened from cold, state kept', () => {
    const killed = read(`${DIR}/killed.yaml`);
    expect(killed.indexOf('- pressKey: home')).toBeGreaterThan(0);
    expect(killed.indexOf('- killApp')).toBeGreaterThan(killed.indexOf('- pressKey: home'));
    expect(killed).not.toMatch(/clearState/);
  });
});
