/* worker.js — AI thinking worker for 日本将棋.
 * app.js creates `new Worker('worker.js')` and posts
 * { id, state, options, pv, history }.
 * The engine (engine.js) is synchronous, so this worker runs
 * Shogi.search() off the main thread and posts the result back.
 * The original repository was missing this file, so AI play
 * failed with "AIを起動できませんでした".
 *
 * Protocol (must match app.js askInternal):
 * - Every message back must carry the request `id`, otherwise
 *   app.js discards it (`if (e.data.id !== requestId) return`).
 * - Shogi.search(state, options) takes progress as
 *   options.progress, not as a 3rd argument.
 * - Shogi.search returns { move, pv, depth, nodes, elapsed,
 *   score, candidates }; app.js uses r.move and r.pv. */

importScripts('engine.js?v=2160');

self.onmessage = function (e) {
  var data = e.data || {};
  try {
    var options = Object.assign({}, data.options || {}, {
      history: data.history || [],
      progress: function (progress) {
        self.postMessage({ id: data.id, progress: progress });
      }
    });
    var started = Date.now();
    var result = self.Shogi.search(data.state, options);
    var move = (result && (result.move || result.best)) || null;
    var pv = (result && (result.pv || result.bestPV)) || null;
    // The main thread can still cancel this reply by terminating the worker.
    const delay = options.ladderGame ? Math.max(0, options.minReply - (Date.now()-started)) : 0;
    setTimeout(() => self.postMessage(Object.assign(
      { type: 'result', engine: 'internal', id: data.id },
      result || {},
      { move: move, best: move, pv: pv, bestPV: pv }
    )), delay);
  } catch (err) {
    self.postMessage({ type: 'result', engine: 'internal', id: data.id, best: null, move: null, error: String((err && err.message) || err) });
  }
};

