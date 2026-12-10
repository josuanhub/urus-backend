(() => {
  'use strict';
  const script = document.currentScript;
  const key = script?.dataset.key;
  if (!key || navigator.globalPrivacyControl === true) return;

  const endpoint = new URL('/v1/os-brain/reveal/track', script.src);
  const prefix = 'urus-reveal:' + key + ':';
  const page = location.pathname;
  const eventKey = prefix + 'page:' + page;
  let session;
  let storage;
  try {
    storage = window.sessionStorage;
    if (storage.getItem(eventKey)) return;
    session = storage.getItem(prefix + 'session');
    if (!session) {
      session = crypto.randomUUID();
      storage.setItem(prefix + 'session', session);
    }
    storage.setItem(eventKey, '1');
  } catch {
    storage = null;
    session ||= crypto.randomUUID();
  }

  fetch(endpoint, {
    method: 'POST',
    credentials: 'omit',
    keepalive: true,
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    referrerPolicy: 'no-referrer',
    body: JSON.stringify({ api_key: key, session_id: session, page_url: location.origin + page })
  }).then(response => {
    if (!response.ok) storage?.removeItem(eventKey);
  }).catch(() => storage?.removeItem(eventKey));
})();
