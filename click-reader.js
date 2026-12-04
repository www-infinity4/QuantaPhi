/* Quant Click Reader: include on each participating site after its wallet bridge. */
(function (global) {
  'use strict';
  const KEY = 'quant-click-reader-pending-v1:';
  const LEGACY_KEY = 'quant-click-reader-pending-v1';
  const TRANSITION_KEY = 'quant-click-reader-transition-v1';
  const ENDPOINT = 'https://quanta-phi-ledger.marvaseater.workers.dev/v1/quants/events';
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim().slice(0, 180);
  const read = key => { try { return JSON.parse(localStorage.getItem(key) || '[]') } catch (_) { return [] } };
  const save = (key, items) => { try { localStorage.setItem(key, JSON.stringify(items.slice(-100))) } catch (_) {} };
  let busy = false, flushRequested = false, activeFlush = null, configuration = null;
  async function verifiedDevice() {
    const bridge = global.QuantaCloudConnection;
    if (typeof bridge?.resolveDeviceToken !== 'function') return null;
    const token = await bridge.resolveDeviceToken();
    if (!/^sq_[A-Za-z0-9_-]{32,}$/.test(token || '')) return null;
    const digest = await global.crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    const identity = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    return {token, key:KEY + identity};
  }
  function flush() {
    if (!configuration) return Promise.resolve();
    if (busy) { flushRequested = true; return activeFlush || Promise.resolve() }
    busy = true;
    const currentFlush = (async() => {
      try {
        const device = await verifiedDevice();
        if (!device) return;
        for (const event of read(device.key)) {
          try {
            const current = await verifiedDevice();
            if (!current || current.key !== device.key || current.token !== device.token) break;
            const response = await global.fetch(ENDPOINT, {
              method:'POST', headers:{authorization:'Bearer ' + device.token, 'content-type':'application/json'},
              body:JSON.stringify(event), cache:'no-store', credentials:'omit', redirect:'error'
            });
            if (!response.ok) break;
            save(device.key, read(device.key).filter(item => item.eventId !== event.eventId));
          } catch (_) { break }
        }
      } catch (_) {
      } finally {
        busy = false;
        if (flushRequested) { flushRequested = false; await flush() }
        if (activeFlush === currentFlush) activeFlush = null;
      }
    })();
    activeFlush = currentFlush;
    return currentFlush;
  }
  async function enqueue(event) {
    try {
      const device = await verifiedDevice();
      if (!device) return false;
      save(device.key, [...read(device.key), event]);
      void flush();
      return true;
    } catch (_) { return false }
  }
  function track(detail) {
    if (!configuration) return Promise.resolve(null);
    const context = configuration.getContext?.() || {};
    const event = {
      eventId: crypto.randomUUID(), site: clean(configuration.site || location.hostname),
      action: clean(detail.action), contentType: clean(detail.contentType), target: clean(detail.target),
      parentTopic: clean(detail.parentTopic || context.topic), targetTopic: clean(detail.targetTopic),
      parentQuantId: clean(detail.parentQuantId || context.quantId), quantId: clean(detail.quantId),
      tokenId: clean(detail.tokenId || context.tokenId), occurredAt: new Date().toISOString()
    };
    if (!event.action || !event.target) return Promise.resolve(null);
    return enqueue(event).then(() => event);
  }
  function click(event) {
    const target = event.target?.closest?.('a,button,[data-quant-action]');
    if (!target || target.closest('form,[data-no-quant-track]') || target.matches('[disabled]')) return;
    const label = clean(target.dataset.quantTarget || target.getAttribute('aria-label') || target.textContent);
    if (!label) return;
    const isIndex = Boolean(target.closest('#qYellowDataList'));
    const topic = clean(document.querySelector('#q')?.value);
    const detail = {action:isIndex?'data-index-click':'click',contentType:isIndex?'data-link':target.tagName.toLowerCase(),target:label,targetTopic:isIndex?label:''};
    if (isIndex && topic) {
      const fromQuantId = clean(configuration.getContext?.()?.quantId);
      const pending = {fromTopic:topic,toTopic:label,fromQuantId,eventId:crypto.randomUUID()};
      const href = target.href;
      try { sessionStorage.setItem(TRANSITION_KEY, JSON.stringify(pending)) } catch (_) {}
      const parentQuant = fromQuantId || configuration.waitForParentQuant?.(topic);
      if (href && parentQuant) {
        event.preventDefault();
        Promise.resolve(parentQuant).then(id => {
          if (!id) return;
          pending.fromQuantId = clean(id);
          try { sessionStorage.setItem(TRANSITION_KEY, JSON.stringify(pending)) } catch (_) {}
          return track({...detail,parentQuantId:id}).then(() => global.location.assign(href));
        }).catch(() => {});
        return;
      }
    }
    void track(detail);
  }
  function install(options) {
    if (configuration) return;
    configuration = options || {};
    try { localStorage.removeItem(LEGACY_KEY) } catch (_) {}
    document.addEventListener('click', click, true);
    global.addEventListener('focus', flush);
    document.addEventListener('starquest:ledger-connected', flush);
    document.addEventListener('starquest:auth-changed', flush);
    setInterval(flush, 15000);
    void flush();
  }
  global.QuantClickReader = Object.freeze({install,track,flush});
})(window);
