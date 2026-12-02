// Node's fs and path, typed here: the app's tsconfig has no Node types.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as { readFileSync(file: string, enc: 'utf8'): string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path') as { join(...parts: string[]): string };
declare const __dirname: string;

const LINK = path.join(__dirname, '..');

describe('GIVEN the files that read the Link game (one object changed in place)', () => {
  describe('WHEN React Compiler builds the app', () => {
    it('THEN they opt out, or the clock on the board stays at 0:00 on a phone (#265)', () => {
      for (const f of ['hooks/useLinkGame.ts', 'components/LinkScreen.tsx']) {
        const first = fs.readFileSync(path.join(LINK, f), 'utf8').split('\n')[0];
        expect(`${f}: ${first}`).toBe(`${f}: 'use no memo';`);
      }
    });
  });
});
