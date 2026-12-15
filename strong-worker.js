/* strong-worker.js — strong-mode AI worker for 日本将棋.
 * tutor.js creates `new Worker('strong-worker.js')` for the
 * stronger AI and posts { id, state, options, pv, history, usi, position }.
 * The original repository was missing this file, so the strong
 * mode always failed and fell back. This worker runs the existing
 * synchronous Shogi.search() from engine.js off the main thread,
 * i.e. the built-in engine, and posts the result back in the
 * format tutor.js expects.
 *
 * Protocol (must match tutor.js askEngineStrong):
 * - Every message back must carry the request `id`, otherwise
 *   tutor.js discards it (`if (e.data.id !== requestId) return`).
 * - Shogi.search(state, options) takes progress as
 *   options.progress, not as a 3rd argument.
 * - Shogi.search returns { move, pv, depth, nodes, elapsed,
 *   score, candidates }; tutor.js uses r.move and r.pv. */

importScripts('engine.js');

self.onmessage = function (e) {
  var data = e.data || {};
  try {
    var options = Object.assign({}, data.options || {}, {
      progress: function (progress) {
        self.postMessage({ id: data.id, progress: progress });
      }
    });
    var result = self.Shogi.search(data.state, options);
    var move = (result && (result.move || result.best)) || null;
    var pv = (result && (result.pv || result.bestPV)) || null;
    self.postMessage(Object.assign(
      { type: 'result', engine: 'internal', id: data.id },
      result || {},
      { move: move, best: move, pv: pv, bestPV: pv }
    ));
  } catch (err) {
    self.postMessage({ type: 'result', engine: 'internal', id: data.id, best: null, move: null, error: String((err && err.message) || err) });
  }
};
