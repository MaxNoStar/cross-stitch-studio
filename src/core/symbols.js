/* Chart symbols — chosen to be distinct when printed in black & white */
window.CS = window.CS || {};
(function () {
  CS.SYMBOLS = ('●■▲◆★♥♣♠✚✖○□△◇☆♡▼◀▶◐◑◒◓⬟⬢✿❀☀☁☂☾♪♫⚑✱✳✶✷✸✦✧' +
    'ABCDEFGHJKLMNPQRSTUVWXYZ' + 'abdefghkmnpqrstuwyz' + '23456789' + '#%&@$+=?!<>{}').split('');
  // Array.from to correctly split any surrogate pairs
  CS.SYMBOLS = Array.from(CS.SYMBOLS.join(''));
  CS.symbolFor = function (ci) { return CS.SYMBOLS[(ci - 1) % CS.SYMBOLS.length]; };
})();
