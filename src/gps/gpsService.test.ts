import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getFix, startWatch, stopWatch, useGps, watchRefCount } from './gpsService';

let watches = 0, cleared = 0;
const fake = {
  watchPosition: () => { watches++; return watches; },
  clearWatch: () => { cleared++; },
};

beforeEach(() => {
  watches = 0; cleared = 0;
  Object.defineProperty(globalThis.navigator, 'geolocation', { value: fake, configurable: true });
  useGps.setState({ status: 'off', last: null });
});
afterEach(() => { while (watchRefCount() > 0) stopWatch(); });

const oldFix = { lon: -90, lat: 40, accuracyM: 5, altitudeM: null, altitudeAccuracyM: null, time: Date.now() - 600000, headingDeg: null, speedMps: null };

describe('GPS watch lifecycle (Locate toggle saves battery)', () => {
  it('on starts one OS watch; off releases it and the status goes off', async () => {
    await startWatch();
    expect(watches).toBe(1); expect(useGps.getState().status).toBe('acquiring');
    stopWatch();
    expect(cleared).toBe(1); expect(useGps.getState().status).toBe('off');
  });
  it('a second feature shares the watch; it only stops when the last one lets go', async () => {
    await startWatch(); await startWatch();                 // e.g. Locate + Navigate
    expect(watches).toBe(1); expect(watchRefCount()).toBe(2);
    stopWatch();                                            // Locate switched off while navigating
    expect(cleared).toBe(0); expect(useGps.getState().status).not.toBe('off'); expect(watchRefCount()).toBe(1);
    stopWatch();                                            // navigation stopped
    expect(cleared).toBe(1); expect(useGps.getState().status).toBe('off');
  });
  it('a fresh watch never shows the position remembered from an earlier session', async () => {
    useGps.setState({ status: 'off', last: oldFix });
    await startWatch();
    expect(useGps.getState().last).toBeNull();
  });
  it('joining a watch that is already running keeps its live position', async () => {
    await startWatch();
    useGps.setState({ status: 'ok', last: { ...oldFix, time: Date.now() } });
    await startWatch();
    expect(useGps.getState().last).not.toBeNull();
  });
});

describe('getFix', () => {
  it('fails fast when permission is denied instead of waiting out the timeout', async () => {
    const p = getFix(0, 60000);
    useGps.setState({ status: 'denied' });
    await expect(p).rejects.toThrow(/denied/);
  });
  it('returns a fresh fix immediately', async () => {
    useGps.setState({ status: 'ok', last: { ...oldFix, time: Date.now() } });
    await expect(getFix(5000, 1000)).resolves.toMatchObject({ lon: -90 });
  });
});
