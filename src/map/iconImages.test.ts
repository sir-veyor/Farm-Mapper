import { describe, expect, it, vi } from 'vitest';

vi.mock('./iconRender', () => ({ symbolImageData: vi.fn(() => ({ width: 64, height: 64, data: new Uint8ClampedArray(64 * 64 * 4) })) }));
import { installIconLoader } from './iconImages';

function fakeMap(has: string[] = []) {
  const added: { id: string; opts: unknown }[] = [];
  let resolver: ((id: string) => void) | null = null;
  const map = {
    setMissingStyleImageResolver: (fn: ((id: string) => void) | null) => { resolver = fn; return map; },
    hasImage: (id: string) => has.includes(id),
    addImage: (id: string, _img: unknown, opts: unknown) => { added.push({ id, opts }); return map; },
  };
  return { map, added, ask: (id: string) => resolver!(id) };
}

describe('pin icon loader (MapLibre 6 missing-image resolver)', () => {
  it('registers a resolver and supplies any pin icon the map asks for, at 2x', () => {
    const f = fakeMap(); installIconLoader(f.map as never);
    f.ask('poi|pin|#d6336c'); f.ask('poi|treestand|#f08c00');
    expect(f.added.map((a) => a.id)).toEqual(['poi|pin|#d6336c', 'poi|treestand|#f08c00']);
    expect(f.added[0].opts).toEqual({ pixelRatio: 2 });
  });
  it('every symbol the app offers can be supplied', async () => {
    const { SYMBOLS } = await import('../config');
    const f = fakeMap(); installIconLoader(f.map as never);
    for (const s of SYMBOLS) f.ask(`poi|${s}|#123456`);
    expect(f.added).toHaveLength(SYMBOLS.length);
  });
  it('ignores other images, unknown symbols, and icons already there', () => {
    const f = fakeMap(['poi|pin|#000000']); installIconLoader(f.map as never);
    f.ask('something-else'); f.ask('poi|nonsense|#ffffff'); f.ask('poi|pin|#000000');
    expect(f.added).toHaveLength(0);
  });
});
