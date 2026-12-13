/*
 * Přehraj.to – Další díl: pomocník pro celou obrazovku.
 * Stránka nesmí sama zapnout celou obrazovku (Chrome to bez kliknutí nedovolí),
 * rozšíření ale smí přepnout celé okno prohlížeče na celou obrazovku.
 * Před zapnutím si zapamatuje původní stav okna a při ukončení ho vrátí.
 */
'use strict';

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== 'pdd-window-fullscreen' || !sender.tab) return;
  const windowId = sender.tab.windowId;
  const key = 'pdd-prev-state-' + windowId;
  (async () => {
    const win = await chrome.windows.get(windowId);
    if (msg.on) {
      if (win.state !== 'fullscreen') {
        await chrome.storage.session.set({ [key]: win.state });
        await chrome.windows.update(windowId, { state: 'fullscreen' });
      }
    } else {
      const saved = (await chrome.storage.session.get(key))[key];
      // Okno vracíme jen tehdy, když celou obrazovku zapnulo rozšíření (ne F11).
      if (saved && win.state === 'fullscreen') {
        await chrome.windows.update(windowId, { state: saved === 'minimized' ? 'normal' : saved });
      }
      await chrome.storage.session.remove(key);
    }
    sendResponse({ ok: true });
  })().catch((e) => sendResponse({ ok: false, error: String(e && e.message) }));
  return true; // odpověď přijde asynchronně
});
