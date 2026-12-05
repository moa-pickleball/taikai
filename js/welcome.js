// 進み具合ページを開いた最初に出す「ようこそ」の画面（2026-11-26 なおきさんの案。Canva の Vol.2 の告知を Vol.3 に直し、3枚の絵に分けて重ねる）
// その日の最初の1回だけ出す。タップ（または Enter）で、文字と背景の線が左右・上下にすべって消え、ページに入る
// 出すかどうか・読み上げる文字は config.js の CONFIG.WELCOME（絵の中の文字は Canva で直す）。無ければ出さない。会場の大きな画面（?view=screen）では出さない
// 消えたら window に 'wl:done' を出す（tour-phone.js が、それを合図に画面の中身を上から順に出す）
// 確かめるとき：URL に ?welcome を付けると、その日2回目でも出る。Welcome.show() でいつでも出せる（見本ページの「もう一度見る」ボタン）
(function (root) {
  'use strict';
  var doc = root.document, W = root.CONFIG && root.CONFIG.WELCOME;
  var KEY = 'moapi-taikai.welcome.v1';   // 最後に出した日（その日のうちは2回出さない）
  if (!doc || !W || /[?&]view=screen(&|$)/.test(String(root.location.search || ''))) return;

  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  var seen = null;
  try { seen = root.localStorage.getItem(KEY); } catch (e) { /* 保存が使えなければ、毎回出す */ }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function reduce() { try { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }

  function show() {
  if (doc.getElementById('wl')) return;
  // 絵は Canva の「東海地区交流大会 Vol.3 ようこそ画面」（Vol.2 の告知のコピーを Vol.3 に直したもの）から、3枚に分けて書き出した
  // bg.jpg：地の色・模様・山形・点／text.png：文字（透明）。2枚は同じ大きさで、ぴったり重なる
  // band.png：白い帯と紺の帯（透明）。絵は正方形の端で切れるので、その外側だけ、Canva の位置・大きさ・傾き（-22度）の数字から CSS で描いて画面の端まで伸ばす
  var dir = W.img || 'img/welcome/';
  var box = doc.createElement('div');
  box.id = 'wl';
  box.className = 'wl' + (reduce() ? ' wl-still' : '');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', (W.kind || '') + ' ' + (W.name || '') + ' ' + (W.vol || '') + (W.sub ? ' ' + W.sub : '') + (W.date ? '　開催日 ' + W.date : ''));
  box.innerHTML =
    '<div class="wl-fill" aria-hidden="true"></div>' +
    // 背景は画面いっぱい（cover）。画面の大きさの計算に頼らず、どの端末でも端まで埋まるよう、div の背景にする
    '<div class="wl-bg" aria-hidden="true" style="background-image:url(\'' + esc(dir) + 'bg.jpg\')"></div>' +
    '<div class="wl-stage" aria-hidden="true">' +
      '<div class="wl-band"><i class="wl-ribbon"></i><span class="wl-dateL"><i class="wl-dateband"></i></span><img src="' + esc(dir) + 'band.png" alt=""></div>' +
      '<img class="wl-text" src="' + esc(dir) + 'text.png" alt="">' +
    '</div>' +
    '<button type="button" class="wl-go">タップしてはじめる</button>';
  // 3枚がそろってから動き始める（読み込み中に1枚ずつ出ないように）。遅いときも 2秒で始める
  var pre = new root.Image();
  pre.src = dir + 'bg.jpg';
  var imgs = [].slice.call(box.querySelectorAll('img')).concat([pre]), left = imgs.length, started = false;
  function start() { if (started) return; started = true; box.className += ' wl-ready'; }
  [].forEach.call(imgs, function (im) {
    function one() { left -= 1; if (left <= 0) start(); }
    if (im.complete) one(); else { im.addEventListener('load', one); im.addEventListener('error', one); }
  });
  root.setTimeout(start, 2000);
  doc.body.appendChild(box);
  doc.documentElement.className += ' wl-on';   // ページの縦スクロールを止める（CSS）。tour-phone.js も、出ている間は動きを待つ

  var go = box.querySelector('.wl-go'), leaving = false;
  try { go.focus({ preventScroll: true }); } catch (e) { go.focus(); }

  function done() {
    if (box.parentNode) box.parentNode.removeChild(box);
    doc.documentElement.className = doc.documentElement.className.replace(/\s*\bwl-on\b/g, '');
    var ev;
    try { ev = new root.CustomEvent('wl:done'); } catch (e) { ev = doc.createEvent('Event'); ev.initEvent('wl:done', false, false); }
    root.dispatchEvent(ev);
  }
  // 入る（2026-11-26 なおきさんの指示）：文字は1行ずつ、白い帯の傾き（22度）にそって右上・左下へ交互に散る。
  // 青い背景は白い帯の真ん中の線で上下に割れ、上は右上へ、下は左下へ。白い帯と紺の帯はその場で薄くなる。最後に地の色が消えてページが見える
  // 文字の絵は1枚なので、帯と同じ傾きの細長い帯で切り抜いた写しを行の数だけ重ねて動かす。動きを減らす設定では、全体が薄くなって消えるだけ
  // 帯の傾きにそった向き（右上）：(cos22°, -sin22°)。帯と直角の向きに測った位置 d = 0.3746x + 0.9272y（Canva の 1080 の座標）
  var UX = 0.9272, UY = -0.3746;
  // 文字の行の境目（d の値）：縦書きの札 | Presented by と点線 | ピックルボール | 東海地区交流大会 Vol.3 | INUYAMA OPEN | 開催日
  var CUTS = [465, 560, 660, 768, 968];
  function yAt(d, x) { return (d - 0.3746 * x) / 0.9272 / 10.8; }   // x（0〜1080）での境目の高さ（%）
  function strip(a, b) {
    var top = a == null ? '0 -100%,100% -100%' : '0 ' + yAt(a, 0) + '%,100% ' + yAt(a, 1080) + '%';
    var bot = b == null ? '100% 200%,0 200%' : '100% ' + yAt(b, 1080) + '%,0 ' + yAt(b, 0) + '%';
    return 'polygon(' + top + ',' + bot + ')';
  }
  // 助走（2026-11-26 なおきさんの指示）：最初の0.12秒ほど、散る向きと逆へ少し（18px）引いてから、勢いよく散る
  // fadeAt：薄くなり切る所（0〜1）。背景の写しは画面の外に絵が無く、動くと端が見えるので、早めに消す
  var BACK = 18, BACK_AT = 0.18, DUR = 680;
  function fly(el, sign, dist, delay, fadeAt) {
    var f = fadeAt || 1;
    function at(p) { return 'translate(' + (sign * UX * p) + 'px,' + (sign * UY * p) + 'px)'; }
    var frames = [
      { transform: at(0), opacity: 1, easing: 'cubic-bezier(.3,0,.4,1)' },
      { transform: at(-BACK), opacity: 1, offset: BACK_AT, easing: 'cubic-bezier(.55,0,.75,.4)' }
    ];
    if (f < 1) frames.push({ transform: at(-BACK + (dist + BACK) * 0.35), opacity: 0, offset: BACK_AT + (1 - BACK_AT) * f, easing: 'cubic-bezier(.3,.3,.6,1)' });
    frames.push({ transform: at(dist), opacity: 0 });
    return el.animate(frames, { duration: DUR, delay: delay, easing: 'linear', fill: 'forwards' });
  }
  function scatter() {
    var stage = box.querySelector('.wl-stage'), text = box.querySelector('.wl-text'), bg = box.querySelector('.wl-bg');
    var W = root.innerWidth, H = root.innerHeight, dist = Math.max(W, H) * 1.3;
    // 文字：行ごとの写し。上から 右上・左下・右上…（縦書きの札は左下）
    var bounds = [null].concat(CUTS), i, im, sign;
    for (i = 0; i < bounds.length; i++) {
      im = text.cloneNode(false);
      im.className = 'wl-strip';
      im.style.clipPath = im.style.webkitClipPath = strip(bounds[i], i + 1 < bounds.length ? bounds[i + 1] : null);
      stage.appendChild(im);
      sign = i % 2 ? 1 : -1;
      fly(im, sign, dist, i * 35);
    }
    text.style.visibility = 'hidden';
    // 背景：白い帯の真ん中の線（d = 716.5）で上下に切る。画面の上での線の位置は、帯と文字の正方形の今の位置から計算する
    var r = stage.getBoundingClientRect(), k = r.width / 1080;
    function lineY(X) { return r.top + (716.5 * k - 0.3746 * (X - r.left)) / 0.9272; }
    var y0 = lineY(0), y1 = lineY(W), lower = bg.cloneNode(false);
    lower.style.animation = 'none';   // 写しで、出てくるときの動きをもう一度動かさない
    bg.style.clipPath = bg.style.webkitClipPath = 'polygon(0 0,' + W + 'px 0,' + W + 'px ' + (y1 + 1) + 'px,0 ' + (y0 + 1) + 'px)';
    lower.style.clipPath = lower.style.webkitClipPath = 'polygon(0 ' + y0 + 'px,' + W + 'px ' + y1 + 'px,' + W + 'px ' + H + 'px,0 ' + H + 'px)';
    bg.parentNode.insertBefore(lower, bg.nextSibling);
    fly(bg, 1, dist, 40, 0.55);
    fly(lower, -1, dist, 40, 0.55);
  }
  function leave() {
    if (leaving) return;
    leaving = true;
    try { root.localStorage.setItem(KEY, today()); } catch (e) { /* 次も出るだけ */ }
    if (!reduce() && typeof box.animate === 'function') {
      try { scatter(); } catch (e) { /* 切り抜きの動きが使えないブラウザでは、薄くなって消えるだけ */ }
    }
    box.className += ' wl-out';
    var fill = box.querySelector('.wl-fill'), t = root.setTimeout(done, 3000);   // 動きの終わりが届かないときの保険（見本の4分の1の速さでも途中で切れない長さ）
    fill.addEventListener('animationend', function () { root.clearTimeout(t); done(); });
  }
  box.addEventListener('click', leave);
  box.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); leave(); }
  });
  }

  root.Welcome = { show: show };
  if (seen !== today() || /[?&]welcome(=|&|$)/.test(String(root.location.search || ''))) show();
})(this);
