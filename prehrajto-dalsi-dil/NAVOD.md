# Přehraj.to – Další díl (rozšíření pro Chrome), verze 1.4.1

## Instalace
1. Rozbalte `prehrajto-dalsi-dil.zip` (vznikne složka `prehrajto-dalsi-dil`).
   Z GitHubu: zelené tlačítko **Code → Download ZIP**, rozbalit, uvnitř je složka `prehrajto-dalsi-dil`.
2. V Chromu otevřete adresu `chrome://extensions`.
3. Vpravo nahoře zapněte **Režim pro vývojáře**.
4. Klikněte na **Načíst rozbalené** a vyberte složku `prehrajto-dalsi-dil` (tu, ve které je `manifest.json`).
5. Obnovte stránku Přehraj.to (F5).
6. Doporučení: klikněte v liště Chromu na ikonu skládačky 🧩 a rozšíření si **připněte** (špendlík),
   ať máte menu po ruce.

**Aktualizace ze starší verze:** nejdřív starou verzi v `chrome://extensions` odstraňte
(tlačítko **Odstranit**), pak načtěte novou složku. U rozšíření musí být vidět verze **1.4.1**.

## Menu rozšíření
Klikněte na ikonu rozšíření v liště Chromu. Otevře se menu s přepínači:

| Přepínač | Výchozí | Co dělá |
|---|---|---|
| ◀ Předchozí díl | zapnuto | zobrazí/schová tlačítko Předchozí díl |
| Další díl ▶ | zapnuto | zobrazí/schová tlačítko Další díl |
| Další film ▶ | zapnuto | zobrazí/schová tlačítko Další film (u filmů) |
| ◀ Předchozí díl filmu | vypnuto | zobrazí/schová tlačítko Předchozí díl filmu (u filmů) |
| Odkaz na video ↗ | zapnuto | zobrazí/schová tlačítko Odkaz na video |
| Automaticky přehrát další díl | vypnuto | po skončení dílu přejde na další díl a sám ho spustí |
| Vrátit celou obrazovku | zapnuto | když jste se dívali na celé obrazovce, další díl se na ni vrátí (jde zapnout jen s automatickým přehráváním, jinak je zašedlé) |

Změny se projeví hned, bez obnovení stránky, a pamatují si se (i po restartu Chromu).

## Použití
Na stránce dílu seriálu jsou vpravo dole tlačítka **◀ Předchozí díl** a **Další díl ▶**,
pod nimi tlačítko **Odkaz na video ↗**. U filmů je místo nich tlačítko **Další film ▶**
(a když ho zapnete v menu, i **◀ Předchozí díl filmu**).
Na celé obrazovce jsou tlačítka schovaná, aby nepřekážela.

**Další díl ▶**
1. hledá další díl (`s01e07`, `01x07`),
2. když chybí (nikdo ho nenahrál), zkusí díl o jedna dál,
3. když série skončila, zkusí 1. a 2. díl další série,
4. když není nic, otevře vyhledávání s hláškou, že další díl na Přehraj.to není.

**◀ Předchozí díl**
1. hledá předchozí díl, případně ještě o jeden zpět,
2. u 1. dílu série najde poslední díl předchozí série,
3. u S01E01 ukáže hlášku, že jde o první díl.

**Další film ▶** (filmy o více dílech)
- Z názvu filmu pozná, kolikátý je to díl, a najde ten další:
  `Shrek` → `Shrek 2`, `Harry Potter a Relikvie smrti část 1` → `… část 2`,
  `Duna: Část druhá`, `Rocky II` → `Rocky 3 / Rocky III`, `Pán prstenů 2. díl`, `Kill Bill Vol. 2`.
- Film bez čísla bere jako 1. díl (`Shrek (2001)` → hledá `Shrek 2`).
- Vybere verzi ve stejném jazyce a od podobného uploadera.
- Když další díl není (nebo má úplně jiný název, např. `Toy Story 3` vs. `Příběh hraček 4`),
  otevře vyhledávání s hláškou.

**◀ Předchozí díl filmu** (zapíná se v menu, výchozí vypnuto)
- Funguje stejně jako Předchozí díl u seriálů, jen u filmů: `Shrek 2` → `Shrek`, `Rocky III` → `Rocky II`.
- 1. díl hledá i bez čísla (`Shrek 2` najde `Shrek (2001)`).
- U 1. dílu (nebo filmu bez čísla) ukáže hlášku, že předchozí díl neexistuje. Když předchozí díl
  na Přehraj.to není, ukáže hlášku a zůstane na stránce.

**Automatické přehrání dalšího dílu** (zapíná se v menu)
1. Když díl dohraje do konce, objeví se odpočet „Další díl (S01E03) se spustí za 5 s“
   s tlačítky **Přehrát hned** a **Zrušit**. Odpočet se zruší i tím, že video znovu pustíte.
2. Po odpočtu najde další díl (stejně jako tlačítko Další díl), přejde na něj a video sám spustí.
3. Funguje jen u dílů seriálů, ne u filmů. Krátká videa (reklamy pod 2 minuty) ignoruje.
4. Když Chrome nepovolí spustit video se zvukem (stává se, pokud jste na stránce ještě nic neklikli),
   spustí ho ztlumeně a ukáže tlačítko **🔊 Zapnout zvuk**.
5. **Celá obrazovka (nové ve 1.4):** když jste se na díl dívali na celé obrazovce, další díl se na ni
   vrátí sám: okno Chromu se přepne na celou obrazovku a přehrávač se roztáhne přes ni.
   Ukončíte ji klávesou **Esc** (okno se vrátí do původní velikosti). Okno se vrátí i tehdy,
   když odejdete jinam (tlačítko Zpět, jiný odkaz, zavření karty). Dívali-li jste se v okně,
   další díl zůstane v okně. Dá se vypnout v menu přepínačem **Vrátit celou obrazovku**.
   Technická poznámka: Chrome nedovolí stránce zapnout „pravou“ celou obrazovku přehrávače bez kliknutí,
   proto to rozšíření dělá přes celé okno. Vypadá to stejně, jen ovládací lišta přehrávače
   ukazuje ikonu „zapnout celou obrazovku“; kliknutí na ni přepne do pravé celé obrazovky a Esc ukončí obojí.

**Odkaz na video ↗** otevře v nové kartě přímý odkaz na soubor videa aktuálního dílu
(adresa z přehrávače, `src` prvku `<video>`). Je vidět u každého videa, i u filmů.

Z více nahraných verzí vybere tu, která se nejvíc podobá té aktuální (stejný jazyk CZ/SK, dabing, uploader).

Když Přehraj.to na pozadí nevrátí výsledky, rozšíření přejde na běžnou stránku vyhledávání
a pokračuje tam (nahoře je vidět „Hledám…“). Hláška „není“ vždy ukazuje, které dotazy
se zkoušely a kolik výsledků vrátily.

## Rozpoznávané zápisy dílů
Seriály: `S01E02`, `s1e2`, `S01 E02`, `S01.E02`, `01x02`, `1x2`, `S01E01E02` (bere poslední díl),
`Season 1 Episode 2`, `1. série 2. díl`, `série 1 díl 2`.

Filmy: `Název 2`, `Název II`, `Název část 2`, `Název Část druhá`, `Název Part 2`, `Název 2. díl`, `Název Vol. 2`.

## Nároky na počítač
Rozšíření nic nedělá na pozadí: žádné opakované kontroly ani časovače během přehrávání.
Při načtení stránky videa zabere asi 3 ms procesoru, během přehrávání 0 ms a v paměti asi 0,5 MB.
Hledání dalšího dílu běží jen po kliknutí na tlačítko (nebo po skončení dílu s automatickým přehráváním).
