(function () {
  // Toque duplo não dá zoom; campos com 16px não disparam o zoom do iPhone ao focar
  var s = document.createElement('style');
  s.textContent =
    'html,body{touch-action:manipulation;-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
    'input,select,textarea{font-size:16px!important}';
  document.head.appendChild(s);

  // Pinça com dois dedos (o Safari do iPhone ignora user-scalable=no)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) {
    document.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener('touchmove', function (e) {
    if (e.touches.length > 1) e.preventDefault();
  }, { passive: false });
})();
