importScripts('engine.js?v=2160');

(() => {
  'use strict';
  const E = self.Shogi;
  const maxMate = 9, budget = 11200;
  const square = i => (9 - i % 9) + '一二三四五六七八九'[Math.floor(i / 9)];
  const name = p => E.names[Math.abs(p)];
  const same = (a, b) => !!a && !!b && a.from === b.from && a.to === b.to &&
    !!a.promote === !!b.promote && (a.drop || 0) === (b.drop || 0);
  function notation(s, m) {
    const piece = name(m.drop || s.b[m.from]);
    return (s.turn === 1 ? '▲' : '△') + square(m.to) + piece +
      (m.drop ? '打' : (m.promote ? '成' : '') + '（' + square(m.from) + 'から）');
  }
  function line(s, moves) {
    return moves.map(m => {
      const text = notation(s, m);
      s = E.apply(s, m);
      return text;
    }).join(' → ');
  }

  // OR at the attacker's turn, AND at the defender's turn. Never treat
  // a partial list of replies, a heuristic score or a timeout as proof.
  function prove(s, deadline, limit = maxMate, first = null) {
    const timeout = Symbol();
    const tick = () => { if (Date.now() >= deadline) throw timeout; };
    function solve(pos, left, forcedMove) {
      tick();
      const checks = [];
      for (const m of forcedMove ? [forcedMove] : E.legal(pos)) {
        tick();
        const next = E.apply(pos, m);
        if (!E.check(next)) continue;
        const replies = E.legal(next);
        tick();
        if (!replies.length) return [m];
        if (left > 1) checks.push({m, next, replies});
      }
      for (const {m, next, replies} of checks.sort((a, b) => a.replies.length - b.replies.length)) {
        let longest = [];
        for (const reply of replies) {
          const sub = solve(E.apply(next, reply), left - 2);
          if (!sub) { longest = null; break; }
          if (longest.length < 2 + sub.length) longest = [m, reply, ...sub];
        }
        if (longest) return longest;
      }
      return null;
    }
    let depth = 0;
    try {
      for (let d = 1; d <= limit; d += 2) {
        const pv = solve(s, d, first);
        depth = d;
        if (pv) return {pv, depth};
      }
    } catch (err) {
      if (err !== timeout) throw err;
    }
    return {pv:null, depth};
  }
  function missed(result) {
    if (!result.depth) return '時間内に判定できませんでした。';
    return result.depth + '手まで未発見。' + (result.depth < maxMate ? '続きは時間切れです。' : '');
  }

  // Explain observable changes. An attacked piece may be defended or pinned,
  // so an attack is never described as a guaranteed material gain.
  function explain(s, m) {
    const n = E.apply(s, m), o = s.turn, to = m.to, piece = name(n.b[to]);
    const notes = [];
    if (E.check(s)) {
      notes.push(Math.abs(s.b[m.from]) === 8 ? square(to) + 'へ玉を逃がします。' :
        s.b[to] ? '王手を防ぎます。' : square(to) + 'に合駒をして王手を防ぎます。');
    }
    if (s.b[to]) {
      const hand = name(E.base(Math.abs(s.b[to])));
      notes.push(square(to) + 'の' + name(s.b[to]) + 'を取り、' + hand + 'を持ち駒にできます。');
    }
    if (m.promote) notes.push(name(s.b[m.from]) + 'が' + piece + 'に成ります。');
    if (E.check(n)) {
      const king = n.b.indexOf(-8 * o);
      const checker = n.b.findIndex((p, i) => p * o > 0 && E.attacks(n.b, i, king));
      notes.push(square(checker) + 'の' + name(n.b[checker]) + 'で王手です。');
    }
    if (notes.length >= 2) return notes.join('');
    const backer = n.b.findIndex((p,i) => p * o > 0 && E.attacks(n.b, i, to));
    if (E.check(n) && backer >= 0) {
      notes.push(square(backer) + 'の' + name(n.b[backer]) + 'が' + square(to) + 'の' + piece + 'を支えています。');
      return notes.join('');
    }
    if (!m.drop && !notes.length) {
      const attack = s.b.findIndex((p,i) => p * o < 0 && E.attacks(s.b,i,m.from));
      if (attack >= 0 && !n.b.some((p,i) => p * o < 0 && E.attacks(n.b,i,to))) {
        notes.push(square(attack) + 'の' + name(s.b[attack]) + 'の利きから' + piece + 'を逃がします。');
      }
    }
    const opened = n.b.findIndex((p, i) => {
      if (i === to || p * o <= 0 || ![2,6,7,14,15].includes(Math.abs(p))) return false;
      return E.targets(n.b, i).length > E.targets(s.b, i).length;
    });
    const targets = E.targets(n.b, to);
    const victim = targets.filter(j => n.b[j] * o < 0 && Math.abs(n.b[j]) !== 8)
      .sort((a,b) => E.values[Math.abs(n.b[b])] - E.values[Math.abs(n.b[a])])[0];
    if (victim !== undefined) notes.push(piece + 'が' + square(victim) + 'の' + name(n.b[victim]) + 'に利きます。');
    else if (opened >= 0) notes.push(square(opened) + 'の' + name(n.b[opened]) + 'の通り道が広がります。');
    else if (!notes.length) {
      const king = n.b.indexOf(8 * o);
      const guard = n.b.findIndex((p,i) => p * o > 0 && E.attacks(n.b, to, i) &&
        (m.drop || !E.attacks(s.b, m.from, i)));
      if (to === king) notes.push(square(m.from) + 'から' + square(to) + 'へ玉を移し、守りの形を変えます。');
      else if (E.attacks(n.b, to, king)) notes.push(square(to) + 'の' + piece + 'が自玉のいる' + square(king) + 'を守ります。');
      else if (guard >= 0) notes.push(piece + 'が新たに' + square(guard) + 'の' + name(n.b[guard]) + 'を支えます。');
      else if (targets.length) notes.push(square(to) + 'の' + piece + 'を' + targets.slice(0,2).map(square).join('・') + 'に利かせます。');
      else notes.push(square(to) + 'に' + piece + 'を' + (m.drop ? '打ちます。' : '移します。'));
    }
    return notes.join('');
  }

  // A search that never finished depth 1 returns a move in generation order.
  // Rank every legal move in that case and identify the provisional result.
  function shallow(s, moves) {
    return moves.map(move => {
      const n = E.apply(s, move);
      const exposed = n.b.some((p,i) => p * n.turn > 0 && E.attacks(n.b, i, move.to));
      const score = E.check(n) && !E.legal(n).length ? 89999 :
        -E.evaluate(n) - (exposed ? E.values[Math.abs(n.b[move.to])] : 0);
      return {move, score, pv:[move]};
    }).sort((a,b) => b.score - a.score);
  }

  function recommend(s, moves, mating, danger, until) {
    if (mating.pv) return {move:mating.pv[0], pv:mating.pv, depth:0, candidates:[]};
    const result = E.search(s, E.studyOptions());
    if (!result.depth) {
      result.candidates = shallow(s, moves);
      result.move = result.candidates[0].move;
      result.pv = [result.move];
    }
    if(result.mateProof)return result;
    const options = [result.move, ...result.candidates.map(c => c.move), ...moves];
    const tried = new Set();
    const limit = danger?.pv?.length || 1;
    // Verify whether the known threat still works. A check that happens to
    // be first in the search order is not necessarily a valid defence.
    for (const m of options) {
      const key = JSON.stringify(m);
      if (tried.has(key)) continue;
      tried.add(key);
      const after = E.apply(s, m);
      const reply = prove(after, until, limit);
      if (reply.pv) {
        if (same(m, result.move)) result.loss = reply.pv;
        continue;
      }
      if (reply.depth === limit) {
        if (!same(m, result.move)) {
          const choice = result.candidates.find(c => same(c.move, m));
          result.move = m;
          result.pv = choice?.pv || [m];
          if (!choice) result.depth = 0;
          delete result.loss;
        }
        if (danger?.pv) result.defence = limit;
      }
      break;
    }
    if (result.loss) result.pv = [result.move, ...result.loss];
    if (result.pv.length === 1) {
      const after = E.apply(s, result.move);
      const replies = E.legal(after);
      if (replies.length) {
        const ms = Math.min(130, until - Date.now());
        const reply = ms > 15 ? E.search(after, {ms, depth:2, level:9}) : null;
        result.pv = [result.move, ...(reply?.depth ? reply.pv : [shallow(after, replies)[0].move])];
      }
    }
    return result;
  }

  function compare(s, actual, best, mating, end) {
    if (!actual) return 'この局面の次の手は棋譜にありません。';
    if (same(best.move, actual)) return '実戦の' + notation(s, actual) + 'は推奨手と同じです。';
    const n = E.apply(s, actual);
    const text = '実戦は' + notation(s, actual) + '。' + explain(s, actual);
    if (mating.pv) {
      if (!E.check(n)) return text + '推奨手なら王手から' + mating.depth + '手以内に詰ませられます。';
      const alt = prove(s, end, maxMate, actual);
      if (alt.pv) return text + '実戦手でも' + alt.depth + '手以内に詰みます。' +
        (alt.depth > 1 ? '一例は' + line(n, alt.pv.slice(1)) + 'です。' : '');
      if (alt.depth >= mating.depth) return text + '推奨手と同じ' + mating.depth + '手以内の詰みは見つかりません。';
      return text + '実戦手からの詰みは時間内に確認できませんでした。';
    }
    const trouble = prove(n, Math.min(end, Date.now() + 130), best.defence || 3);
    if (trouble.pv) return text + 'ここで相手に' + trouble.depth + '手以内の詰みがあります。' + line(n, trouble.pv) + 'が一例です。';
    let candidate = best.candidates.find(c => same(c.move, actual));
    const top = best.candidates.find(c => same(c.move, best.move));
    let continuation = candidate?.pv.slice(1);
    if (!continuation?.length && Date.now() + 15 < end) {
      const reply = E.search(n, {ms:Math.min(300, end - Date.now()), depth:Math.max(1, best.depth - 1), level:9});
      if (reply.depth) continuation = reply.pv;
      if (!candidate && reply.depth === best.depth - 1) candidate = {score:-reply.score};
    }
    let diff = text;
    if (continuation?.length) {
      const first = continuation[0];
      if (n.b[first.to] && first.to === actual.to) {
        diff += '相手は' + notation(n, first) + 'で、この' + name(n.b[first.to]) + 'を取れます。';
      } else {
        diff += '実戦手の後は' + line(n, continuation.slice(0, 2)) + 'が一例です。';
      }
    }
    if (candidate && top && best.depth && Math.max(Math.abs(top.score), Math.abs(candidate.score)) < 80000) {
      const gap = top.score - candidate.score;
      if (gap >= 0) diff += gap === 0 ? '内蔵AIの評価は同じです。' : '評価差は推奨手に＋' + gap + '（歩1枚が約100）。';
    }
    return diff;
  }

  function review(s, raw) {
    const end = Date.now() + budget;
    if (!s || !Array.isArray(s.b) || s.b.length !== 81 || ![1,-1].includes(s.turn) ||
        s.b.some(p => !Number.isInteger(p) || Math.abs(p) > 15 || Math.abs(p) === 13) ||
        [1,-1].some(o => s.b.filter(p => p === 8*o).length !== 1 || !Array.isArray(s.h?.[o]) ||
          s.h[o].length !== 9 || s.h[o].some(n => !Number.isInteger(n) || n < 0 || n > 18)) ||
        E.check(s, -s.turn)) throw Error('局面を確認できません。');
    const moves = E.legal(s), checked = E.check(s);
    const actual = raw == null ? null : moves.find(m => same(m, raw));
    if (raw != null && !actual) throw Error('実戦手がこの局面の合法手と一致しません。');
    if (!moves.length) return {
      move:null, pv:[], reason:checked ? '王手を防ぐ合法手がありません。' : '指せる手がありません。',
      difference:'次の手は比較できません。', mate:checked ? '手番側の玉はすでに詰んでいます。' : '王手はかかっていません。',
      threat:'終局のため判定対象外です。', limits:'この局面の全合法手を確認しました。'
    };
    const mating = prove(s, Date.now() + 1100);
    const passed = {...s, turn:-s.turn};
    const danger = checked ? null : prove(passed, Date.now() + 850);
    const best = recommend(s, moves, mating, danger, end - 450);
    if(!mating.pv && best.mateProof){mating.pv=best.pv;mating.depth=best.pv.length}

    let reason = explain(s, best.move);
    if (mating.pv) reason += mating.depth === 1 ? '相手は王手を防げません。' : 'どの受けにも詰ませる手順があります。';
    else if (best.loss) reason += 'この手でも相手に' + best.loss.length + '手以内で詰まされます。';
    else if (best.defence) reason += 'この手の後は相手の' + best.defence + '手以内の連続王手の詰みを防げます。';
    else if (danger?.pv) reason += '詰めろを防げるかは時間内に確認できませんでした。';
    else if (best.pv[1]) reason += '相手の応手の例は' + notation(E.apply(s, best.move), best.pv[1]) + 'です。';
    return {
      move:best.move, pv:best.pv, reason, matePV:mating.pv||[], threatPV:danger?.pv||[],
      difference:compare(s, actual, best, mating, end),
      mate:mating.pv ? '手番側に' + mating.depth + '手以内の詰みがあります。' : '手番側の詰み筋は' + missed(mating),
      threat:checked ? '王手を受けているため詰めろの判定対象外です。' : danger.pv ?
        '自玉に詰めろ。手番を相手に渡すと' + danger.depth + '手以内で詰みます。一例は' + line(passed, danger.pv) + 'です。' :
        '自玉への詰めろは' + missed(danger),
      limits:(!mating.pv && !best.depth ? '時間内に深く読めず、簡易評価による候補です。' : '内蔵AIの候補です。') + '連続王手は最長' + maxMate + '手、解析は約11秒まで。未発見でも長い詰みはあり得ます。'
    };
  }

  self.onmessage = ({data}) => {
    const {id, state, actual} = data || {};
    try { self.postMessage({id, ...review(state, actual)}); }
    catch (err) { self.postMessage({id, error:err.message || '解析できませんでした。'}); }
  };
})();
