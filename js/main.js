/**
 * Melon Flap: Cloud Hop — Entry Bootstrap
 * Automatically mounts all game containers on DOM ready.
 */
(function (global) {
  'use strict';

  function boot() {
    if (global.MelonFlap && typeof global.MelonFlap.mountAll === 'function') {
      global.MelonFlap.mountAll();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
