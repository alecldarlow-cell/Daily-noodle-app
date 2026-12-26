import { FetchError } from 'expo/src/winter/fetch/FetchErrors';

import { HttpError, isConnectionError } from '../http';

describe('GIVEN a load that failed', () => {
  describe('WHEN fetch itself could not reach the network', () => {
    it('THEN it counts as no connection', () => {
      expect(isConnectionError(new TypeError('Network request failed'))).toBe(true);
      expect(isConnectionError(new TypeError('Failed to fetch'))).toBe(true);
    });
  });

  // The error the app really gets: Expo's fetch, not React Native's (iPhone run, 26 Dec 2026:
  // a dropped connection said "Something went wrong at our end").
  describe('WHEN Expo’s fetch could not reach the network, or was stopped at the time limit', () => {
    it('THEN it counts as no connection', () => {
      const native = new Error('The Internet connection appears to be offline.');
      expect(isConnectionError(FetchError.createFromError(native))).toBe(true);
      expect(isConnectionError(new FetchError('The operation was aborted.'))).toBe(true);
    });
  });

  describe('WHEN the time limit ran out', () => {
    it('THEN it counts as no connection', () => {
      const abort = new Error('Aborted');
      abort.name = 'AbortError';
      expect(isConnectionError(abort)).toBe(true);
    });
  });

  describe('WHEN the site answered, but badly', () => {
    it('THEN it is not “No connection”', () => {
      expect(isConnectionError(new HttpError(503, 'https://dailynoodle.co.uk/x.json'))).toBe(false);
      expect(isConnectionError(new SyntaxError('Unexpected token <'))).toBe(false);
      expect(isConnectionError(new TypeError('Cannot read properties of undefined'))).toBe(false);
      expect(isConnectionError(new Error('Today’s list is still dated 2026-10-25'))).toBe(false);
      expect(isConnectionError(null)).toBe(false);
    });
  });
});
