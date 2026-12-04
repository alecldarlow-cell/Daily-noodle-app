// eslint-disable-next-line @typescript-eslint/no-require-imports
const { startFit } = require('../start-fit') as {
  startFit: (xml: string, dpi: number) => { ok: boolean; why: string };
};

/**
 * The emulator's start-fit check (#253) reads an Android screen dump. A dump clips each
 * element's bounds to what is on screen, so Play cut off by the bottom edge shows shorter
 * than its 52 pt: at 360 dpi (2.25 px a point) the pill is 117 px.
 */
const dump = (
  scroll: string,
  play: string | null,
  id = 'start-card-scroll',
) => `<?xml version='1.0' ?>
<hierarchy rotation="0">
<node index="0" text="" resource-id="android:id/content" clickable="false" bounds="[0,63][720,1172]">
<node index="0" text="" resource-id="${id}" clickable="false" bounds="${scroll}">
<node index="0" text="Mini" resource-id="" clickable="false" bounds="[45,190][675,316]" />
${
  play === null
    ? ''
    : `<node index="1" text="" resource-id="" clickable="true" bounds="${play}">
<node index="0" text="Play" resource-id="" clickable="false" bounds="[328,${Number(/\[\d+,(\d+)\]/.exec(play)![1]) + 30}][392,${Number(/\[\d+,(\d+)\]/.exec(play)![1]) + 80}]" />
</node>`
}
</node>
</node>
</hierarchy>`;

describe('GIVEN a screen dump of a start card at 360 dpi (#253)', () => {
  it('WHEN Play is wholly inside the card THEN it fits', () => {
    const r = startFit(dump('[0,63][720,1172]', '[45,900][675,1017]'), 360);
    expect(r.ok).toBe(true);
    expect(r.why).toBe('Play at y 900-1017 (117 px of 117), card y 63-1172');
  });

  it('WHEN only Play’s top edge shows (its bounds clipped short) THEN it is cut off', () => {
    const r = startFit(dump('[0,63][720,1172]', '[45,1130][675,1172]'), 360);
    expect(r.ok).toBe(false);
    expect(r.why).toMatch(/42 px of 117/);
  });

  it('WHEN Play is off the screen altogether (Borders, before) THEN it is cut off', () => {
    expect(startFit(dump('[0,63][720,1172]', null), 360)).toEqual({
      ok: false,
      why: 'no Play or Resume on screen',
    });
  });

  it('WHEN Play runs below the card’s scroll view THEN it is cut off', () => {
    expect(startFit(dump('[0,63][720,1000]', '[45,950][675,1067]'), 360).ok).toBe(false);
  });

  it('WHEN the card is a home card (Borders, Reckon, Tangle) THEN its scroll view is the limit', () => {
    const xml = dump('[0,63][720,1000]', '[45,950][675,1067]', 'borders-home-scroll');
    expect(startFit(xml, 360).ok).toBe(false);
  });

  it('WHEN the screen is denser THEN Play must be taller in pixels', () => {
    expect(startFit(dump('[0,63][720,1172]', '[45,900][675,1017]'), 420).ok).toBe(false); // needs 137
  });
});
