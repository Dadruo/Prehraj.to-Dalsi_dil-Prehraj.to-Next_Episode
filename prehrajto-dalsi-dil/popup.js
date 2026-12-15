// Menu rozšíření: přepínače se ukládají do chrome.storage.sync,
// stránka Přehraj.to na změnu reaguje hned (content.js).
'use strict';

// Výchozí nastavení (stejné jako v content.js).
const DEFAULTS = { showPrev: true, showNext: true, showFilm: true, showFilmPrev: false, showLink: true, autoplay: false, keepFullscreen: true };

const inputs = document.querySelectorAll('input[data-key]');
const status = document.getElementById('status');

document.getElementById('version').textContent = 'verze ' + chrome.runtime.getManifest().version;

// Podvolby (data-requires) jsou zašedlé, když je nadřazená volba vypnutá.
function updateDependent() {
  document.querySelectorAll('[data-requires]').forEach((label) => {
    const parent = document.querySelector(`input[data-key="${label.dataset.requires}"]`);
    const off = !parent || !parent.checked;
    label.classList.toggle('disabled', off);
    label.querySelector('input').disabled = off;
  });
}

chrome.storage.sync.get(DEFAULTS, (values) => {
  inputs.forEach((input) => {
    input.checked = !!values[input.dataset.key];
    input.addEventListener('change', () => {
      updateDependent();
      chrome.storage.sync.set({ [input.dataset.key]: input.checked }, () => {
        if (chrome.runtime.lastError) {
          status.textContent = 'Nastavení se nepodařilo uložit: ' + chrome.runtime.lastError.message;
          status.classList.add('err');
        }
      });
    });
  });
  updateDependent();
});
