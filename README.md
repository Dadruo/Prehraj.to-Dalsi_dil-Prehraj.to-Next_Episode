<div align="center">

<img src="prehrajto-dalsi-dil/icons/icon128.png" width="96" alt="ikona">

# Přehraj.to – Další díl

**Prehraj.to Next Episode** · Chrome extension · v1.5.0

[🇨🇿 Česky](#-česky) · [🇬🇧 English](#-english)

</div>

---

## 🇨🇿 Česky

Rozšíření do Chromu, které na **Přehraj.to** přidá tlačítka **◀ Předchozí díl**, **Další díl ▶**, **◀ Předchozí díl filmu**, **Další film ▶** a **Odkaz na video ↗**.
Další díl najde samo, i přes konec série, a vybere verzi ve stejném jazyce a dabingu.
Umí i **automaticky přehrát další díl**, když ten aktuální skončí. Vše se zapíná a vypíná v menu rozšíření.

### 📦 Instalace

1. Na GitHubu klikni na zelené tlačítko **Code → Download ZIP** a stažený soubor rozbal.
2. V Chromu otevři **`chrome://extensions`**.
3. Vpravo nahoře zapni **Režim pro vývojáře**.
4. Klikni na **Načíst rozbalené** a vyber složku **`prehrajto-dalsi-dil`** (tu, kde je `manifest.json`).
5. Obnov stránku Přehraj.to (**F5**).
6. Rozšíření si připni (ikona 🧩 v liště → špendlík), ať máš menu po ruce.

> 💡 **Aktualizace:** starou verzi nejdřív v `chrome://extensions` odstraň a pak načti novou složku.

### ✨ Co to umí

| Tlačítko | Co dělá |
|---|---|
| **Další díl ▶** | Najde další díl. Když chybí, zkusí o jeden dál. Na konci série skočí na 1. díl další série. |
| **◀ Předchozí díl** | Jde o díl zpět. U 1. dílu najde poslední díl předchozí série. |
| **Další film ▶** | U filmů o více dílech najde další díl: `Shrek` → `Shrek 2`, `… část 1` → `… část 2`, `Rocky II` → `Rocky III`. |
| **◀ Předchozí díl filmu** | U filmů o více dílech jde o díl zpět: `Shrek 2` → `Shrek`, `Rocky III` → `Rocky II`. Výchozí vypnuto, zapíná se v menu. |
| **Odkaz na video ↗** | Otevře v nové kartě přímý odkaz na soubor videa (funguje i u filmů). |

### ⚙️ Menu

Klikni na ikonu rozšíření v liště Chromu:

- **Přepínače tlačítek**: Předchozí díl, Další díl, Další film, Předchozí díl filmu (výchozí vypnuto), Odkaz na video. Změna se projeví hned.
- **Automaticky přehrát další díl** (výchozí vypnuto): po skončení dílu odpočet 5 s (**Přehrát hned** / **Zrušit**), pak přejde na další díl a sám ho spustí. Když Chrome nepovolí zvuk, spustí video ztlumeně s tlačítkem **🔊 Zapnout zvuk**.
- **Vrátit celou obrazovku** (výchozí zapnuto, jen s automatickým přehráváním): když ses díval na celé obrazovce, další díl se na ni vrátí. Ukončíš ji klávesou **Esc**.

- Z více nahraných verzí vybere tu nejpodobnější (jazyk CZ/SK, dabing, uploader).
- Na celé obrazovce jsou tlačítka schovaná.
- Nezatěžuje počítač: během přehrávání nic nepočítá (0 ms procesoru), v paměti zabere asi 0,5 MB.
- Když další díl neexistuje, ukáže hlášku, co všechno zkoušelo.

**Rozpoznávané zápisy:** `S01E02`, `s1e2`, `S01 E02`, `S01.E02`, `01x02`, `1x2`, `S01E01E02`, `Season 1 Episode 2`, `1. série 2. díl`, `série 1 díl 2`
**Filmy:** `Název 2`, `Název II`, `Název část 2`, `Název Část druhá`, `Název Part 2`, `Název 2. díl`, `Název Vol. 2`

Podrobný návod: [NAVOD.md](prehrajto-dalsi-dil/NAVOD.md)

---

## 🇬🇧 English

A Chrome extension that adds **◀ Previous episode**, **Next episode ▶**, **◀ Previous movie**, **Next movie ▶** and **Video link ↗** buttons to **Prehraj.to**.
It finds the next episode on its own, even across seasons, and picks the upload with the same language and dubbing.
It can also **autoplay the next episode** when the current one ends. Everything is switched on and off in the extension menu.

### 📦 Installation

1. On GitHub, click the green **Code → Download ZIP** button and unzip the file.
2. In Chrome, open **`chrome://extensions`**.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the **`prehrajto-dalsi-dil`** folder (the one containing `manifest.json`).
5. Reload the Prehraj.to page (**F5**).
6. Pin the extension (🧩 icon in the toolbar → pin) to keep the menu at hand.

> 💡 **Updating:** remove the old version in `chrome://extensions` first, then load the new folder.

### ✨ Features

| Button | What it does |
|---|---|
| **Next episode ▶** | Finds the next episode. If it's missing, tries one further. At the end of a season, jumps to episode 1 of the next season. |
| **◀ Previous episode** | Goes one episode back. From episode 1, finds the last episode of the previous season. |
| **Next movie ▶** | For multi-part movies, finds the next part: `Shrek` → `Shrek 2`, `… part 1` → `… part 2`, `Rocky II` → `Rocky III`. |
| **◀ Previous movie** | For multi-part movies, goes one part back: `Shrek 2` → `Shrek`, `Rocky III` → `Rocky II`. Off by default, turn it on in the menu. |
| **Video link ↗** | Opens the direct video file link in a new tab (works for movies too). |

### ⚙️ Menu

Click the extension icon in the Chrome toolbar:

- **Button toggles**: Previous episode, Next episode, Next movie, Previous movie (off by default), Video link. Changes apply instantly.
- **Autoplay next episode** (off by default): when an episode ends, a 5 s countdown (**Play now** / **Cancel**), then it opens the next episode and starts it. If Chrome blocks sound, it starts muted with an **🔊 Unmute** button.
- **Restore fullscreen** (on by default): if you were watching fullscreen, the next episode goes fullscreen again. Press **Esc** to leave.

- Picks the most similar upload (CZ/SK language, dubbing, uploader).
- Buttons are hidden in fullscreen.
- If there's no next episode, it shows a message listing what it tried.

**Recognized formats:** `S01E02`, `s1e2`, `S01 E02`, `S01.E02`, `01x02`, `1x2`, `S01E01E02`, `Season 1 Episode 2`, `1. série 2. díl`, `série 1 díl 2`
**Movies:** `Title 2`, `Title II`, `Title část 2`, `Title Část druhá`, `Title Part 2`, `Title 2. díl`, `Title Vol. 2`
