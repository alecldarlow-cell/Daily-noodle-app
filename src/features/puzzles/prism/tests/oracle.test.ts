import { restoreCur } from '../finishing';
import { apply, done, init } from '../model';
import { moves, scenario, VARIANTS } from '../oracle';
import { memoryKV } from '../simulate';
import { prism1 } from './fixtures';

describe('GIVEN the replay’s scripted plays', () => {
  it.each(VARIANTS.map((v) => [v]))('WHEN %s is played THEN it finishes the board', (v) => {
    const sc = scenario(prism1, v, '2026-12-16');
    let s = v === 'resume' ? restoreCur(memoryKV(sc.seed), prism1)!.state : init(prism1);
    for (const step of sc.steps) s = apply(s, step.move);
    expect(done(s)).toBe(true);
    expect(v === 'reveal' ? s.revealed : s.solved).toBe(true);
  });
  it('THEN the same board always gets the same moves', () => {
    expect(moves(prism1, 'detour')).toEqual(moves(prism1, 'detour'));
  });
  it('THEN the detour uses every control the page has: a refused Check, a wrong one and a refused fourth prism, and no hint (Show a prism went on 21 Dec 2026)', () => {
    const kinds = moves(prism1, 'detour').map((s) => s.move.t);
    for (const t of ['port', 'cell', 'check']) expect(kinds).toContain(t);
    expect(kinds).not.toContain('hint');
    expect(kinds.filter((t) => t === 'check').length).toBeGreaterThanOrEqual(3);
  });
});
