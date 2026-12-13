// Menu rozšíření: přepínače se ukládají do chrome.storage.sync,
// stránka Přehraj.to na změnu reaguje hned (content.js).
'use strict';

// Výchozí nastavení (stejné jako v content.js).
const DEFAULTS = { showPrev: true, showNext: true, showFilm: true, showLink: true, autoplay: false, keepFullscreen: true };

const inputs = document.querySelectorAll('input[data-key]');
const status = document.getElementById('status');

document.getElementById('version').textContent = 'verze ' + chrome.runtime.getManifest().version;

chrome.storage.sync.get(DEFAULTS, (values) => {
  inputs.forEach((input) => {
    input.checked = !!values[input.dataset.key];
    input.addEventListener('change', () => {
      chrome.storage.sync.set({ [input.dataset.key]: input.checked }, () => {
        if (chrome.runtime.lastError) {
          status.textContent = 'Nastavení se nepodařilo uložit: ' + chrome.runtime.lastError.message;
          status.classList.add('err');
        }
      });
    });
  });
});
