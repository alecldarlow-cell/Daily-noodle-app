declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as {
  readFileSync: (p: string, e: 'utf8') => string;
  existsSync: (p: string) => boolean;
};

const root = `${__dirname}/../..`;
const read = (p: string) => fs.readFileSync(p, 'utf8');

/**
 * #217: the App Store screenshots come from the iOS simulator run (`only: store-light,store-dark`).
 * These keep the flow, the script that runs it and the captions it is framed with in step.
 */
describe('GIVEN the App Store shots flow', () => {
  const text = read(`${root}/.maestro/review/store-shots.yaml`);
  const shots = [...text.matchAll(/takeScreenshot: store-\$\{SET\}-(\d)-([a-z]+)/g)];

  it('THEN it starts from a fresh install and takes seven numbered scenes', () => {
    expect(text).toMatch(/^- launchApp:\n {4}clearState: true$/m);
    expect(shots.map((m) => m[1]).sort()).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });

  it('THEN every scene has a caption, and no caption counts the puzzles', () => {
    const captions = read(`${root}/store/frame-appstore-shots.py`);
    for (const m of shots) expect(captions).toContain(`'${m[2]}': (`);
    expect(captions).not.toMatch(/\b(nine|ten)\b/i);
  });

  it('THEN the Mini shot is taken mid-solve, before the finish sheet', () => {
    const mini = text.indexOf('-2-mini');
    expect(text.slice(0, mini)).toMatch(/- assertNotVisible:\n {4}id: finish-sheet/);
  });

  it('THEN every flow and script it runs exists', () => {
    const runs = [
      ...text.matchAll(/(?:runFlow|runScript):(?: (\S+\.(?:yaml|js))|\n\s+file: (\S+\.yaml))/g),
    ];
    expect(runs.length).toBeGreaterThan(4);
    for (const m of runs)
      expect(fs.existsSync(`${root}/.maestro/review/${m[1] ?? m[2]}`)).toBe(true);
  });

  it('THEN the simulator script takes them in light, then dark', () => {
    const script = read(`${root}/scripts/ios-simulator-checks.sh`);
    const light = script.indexOf('flow "$BIG" store-light .maestro/review/store-shots.yaml');
    expect(light).toBeGreaterThan(0);
    expect(
      script.indexOf('flow "$BIG" store-dark .maestro/review/store-shots.yaml'),
    ).toBeGreaterThan(light);
  });
});
