import type { Map as MlMap } from 'maplibre-gl';
import type { SymbolId } from '../types';
import { symbolImageData } from './iconRender';
import { SYMBOL_PATHS } from './symbols';

/**
 * Draws `poi|{symbol}|{#rrggbb}` icons on demand the first time MapLibre needs one.
 * (MapLibre 6 replaced the old `styleimagemissing` event with this resolver; without it pins show only their labels.)
 */
export function installIconLoader(map: Pick<MlMap, 'setMissingStyleImageResolver' | 'hasImage' | 'addImage'>): void {
  map.setMissingStyleImageResolver((id: string) => {
    if (!id.startsWith('poi|') || map.hasImage(id)) return;
    const [, symbol, color] = id.split('|');
    if (!(symbol in SYMBOL_PATHS)) return;
    map.addImage(id, symbolImageData(symbol as SymbolId, color, 64), { pixelRatio: 2 });
  });
}
