(function(){
  const timers = new WeakMap();

  function fallbackCopy(text){
    const area = document.createElement('textarea');
    const previousFocus = document.activeElement;
    area.value = text;
    area.setAttribute('readonly','');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    document.body.appendChild(area);
    area.select();
    try { return document.execCommand('copy') === true; }
    catch (_) { return false; }
    finally {
      area.remove();
      if (previousFocus && document.contains(previousFocus)) {
        previousFocus.focus({preventScroll:true});
      }
    }
  }

  function feedback(button, label, original, copied){
    const previousTimer = timers.get(button);
    if (previousTimer) clearTimeout(previousTimer);
    button.classList.toggle('is-copied', copied);
    button.classList.toggle('is-copy-failed', !copied);
    if (label) label.textContent = copied ? 'Copied' : 'Copy failed';
    timers.set(button, setTimeout(function(){
      button.classList.remove('is-copied','is-copy-failed');
      if (label) label.textContent = original;
    }, 1800));
  }

  document.addEventListener('click', function(event){
    const button = event.target.closest?.('[data-pa-copy]');
    if (!button) return;
    const label = button.querySelector('.pa-copy-label');
    const original = button.dataset.originalCopyLabel || (label ? label.textContent : 'Copy');
    button.dataset.originalCopyLabel = original;
    const source = document.getElementById(button.getAttribute('data-pa-copy'));
    const done = (copied) => feedback(button, label, original, copied);
    if (!source) { done(false); return; }
    const value = source.textContent || '';
    const tryFallback = () => done(fallbackCopy(value));
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        Promise.resolve(navigator.clipboard.writeText(value)).then(() => done(true), tryFallback);
      } else {
        tryFallback();
      }
    } catch (_) {
      tryFallback();
    }
  });
})();
