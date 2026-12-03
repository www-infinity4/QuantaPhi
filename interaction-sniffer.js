// interaction-sniffer.js – explicitly stores transcripts in localStorage.
// The module works both in a browser (window) and in Node (CommonJS).

(function (root) {
  'use strict';
  const STORAGE_KEY = 'bubblesSnifferLog';
  const MAX_ENTRIES = 100;
  const MAX_LOG_LENGTH = 65536;

  /**
   * Append a transcript entry to the sniffer log.
   * Callers must enforce consent and account isolation; this storage key is
   * shared by the origin and is not scoped to an account.
   * @param {string} transcript – the raw transcript string.
   */
  function logTranscript(transcript) {
    if (typeof transcript !== 'string' || transcript.length > MAX_LOG_LENGTH) return;
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      let log = [];
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            log = parsed.filter(entry => entry && typeof entry === 'object' &&
              typeof entry.transcript === 'string' && Number.isFinite(entry.timestamp))
              .slice(-(MAX_ENTRIES - 1))
              .map(entry => ({ timestamp: entry.timestamp, transcript: entry.transcript }));
          }
        } catch (error) {
          // A corrupt log is replaced by the new entry.
        }
      }
      log.push({ timestamp: Date.now(), transcript });
      let serialized = JSON.stringify(log);
      while (serialized.length > MAX_LOG_LENGTH && log.length > 1) {
        log.shift();
        serialized = JSON.stringify(log);
      }
      if (serialized.length <= MAX_LOG_LENGTH) {
        localStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch (error) {
      // Storage can be unavailable or full.
    }
  }

  // Export for Node environments.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { logTranscript };
  }
  // Also expose on the global object for browser usage.
  if (typeof root !== 'undefined') {
    root.interactionSniffer = { logTranscript };
  }
})(typeof window !== 'undefined' ? window : global);
