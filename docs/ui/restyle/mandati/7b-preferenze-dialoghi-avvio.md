# Mandato 7b – Preferenze, dialoghi, primo avvio

Leggi prima `docs/ui/restyle/brief-comune.md`. Commit di partenza: quello che contiene questo file sul ramo
`restyle` (fasi 1–3 integrate). Porta e2e: **4207**. Lavorano in parallelo altri mandati su file disgiunti: rispetta
il lucchetto degli e2e descritto in fondo.

## Obiettivo

Ridisegnare le preferenze come pagina, i dialoghi, il primo avvio e il documento vuoto.

Tavole: `Portolano schermate.dc.html` → `S4 Preferenze`, `S5 Dialoghi`, `S9 Documento vuoto` (solo la parte fuori
dalla carta); `Portolano redesign.dc.html` → `2a Primo avvio`.

## Da leggere

- handoff: «Primo avvio», tabella «Le altre» (S4, S5), «Elementi ricorrenti», «Movimento»;
- DEC-051 punti 11, 12 (preferenze come pagina), 13 (documenti recenti), 17 (testo di «Riduci movimento»);
- il codice e i test di `frontend/src/features/{preferences,dialogs,first-run}/`, `frontend/src/features/details/DeleteConfirm.tsx`,
  `frontend/src/app/{MainWindow,Toolbar,FeatureHost}.tsx` e gli e2e `preferences.spec.ts`, `dialogs.spec.ts`,
  `secrets.spec.ts`, `first-run.spec.ts`, `editor-window.spec.ts` (parti su preferenze e dialoghi).

## File che puoi modificare

- `frontend/src/features/{preferences,dialogs,first-run}/**`, `frontend/src/features/details/DeleteConfirm.*`;
- in `frontend/src/app/`: `MainWindow.*`, `Toolbar.*`, `FeatureHost.*`, solo per mostrare le preferenze come pagina
  (titolo «Preferenze» nel percorso della barra e «Chiudi» al posto di ricerca e «+», come S4). **Non** `WorkArea`
  né il componente delle colonne (sono della fase 4), né `App.tsx`/`useStartup.ts` (fase 8);
- `frontend/src/i18n/preferences.ts` e `frontend/src/i18n/gallery.ts`: **solo** il testo d'aiuto di «Riduci
  movimento» di DEC-051.17;
- `frontend/src/design/tokens.ts` (solo aggiunte) e `contrastPairs.ts` (coppie nuove);
- e2e: gli spec citati sopra e i loro page object, solo per selettori e screenshot; la galleria per queste schermate.

## Cosa fare

1. **Preferenze (S4)**: pagina nella finestra al posto di indice e colonne, titolo «Preferenze» Caprasimo grande con
   il sottotitolo di oggi, una scheda a due colonne con le sei sezioni numerate nell'ordine del codice (Documento,
   Vault, Terminale esterno, Programma SSH, RDP, Aspetto) con `GroupHeader` numerato; nella barra «Chiudi». Le voci,
   la validazione del backend, l'applicazione immediata, ⌘, ed Esc si comportano come oggi; il focus entra nella
   pagina all'apertura e torna dove era alla chiusura. Testo d'aiuto di «Riduci movimento» come DEC-051.17.
2. **Dialoghi (S5)**: sblocco del vault, password di un nodo, eliminazione, e gli altri dialoghi delle stesse
   feature (creazione del vault, credenziali all'avvio, selettori), con il `Dialog` della fase 1 (350 px dove la
   tavola lo dice, cornice ad angolo, titolo Caprasimo, secondario a sinistra e predefinito a destra). Il dialogo di
   sblocco oggi usa un contenitore suo per i bottoni: allinealo al `Dialog`. Focus, Esc, Invio (= Annulla nella
   conferma d'eliminazione) invariati.
3. **Primo avvio (2a)**: marchio al centro di due orbite (usa il `Logo` così com'è: la fase 8 lo ridisegna senza
   cambiarne l'API), titolo e sottotitolo in basso a sinistra, le due scelte come schede posate sulle orbite e unite
   al centro da una linea (accento per «Crea un nuovo documento», salvia per «Apri un documento esistente»), schede
   magnetiche. I **documenti recenti** restano in un elenco sotto il sottotitolo (DEC-051.13), con lo stesso
   comportamento.
4. **Documento vuoto (S9)**: il testo e le azioni di `EmptyDocument` con l'aspetto di S9; la parte disegnata sulla
   carta (orbite vuote e segnaposto) è della fase 4.
5. **Movimento**: ingressi in sequenza, linee che si disegnano, orbite; niente con Fermo.

## Lucchetto degli e2e

Più mandati girano in parallelo sulla stessa macchina. Prima di `npm run e2e` prendi il lucchetto
`mkdir /private/tmp/claude-501/portolano-e2e.lock` (se esiste già, aspetta e riprova ogni 30 s, al massimo 20
minuti); rilascialo con `rmdir` appena finito, anche se gli e2e falliscono. Un timeout isolato di Vitest a 5 s in
test che non hai toccato va rieseguito e riportato.

## Criteri di accettazione

- confronto con S4, S5, 2a Primo avvio, S9;
- comportamento invariato: tutti gli e2e di preferenze, dialoghi, segreti e primo avvio passano con soli cambi di
  selettori motivati;
- tutti i gate del brief verdi, con l'output reale.
