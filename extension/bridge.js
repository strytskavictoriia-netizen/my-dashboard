// Місток між сторінкою дешборду і розширенням.
// Працює тільки на сторінках дешборду (localhost:5173 і сайт на GitHub Pages) і передає лише команди «прочитати дані».
const ORIGIN = location.origin;
window.addEventListener('message', e => {
  if (e.source !== window || !e.data || e.data.__mydash !== 'req') return;
  const { id, msg } = e.data;
  try {
    chrome.runtime.sendMessage(msg, resp => {
      const err = chrome.runtime.lastError;
      window.postMessage({ __mydash: 'res', id, resp: resp || { ok: false, error: err ? err.message : 'NO_RESPONSE' } }, ORIGIN);
    });
  } catch (err) {
    window.postMessage({ __mydash: 'res', id, resp: { ok: false, error: 'EXT_RELOADED' } }, ORIGIN);
  }
});
window.postMessage({ __mydash: 'hello', version: chrome.runtime.getManifest().version }, ORIGIN);
