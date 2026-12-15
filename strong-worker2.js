/* strong-worker.js — strong-mode AI worker for 日本将棋.
 * tutor.js creates `new Worker('strong-worker.js')` for the
 * stronger AI and posts { id, state, options, pv, history, usi, position }.
 * The original repository was missing this file, so the strong
 * mode always failed and fell back. This worker runs the existing
 * synchronous Shogi.search() from engine.js off the main thread,
 * i.e. the built-in engine, and posts the result back in the
 * format tutor.js expects. */
importScripts('engine.js');

self.onmessage = function (e) {
  var data = e.data || {};
  try {
    var result = self.Shogi.search(
      data.state,
      data.options || {},
      function (progress) {
        self.postMessage({ progress: progress });
      }
    );
    self.postMessage(Object.assign(
      { type: 'result', engine: 'internal' },
      result || {},
      { pv: (result && (result.pv || result.bestPV)) || null }
    ));
  } catch (err) {
    self.postMessage({ type: 'result', engine: 'internal', best: null, error: String((err && err.message) || err) });
  }
};
