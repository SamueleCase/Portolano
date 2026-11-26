# Mandato 8 – Logo, icona e caricamento

Leggi prima `docs/ui/restyle/brief-comune.md`. Commit di partenza: quello che contiene questo file sul ramo
`restyle` (fasi 1–3 integrate). Porta e2e: **4208**. Lavorano in parallelo altri mandati su file disgiunti: rispetta
il lucchetto degli e2e descritto in fondo.

## Obiettivo

Sostituire il marchio con «Rotta», rigenerare l'icona dell'app e aggiungere la schermata di caricamento.

Tavole: `Portolano logo.dc.html` (sezione 2: marchio rifinito), `Portolano redesign.dc.html` → `2a Caricamento`;
file in `design_handoff_portolano_restyle/design/logo/`.

## Da leggere

- handoff: «Logo e icona», «Caricamento», «Movimento» (contatore), «Stato»;
- DEC-051 punti 7 (quando compare il caricamento), 11, 18 (marchio «Portolano» con la maiuscola);
- `frontend/src/components/Logo.*` e i test che lo usano (`Panels.test.tsx`, `main-window.spec.ts`), `frontend/src/design/appIcon.svg`,
  `crates/portolano-app/icons/` e `bundle.icon` in `crates/portolano-app/tauri.conf.json`, `frontend/src/app/{App,useStartup}.*`
  e `useStartup.test.ts`, le primitive `ProgressCounter` e `TracedPath` di `frontend/src/design/motion/`.

## File che puoi modificare

- `frontend/src/components/Logo.*` (stessa API pubblica: le altre feature lo usano così com'è), `frontend/src/design/appIcon.svg`;
- `frontend/src/i18n/components.ts`: **solo** `logo.wordmark` → «Portolano» (DEC-051.18);
- `crates/portolano-app/icons/**` (file generati);
- `frontend/src/app/{App,useStartup}.*` e componenti nuovi in `frontend/src/app/` per il caricamento;
- `frontend/src/design/tokens.ts` (solo aggiunte), `contrastPairs.ts`;
- e2e: i controlli sul logo in `main-window.spec.ts`, un e2e nuovo per il caricamento; la galleria per il logo.

Non toccare: `tauri.conf.json` (salvo che i nomi dei file delle icone cambino: in quel caso solo `bundle.icon`),
`WorkArea`, `MainWindow`, `Toolbar`, feature.

## Cosa fare

1. **Marchio** su griglia 64: tracciato `M20 54V12h15a11 11 0 0 1 0 22H20`, nodi in (20,54) partenza nel colore del
   testo, (20,12), (46,23), (20,34) arrivo in accent-2, rotta in accento. Taglio piccolo sotto i 32 px (tratto 7.5 e
   nodi r 8.5 invece di 5.5 e 7). Il nome «Portolano» è testo in Caprasimo 18 accanto al marchio, non tracciato.
   `role="img"` e nome accessibile come oggi.
2. **Icona**: rinomina i PNG `…-2x.png` dell'iconset in `…@2x.png`, genera il `.icns` con `iconutil` e le altre
   icone di Tauri (`npx tauri icon` dal PNG 1024 o copia dei PNG nelle misure che `bundle.icon` elenca). Icona
   piatta, senza ombra, piastra arrotondata semplice. Aggiorna `appIcon.svg` (fonte) con `portolano-icon.svg`.
3. **Caricamento (2a)**: «Portolano» in alto a sinistra; marchio grande (400 px) a destra con la traccia della P in
   neutral-700 e il tratto accento che la percorre (`TracedPath`); in basso a sinistra il nome del file 14 px e il
   contatore Caprasimo 230 px (`ProgressCounter`). Regole di DEC-051.7: compare all'avvio e all'apertura di un
   documento solo se il caricamento dura più di ~300 ms; il valore segue i passi reali del frontend (stato →
   documento → albero), senza durate minime finte e senza nulla di nuovo dal backend. Con Fermo il contatore salta
   ai valori. Nome accessibile e `role="status"` come oggi («Apertura del documento…»).
4. **Verifica Rust**: dopo aver cambiato le icone, `cargo build -p portolano-app` e `cargo test -p portolano-app`
   verdi; elenca i file generati con le dimensioni.

## Lucchetto degli e2e

Più mandati girano in parallelo sulla stessa macchina. Prima di `npm run e2e` prendi il lucchetto
`mkdir /private/tmp/claude-501/portolano-e2e.lock` (se esiste già, aspetta e riprova ogni 30 s, al massimo 20
minuti); rilascialo con `rmdir` appena finito, anche se gli e2e falliscono. Un timeout isolato di Vitest a 5 s in
test che non hai toccato va rieseguito e riportato.

## Criteri di accettazione

- marchio identico agli SVG del handoff (confronto a 24, 32 e 400 px), taglio piccolo sotto i 32 px;
- `.icns` valido (`iconutil` lo rilegge) con tutte le misure dell'iconset;
- caricamento: test con un caricamento finto lento (compare, il contatore segue i passi) e veloce (non compare);
- tutti i gate del brief verdi, più i gate Rust del punto 4, con l'output reale.
