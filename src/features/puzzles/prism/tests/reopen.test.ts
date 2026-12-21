import { CS, PR, beamPts, paint, portXY, recapPaint, restoreDone } from '../model';
import { file1 } from './fixtures';

const data = file1.data;

describe('GIVEN a Prism result saved with the beams shone (21 Dec 2026)', () => {
  it('WHEN it reopens THEN the board and the recap draw every beam, and the score is the saved one', () => {
    const s = restoreDone(
      data,
      { t: '1:30', s: 90, b: 3, w: 1, h: 0, sc: 8, f: ['T0', 'L2', 'R4'] },
      '1:30',
    );
    expect(s.fired).toEqual(['T0', 'L2', 'R4']);
    expect(s.beams).toBe(3);
    expect(paint(s).beams).toHaveLength(3);
    expect(recapPaint(s).beams.map((b) => b.port)).toEqual(['T0', 'L2', 'R4']);
    expect(s.msg).toBe('Solved: 8 points in 1:30.');
  });

  it('WHEN an older result has no beams THEN it reopens on the prisms alone, as before', () => {
    const s = restoreDone(data, { t: '1:30', s: 90, b: 3, w: 0, h: 0, sc: 3 }, '1:30');
    expect(s.fired).toEqual([]);
    expect(recapPaint(s).beams).toEqual([]);
    expect(s.beams).toBe(3);
  });
});

describe('GIVEN the box drawn with slim edge strips', () => {
  it('THEN a beam starts at its strip and steps a square at a time inside the box', () => {
    const [x, y] = portXY('T0', CS, data.n, PR);
    expect([x, y]).toEqual([PR + CS / 2, PR / 2]);
    const pts = beamPts(new Map(), 'T0', CS, data.n, PR);
    expect(pts[0]).toEqual([x, y]);
    expect(pts[1]).toEqual([PR + CS / 2, PR + CS / 2]);
    expect(pts[pts.length - 1]).toEqual([PR + CS / 2, PR + data.n * CS + PR / 2]);
  });
});
