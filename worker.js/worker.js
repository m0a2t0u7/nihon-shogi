/* worker.js — AI thinking worker for 日本将棋.
 * app.js creates `new Worker('worker.js')` and posts
 * { id, state, options, pv, history }.
 * The engine (engine.js) is synchronous, so this worker runs
 * Shogi.search() off the main thread and posts the result back.
 * The original repository was missing this file, so AI play
 * failed with "AIを起動できませんでした". */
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
