declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('fs') as { readFileSync: (p: string, e: 'utf8') => string };

const root = `${__dirname}/../..`;

/**
 * The device-test workflows build the app and play it on an emulator or simulator. A build
 * with the live Supabase settings sends those test opens and plays to the live database,
 * which the build brief forbids (#225). These workflows must build without them.
 */
const TEST_WORKFLOWS = ['emulator.yml', 'ios-simulator.yml'];

describe.each(TEST_WORKFLOWS)('GIVEN the device-test workflow %s (#225)', (name) => {
  const text = readFileSync(`${root}/.github/workflows/${name}`, 'utf8');

  it('THEN it never reaches the live database: no Supabase URL, key or sync switch', () => {
    expect(text).not.toMatch(/EXPO_PUBLIC_SUPABASE_URL\s*:/);
    expect(text).not.toMatch(/EXPO_PUBLIC_SUPABASE_ANON_KEY\s*:/);
    expect(text).not.toMatch(/EXPO_PUBLIC_SYNC\s*:/);
    expect(text).not.toMatch(/supabase\.co/);
  });

  it('THEN it is run by hand only, never on a push or a pull request', () => {
    expect(text).toMatch(/^\s+workflow_dispatch:/m);
    expect(text).not.toMatch(/^\s+(push|pull_request|schedule):/m);
  });
});
