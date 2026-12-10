// 公開前に、運営が設定する値（Apps Script のウェブアプリURLと、このサイトのURL）
(function (root) {
  'use strict';
  root.CONFIG = {
    API_URL: 'https://script.google.com/macros/s/AKfycbwAWvYVMI89Gp_iqyP2CdD8IqbCI5gSPogqKH3PvHCicfeVxu5qLxwkb8TWBOyNYdtl9A/exec',
    SITE_URL: 'https://moa-pickleball.github.io/taikai',
    ORGANIZER: 'もあピックルボール',
    // エントリーページの見出しだけに使う大会名（メールなどはシートの大会名のまま。\u00a0 は INUYAMA と OPEN を別の行に割らない空白。2026-12-11）
    HERO_NAME: '東海地区交流大会 Vol.3 INUYAMA\u00a0OPEN'
  };
})(this);
