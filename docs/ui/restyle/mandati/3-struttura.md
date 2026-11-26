# Mandato 3 – Struttura della finestra principale

Leggi prima `docs/ui/restyle/brief-comune.md`. Commit di partenza: quello che contiene questo file sul ramo
`restyle` (con le fasi 1 e 2 integrate). Porta e2e: **4204**.

## Obiettivo

Ridisegnare la struttura della finestra principale: barra a pillola con marchio, percorso, ricerca e «+»; indice
numerato in una scheda di vetro a sinistra; colonna centrale riservata alla carta (fase 4) e scheda di dettaglio a
destra; fila delle schede delle sessioni. Il contenuto del dettaglio (fase 5) e la carta (fase 4) non si fanno qui:
qui si preparano gli spazi e si sposta quello che la struttura nuova sposta.

Tavole: `Portolano redesign.dc.html` → `2a Finestra principale` e `3b Carta a sistemi` (indice con tre livelli);
`Portolano schermate.dc.html` → `S1 Sessione SSH`, `S3 Validazione`, `S13 Sessione RDP` (fila delle schede e area
di lavoro su due colonne), `S8 Ricerca attiva` (ricerca nella barra).

## Da leggere

- handoff: «Finestra principale» (barra, corpo, indice), «Elementi ricorrenti» (scheda del menu, riga dell'indice,
  bottone primario), «Movimento» (ingressi, magnete, luce);
- DEC-051 punti 9, 10, 14; DEC-050 (semafori, menu «+», tastiera); DEC-035 (punti d'aggancio); DEC-048 (drag & drop);
- `docs/ui/restyle/PIANO.md` §7 (coppie del contrasto da risolvere qui; stato mai nel solo colore);
- il codice di `frontend/src/app/`, `frontend/src/features/tree/`, `frontend/src/state/workspace.ts` e i loro test;
  gli e2e `main-window*.spec.ts`, `tree.spec.ts` e i page object `keyboardPage.ts`, `mainWindowPage.ts`.

## File che puoi modificare

- `frontend/src/app/{MainWindow,Toolbar,WorkArea,SessionTab,workTabs,DocumentBanner}.*` e componenti nuovi in
  `frontend/src/app/` (percorso a briciole, colonne);
- `frontend/src/features/tree/*` (indice, ricerca, filtri, «+», piè del vault e strumenti);
- `frontend/src/components/{Tabs,TreeRow,VaultStatus,HighlightedText}.*`;
- `frontend/src/state/workspace.ts` solo se la visibilità della fila delle schede o la disposizione lo richiedono
  (niente cambi di comportamento: selezione, schede e sessioni restano quelle di oggi);
- `frontend/src/design/tokens.ts` (solo aggiunte di misura) e `frontend/src/design/contrastPairs.ts` (le coppie
  risolte passano fra le normali; coppie nuove);
- `crates/portolano-app/tauri.conf.json`: **solo** `trafficLightPosition`, se la barra nuova lo richiede;
- `frontend/src/gallery/sections/{TreeSection,NavigationSection}.tsx` e fixture della galleria;
- e2e: `main-window.spec.ts`, `main-window-keyboard.spec.ts`, `tree.spec.ts`, `keyboardPage.ts`,
  `mainWindowPage.ts`, e negli altri spec solo i selettori che dipendono dalla posizione di ricerca, «+»,
  «Connetti», Valida e Preferenze.

Non toccare: `features/details/*` (fase 5), `features/{sessions,validation,editor,import,preferences,dialogs,first-run}`,
i componenti di base della fase 1, `design/motion/*` (usa le primitive così come sono), Rust oltre a
`trafficLightPosition`.

## Cosa fare

1. **Finestra**: padding 18 px, colonna con gap 16 px, costellazione a tutto fondo.
2. **Barra** (DEC-051.10): pillola alta 52 px su `--color-surface`, padding `0 8px 0 92px` (i semafori stanno nel
   margine sinistro, centrati in verticale sulla barra: DEC-050.1; ricalcola `trafficLightPosition` e il test che
   lo controlla). Contiene: il marchio di oggi (`Logo`, lo ridisegna la fase 8; il nome resta il testo i18n di
   oggi), il percorso a briciole 13.5 px (documento, cartelle, nodo scelto; l'ultimo in grassetto; i nomi sono
   stringhe non fidate: stesso helper di oggi per i caratteri di controllo), il campo di ricerca largo 300 px
   allineato a destra (la ricerca di oggi, con lo stesso comportamento e lo stesso debounce) e il bottone tondo «+»
   primario magnetico con il menu di DEC-050.3. «Connetti» lascia la barra.
3. **Corpo**: griglia `206px minmax(0,1fr) 356px`, gap 18 px. Adattamento (DEC-051.9): sotto 1180 px la colonna
   destra scende a 320 px; sotto 1040 px la colonna centrale sparisce e resta il dettaglio.
4. **Indice** (206 px): scheda del menu (vetro, luce del cursore 26%), padding `16px 12px 14px`. In alto i filtri
   (Tutti, SSH, RDP, Credenziali, ★) come tag; sotto l'indice numerato (riga dell'indice del handoff: pillola
   `5px 12px`; numero `01` 11 px/700 accento in colonna da 18 px solo al primo livello, `aria-hidden`; primo
   livello Caprasimo 19 px; figli Figtree 13.5/600; terzo livello rientrato di 26 px; a destra conteggio o stato
   11.5 px neutral-200; hover anello interno 2 px accent-2; selezionata fondo neutral-700 e testo accent-200). In
   fondo il vault e, accanto, i due bottoni icona Valida e Preferenze (DEC-051.10). Tutto il comportamento
   dell'albero resta: tastiera di `useTreeKeyboard` (frecce, Home/End, →/←, Invio, ⌘↩, Alt+↑/↓, typeahead, menu
   contestuale), drag & drop con la linea di rilascio (ricalcola il rientro), conteggi, pallino del colore,
   evidenziazione delle lettere cercate, `role="tree"`.
5. **Contrasto**: sul selezionato e in hover i testi secondari e di stato usano colori che reggono AA (neutral-200
   o accent-200 sul selezionato); le coppie di `knownContrastDefects` così risolte diventano coppie normali; quelle
   che restano non risolte le motivi nel report. Lo stato non sta mai nel solo colore.
6. **Colonne centrale e destra**: la centrale è una regione vuota con nome accessibile, riservata alla carta (fase
   4: niente segnaposto disegnati). La destra è una scheda (raggio 32, cornice ad angolo, luce del cursore, padding
   `20px 22px 16px`) che contiene il `DetailPanel` di oggi così com'è e, in cima, «Connetti» primario grande a tutta
   larghezza con la freccia e il magnete (lo stesso `GuardedButton` di oggi, stesso comportamento e scorciatoia).
   Il resto del dettaglio lo ridisegna la fase 5. Documento vuoto: `EmptyDocument` di oggi nella colonna centrale.
7. **Schede** (DEC-051.14): la fila compare solo quando c'è almeno una sessione o la validazione; la prima è
   «dettaglio» (nome della selezione + «dettaglio», tavola S1). Con una sessione o la validazione davanti, l'area
   di lavoro occupa colonna centrale e destra insieme (S1, S3, S13); con «dettaglio» davanti tornano carta e
   scheda. Pillole come nelle tavole, con pallino di stato (accompagnato da testo per lo stato), «×» per chiudere.
   ⌘1…⌘9, ⌘W e i ruoli `tablist`/`tab`/`tabpanel` restano.
8. **Banner del documento** (modificato all'esterno, mancante): stessa funzione, aspetto Organic, fra barra e corpo.
9. **Movimento**: ingressi in sequenza per barra, indice e schede alla prima comparsa; magnete su «+» e «Connetti»;
   luce su indice e scheda di dettaglio. Con Fermo niente (la fase 2 lo garantisce: usa le primitive).
10. **Tastiera**: ordine di Tab nuovo e coerente col DOM (barra: ricerca, «+»; indice: filtri, albero come un solo
    stop, piè: vault, Valida, Preferenze; poi colonna destra: Connetti e il dettaglio); aggiorna `keyboardPage.ts`
    e lo spec della tastiera di conseguenza senza togliere controlli (focus visibile su ogni area).

## Stringhe

Il nome accessibile della regione della carta, quello del percorso a briciole e, se servono, quelli delle colonne
probabilmente non esistono: usa il testo esistente più vicino (per esempio «Posizione» dell'editor per il percorso)
ed elencali. Non aggiungere testi.

## Criteri di accettazione

- confronto con 2a, 3b (indice), S1, S3, S13: barra, griglia, indice, schede, colori e misure del handoff;
- comportamento invariato: tutti gli e2e esistenti passano, con soli cambi di selettori e di ordine di Tab
  motivati nel report;
- coppie del contrasto aggiornate, nessuna nuova sotto soglia;
- finestre a 1280, 1180, 1040 e 900 px di larghezza: screenshot e2e per ciascuna (nuovo test), niente sovrapposizioni;
- se tocchi `tauri.conf.json`: `cargo test --workspace` verde;
- tutti i gate del brief verdi, con l'output reale.
