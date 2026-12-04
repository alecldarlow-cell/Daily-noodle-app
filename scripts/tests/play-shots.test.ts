declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as {
  readFileSync: (p: string, e: 'utf8') => string;
  existsSync: (p: string) => boolean;
};

const root = `${__dirname}/../..`;
const read = (p: string) => fs.readFileSync(p, 'utf8');

/**
 * #201: the Google Play screenshots come from the emulator run (`only: play-light,play-dark`).
 * These tests keep the flow, the script that runs it and the Mini answers it types in step.
 */
describe('GIVEN the emulator checks script (#201)', () => {
  const script = read(`${root}/scripts/emulator-checks.sh`);

  it('THEN it takes the Play shots in light mode, then in dark mode', () => {
    const light = script.indexOf('flow play-light .maestro/review/play-shots.yaml SET=light');
    const night = script.indexOf('cmd uimode night yes', light);
    const dark = script.indexOf('flow play-dark .maestro/review/play-shots.yaml SET=dark');
    expect(light).toBeGreaterThan(0);
    expect(night).toBeGreaterThan(light);
    expect(dark).toBeGreaterThan(night);
  });
});

describe('GIVEN the Play shots flow (#201)', () => {
  const text = read(`${root}/.maestro/review/play-shots.yaml`);

  it('THEN it starts from a fresh install and pictures the first-run welcome first', () => {
    expect(text).toMatch(/^- launchApp:\n {4}clearState: true$/m);
    const shots = [...text.matchAll(/takeScreenshot: (\S+)/g)].map((m) => m[1]);
    expect(shots).toEqual([
      'play-${SET}-1-welcome',
      'play-${SET}-2-today',
      'play-${SET}-3-mini',
      'play-${SET}-4-finish',
      'play-${SET}-5-leagues',
      'play-${SET}-6-archive',
    ]);
  });

  it('THEN the Mini shot is taken mid-solve, before the finish sheet', () => {
    const mini = text.indexOf('takeScreenshot: play-${SET}-3-mini');
    expect(text.slice(0, mini)).toMatch(/- assertNotVisible:\n {4}id: finish-sheet/);
  });

  it('THEN every flow and script it runs exists', () => {
    const runs = [
      ...text.matchAll(/(?:runFlow|runScript):(?: (\S+\.(?:yaml|js))|\n\s+file: (\S+\.yaml))/g),
    ];
    expect(runs.length).toBeGreaterThan(2);
    for (const m of runs)
      expect(fs.existsSync(`${root}/.maestro/review/${m[1] ?? m[2]}`)).toBe(true);
  });
});

describe('GIVEN the Mini answers script (#201)', () => {
  const src = read(`${root}/.maestro/scripts/mini-today.js`);
  const grid = [
    ['#', 'C', 'A', 'T', '#'],
    ['S', 'H', 'O', 'R', 'E'],
    ['P', 'I', 'N', 'E', 'S'],
    ['A', 'P', 'E', '#', '#'],
    ['#', 'S', '#', '#', '#'],
  ];
  const run = () => {
    const output: Record<string, unknown> = {};
    const files: Record<string, unknown> = {
      'https://dailynoodle.co.uk/puzzles-today.json': {
        items: [
          { type: 'doku', path: 'reports/doku.html' },
          { type: 'mini', path: 'reports/mini-1.html' },
        ],
      },
      'https://dailynoodle.co.uk/reports/mini-1.json': { data: { grid } },
    };
    const http = { get: (url: string) => ({ body: url }) };
    const json = (url: string) => files[url];
    new Function('http', 'json', 'output', src)(http, json, output);
    return output;
  };

  describe("WHEN it reads today's Mini", () => {
    const out = run();

    it('THEN it types the first two across answers, and no more', () => {
      expect(out.start).toEqual(['C', 'A', 'T', 'S', 'H', 'O', 'R', 'E']);
      expect(out.s).toBe(8);
    });

    it('THEN it has every square and its answer, in reading order, to finish', () => {
      expect(out.n).toBe(17);
      expect((out.cells as string[]).slice(0, 4)).toEqual([
        'cell-0-1',
        'cell-0-2',
        'cell-0-3',
        'cell-1-0',
      ]);
      expect((out.letters as string[]).join('')).toBe('CATSHOREPINESAPES');
      expect(out.i).toBe(0);
    });
  });
});
