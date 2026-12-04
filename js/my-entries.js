// この端末で申し込んだ内容を覚えておく（大会ページに「このスマホで申し込んだ内容」の入口を出すため。2026-12-04 なおきさん決定）
// 覚えるのは、確認ページの合言葉・受付番号・カテゴリ名・覚えた時刻だけ。保存先はこの端末のブラウザ（localStorage）で、サーバーには送らない
// 状態（確定・キャンセル待ち）は覚えない（あとで変わるため。最新は確認ページで見てもらう）
//
// MyEntries.create(storage, apiUrl) → { list(), remember({ t, no, cat }), forget(t) }
//   storage … localStorage 相当。使えない・例外でも止まらない（そのときは何も覚えない）
//   apiUrl  … API の URL ごとに別の場所に覚える（試験用と本番を混ぜない）
// MyEntries.html(list) … 大会ページに出す部分。覚えた申し込みがあれば入口（②）、無ければ案内の1行（①）
// MyEntries.keepFor(status) … 確認ページで読めた状態のとき、覚えておくか（キャンセル・取消は忘れる）
(function (root) {
  'use strict';

  var KEY = 'moapi-taikai.myentries.v1';
  var MAX = 5;

  // URL から短い印を作る（send-queue.js と同じ作り方。申し込みページは send-queue.js を読まないので、ここにも置く）
  function urlTag(url) {
    var h = 5381, s = String(url == null ? '' : url);
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function storageKey(url) { return KEY + '.' + urlTag(url); }

  function clean(e) {
    if (!e || typeof e !== 'object' || typeof e.t !== 'string' || !e.t) return null;
    return { t: e.t, no: String(e.no == null ? '' : e.no), cat: String(e.cat == null ? '' : e.cat), at: typeof e.at === 'number' ? e.at : 0 };
  }

  function create(storage, apiUrl) {
    var key = storageKey(apiUrl);
    function read() {
      var raw = null;
      try { raw = storage ? storage.getItem(key) : null; } catch (e) { return []; }
      if (!raw) return [];
      var arr;
      try { arr = JSON.parse(raw); } catch (e) { return []; }
      if (!Array.isArray(arr)) return [];
      var out = [];
      arr.forEach(function (x) { var c = clean(x); if (c) out.push(c); });
      return out.slice(0, MAX);
    }
    function write(list) {
      try {
        if (!storage) return;
        if (list.length) storage.setItem(key, JSON.stringify(list));
        else storage.removeItem(key);
      } catch (e) { /* 覚えられない端末：何もしない */ }
    }
    function remember(e) {
      var c = clean(e);
      if (!c) return;
      c.at = Date.now();
      var list = read().filter(function (x) { return x.t !== c.t; });
      list.unshift(c);
      write(list.slice(0, MAX));
    }
    function forget(t) {
      var list = read(), next = list.filter(function (x) { return x.t !== t; });
      if (next.length !== list.length) write(next);
    }
    return { list: read, remember: remember, forget: forget };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function html(list) {
    if (!list || !list.length) {
      return '<p class="muted my-hint" id="my-hint">申し込みが済んだ方は、確認メールのリンクから、内容の確認とキャンセルができます。</p>';
    }
    return '<section class="my-entries" id="my-entries" aria-labelledby="my-entries-t"><h2 id="my-entries-t">このスマホで申し込んだ内容</h2><ul>' +
      list.map(function (e) {
        // 「受付番号・カテゴリ」と「内容を見る…」は、それぞれのまとまりの間で折り返す（言葉の途中で切らない）
        return '<li><a class="btn link" href="my.html#t=' + encodeURIComponent(e.t) + '"><span>受付番号 ' + esc(e.no) +
          (e.cat ? '　' + esc(e.cat) : '') + '</span><span>内容を見る・キャンセル →</span></a></li>';
      }).join('') +
      '</ul><p class="muted">最新の状態は、開いた先で確かめられます。</p></section>';
  }

  function keepFor(status) { return status !== 'キャンセル' && status !== '取消（他で確定）'; }

  root.MyEntries = { create: create, html: html, keepFor: keepFor, storageKey: storageKey };
})(this);
