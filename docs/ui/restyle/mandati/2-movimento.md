# Mandato 2 – Movimento

Leggi prima `docs/ui/restyle/brief-comune.md`. Commit di partenza: quello che contiene questo file sul ramo
`restyle` (con 1a e 1b integrati). Porta e2e: **4203**.

## Obiettivo

Costruire le primitive di movimento del restyle, collegarle al livello di movimento derivato dalle preferenze
(DEC-051.11) ed estendere la costellazione (colori già fatti in 1a, velocità per livello, legame col cursore). Le
schermate le useranno dalla fase 3: qui si costruiscono, si provano e si mostrano nella galleria.

Riferimento: la classe in fondo a `Portolano redesign.dc.html` (metodi `start` e `pointer`, attributi
`data-in`, `data-magnet`, `data-draw` o simili: leggili nel markup) e `design_handoff_portolano_restyle/design/sky.js`.

## Da leggere

- handoff: «Movimento» (tutto, con la tabella dei tre livelli), «Elementi ricorrenti» (scheda con luce del cursore,
  scheda del menu, etichetta numerata), «Stato»;
- DEC-051 punti 8 e 11; DEC-028.6 (la costellazione si ferma senza focus e con la finestra nascosta: resta così);
- `frontend/src/design/{appearance.ts,tokens.ts}`, `frontend/src/design/background/*` e i loro test,
  `frontend/src/app/useAppearance.ts`, `frontend/src/gallery/GlassPerformance.tsx`, `frontend/e2e/glass-performance.spec.ts`.

## File che puoi modificare

- `frontend/src/design/{appearance.ts,tokens.ts,tokens.test.ts}` (token di durata, ritardo e movimento; gli altri
  token non si toccano);
- nuova cartella `frontend/src/design/motion/` (primitive, hook, test);
- `frontend/src/design/background/*` (estensione, non riscrittura);
- `frontend/src/app/useAppearance.ts`;
- in `frontend/src/components/`, solo per agganciare le primitive: `Button` (magnete, proprietà facoltativa),
  `Card` e `GlassPanel` (luce del cursore, proprietà facoltativa), `GroupHeader` (trattino che si disegna);
- `frontend/src/gallery/*` (una sezione «Movimento» con tutte le primitive e un selettore del livello solo nella
  galleria), `frontend/src/gallery/GlassPerformance.tsx`;
- `frontend/e2e/gallery*.spec.ts`, `frontend/e2e/glass-performance.spec.ts`, ed e2e nuovi per il movimento.

Non toccare: feature, `app/` (salvo `useAppearance.ts`), Rust, `ui_prefs` (nessuna preferenza nuova).

## Cosa fare

1. **Livello di movimento** (DEC-051.11): due livelli effettivi, «Scenografico» e «Fermo». Fermo quando «Riduci
   movimento» è attivo o il sistema chiede `prefers-reduced-motion`; altrimenti Scenografico. «Sobrio» non si
   implementa. Il livello è leggibile dal CSS (attributo sulla radice, come oggi `data-motion`) e dal JS senza
   render di React (uno store esterno o una funzione), e cambia subito quando cambiano preferenza o sistema.
2. **Token di movimento**: la curva comune `cubic-bezier(.2,.8,.2,1)`; ingresso 850 ms, 24 px, ritardo
   `250 ms + indice × 80 ms`; linea 1500 ms con ritardo `450 ms +` il proprio; ritorno del magnete 250 ms; orbite
   60–150 s. Con Fermo: nessun ingresso (gli elementi sono subito al loro posto), linee già disegnate, orbite
   ferme. `reducedMotionTokens` cambia di conseguenza (supera le dissolvenze da 120 ms di SPEC-UI §6 ambiguità 5):
   aggiorna `tokens.test.ts`. Le animazioni esistenti di dialoghi, toast, pannello laterale, select, menu e
   tooltip con Fermo non si muovono; verifica che nessun codice aspetti `transitionend`/`animationend`.
3. **Primitive** (in `design/motion/`, piccole, con test):
   - ingresso in sequenza (`opacity 0→1`, `translateY 24px→0`, indice passato da chi lo usa);
   - linea che si disegna (SVG, `stroke-dashoffset` dalla lunghezza a 0, ritardo proprio 0–1500 ms);
   - orbita (rotazione lineare continua, verso e durata per orbita);
   - contatore `000%`→`100%` che **segue un valore dato** (l'avanzamento reale lo fornirà la fase 7), cifre
     tabellari, con la P del marchio che si disegna in sincrono (il tracciato del marchio è nel handoff, «Logo e
     icona»: qui basta che la primitiva accetti un tracciato e una frazione);
   - magnete: entro 36 px dal bordo l'elemento si sposta di `(dx × 0.16, dy × 0.28)`, ritorno in 250 ms;
   - luce del cursore: il centro del `radial-gradient` del handoff segue il puntatore dentro la scheda (280 px,
     accento al 22%; scheda del menu al 26%), spenta fuori.
4. **Il puntatore non passa da React**: magnete, luce e costellazione ascoltano `pointermove` (un solo ascoltatore
   per finestra, passivo) e scrivono proprietà CSS o lo stato del canvas, con al massimo un aggiornamento per frame
   (`requestAnimationFrame`). Un test con il Profiler di React (o equivalente) dimostra zero render al movimento
   del puntatore. Con Fermo: niente magnete; la luce del cursore resta (non è movimento: decidi e motiva nel
   report se va spenta).
5. **Costellazione** (estensione di `background/`): velocità per «Sfondo animato» Acceso 1 / Ridotto 0.4 / Spento
   nascosta (oggi «Ridotto» è un disegno fermo: cambia, con i test); con Fermo un disegno fermo come oggi; legame
   col cursore come `sky.js` (punti entro 170 px, linea 1.4 px, opacità fino a 0.8), solo quando l'animazione
   gira. Restano: 30 fps, pausa senza focus o finestra nascosta, calma con dialoghi e sessioni.
6. **Aggancio ai componenti**: `Button` con magnete facoltativo (lo useranno i primari di Connetti, «+», Salva e le
   schede del primo avvio); `Card`/`GlassPanel` con luce facoltativa; il trattino di `GroupHeader` che si disegna
   all'ingresso. Ruoli, nomi e API esistenti invariati.
7. **Prestazioni** (DEC-051.8):
   - una sonda dei frame **solo in sviluppo** (esclusa dal build di produzione e dagli e2e), attivabile con una
     variabile d'ambiente di Vite al lancio (es. `VITE_PORTOLANO_FPS=1 npm run tauri dev`: nella finestra di Tauri
     l'URL non si cambia a mano), che mostra fps medi e frame lunghi in un angolo;
   - la pagina `GlassPerformance` (`?gallery=glass`) estesa al caso peggiore del restyle: costellazione col
     cursore, menu con sfocatura 10 px, tre orbite che girano, una scheda con luce, ingressi in sequenza;
   - `npm run perf:glass` misura quella pagina in Playwright WebKit e riporta i numeri (è un'approssimazione:
     la misura nell'app vera la fa il PM con l'utente).
8. **Galleria**: sezione «Movimento» con ogni primitiva e un selettore del livello (solo galleria); screenshot e2e
   con Fermo (come tutti gli e2e) più un e2e che con Scenografico controlla che ingressi, linea e orbita si
   muovano davvero (valori di stile in due istanti).

## Criteri di accettazione

- tabella del handoff rispettata per Scenografico e Fermo, verificabile nella galleria;
- zero render di React al movimento del puntatore (test);
- costellazione: test di `animator`/`constellation` aggiornati ai comportamenti nuovi, DEC-028.6 invariata;
- `npm run perf:glass` eseguito, numeri nel report;
- tutti i gate del brief verdi, e2e compresi, con l'output reale;
- nessun colore, durata o misura letterale fuori da `tokens.ts`; testi nuovi solo elencati (nella galleria usa i
  testi esistenti più vicini).

## Da restituire

Quanto chiede il brief, più: come si attiva la sonda dei frame nell'app vera (`npm run tauri dev` e URL o
scorciatoia), i numeri di `perf:glass`, l'elenco delle primitive con la loro API.
