# Mandato 4 – Carta a orbite

Leggi prima `docs/ui/restyle/brief-comune.md`. Commit di partenza: quello che contiene questo file sul ramo
`restyle` (fasi 1–3 integrate). Porta e2e: **4205**. Lavorano in parallelo altri mandati su file disgiunti: rispetta
il lucchetto degli e2e descritto in fondo.

## Obiettivo

Costruire la carta a orbite nella colonna centrale della finestra principale: la cartella aperta al centro, i suoi
elementi in orbita, la rotta e la credenziale come linee, e gli stati che le altre fasi useranno. L'indice a sinistra
resta la navigazione completa: la carta è un modo in più, mai l'unico.

Tavole: `Portolano redesign.dc.html` → `2a Finestra principale` (caso semplice), `3b Carta a sistemi` (sottocartelle);
`Portolano schermate.dc.html` → `S7 Cartella selezionata`, `S8 Ricerca attiva`, `S9 Documento vuoto`,
`S10 Credenziale selezionata`, `S11 Nodo non supportato`, `S12 Mostra comando`. Le varianti 3a «Anelli» e 3c
«Elenco» **non** si implementano.

## Da leggere

- handoff: «La carta a orbite» (tutto, compresi «Altri stati» e «Requisiti che le tavole non mostrano»), «Movimento»;
- DEC-051 punti 4 (cartelle piatte oltre 16 elementi), 9 (finestre strette), 11 (movimento), 18 (stringhe approvate);
- la funzione `label` e i metodi `start`/`pointer` della classe in fondo a `Portolano redesign.dc.html`; gli attributi
  `data-orbit` (periodo in secondi, segno = verso) e `data-draw` nel markup delle tavole;
- `frontend/src/features/tree/{treeModel,useTreeIndex,rowLabel,useGoToNode}.ts`, `frontend/src/features/details/{route,credentialOrigin}.ts`,
  `frontend/src/ipc/queries.ts`, `frontend/src/state/workspace.ts` (selezione), le primitive di `frontend/src/design/motion/`
  (`Orbit`, `DrawnLine`, `entrance`), il finto backend in `frontend/src/test/fakeBackend*.ts`.

## File che puoi modificare

- nuova cartella `frontend/src/features/map/` (disposizione, componenti, tastiera, test);
- in `frontend/src/app/`: solo il punto in cui la regione della carta viene montata nella colonna centrale
  (`WorkArea.tsx` o il componente delle colonne creato dalla fase 3) e il suo CSS;
- `frontend/src/design/motion/orbit*` per estendere i periodi (le tavole usano 60–150 s e un anello da 14 s attorno
  al nodo scelto: PIANO §7) e, se serve, una linea tratteggiata che compare con una dissolvenza di 600 ms invece di
  disegnarsi; nessun altro cambio alle primitive;
- `frontend/src/design/tokens.ts` (solo aggiunte) e `contrastPairs.ts` (coppie nuove della carta);
- `frontend/src/i18n/`: **solo** le stringhe approvate in DEC-051.18 (legenda «Rotta» esiste già, «Credenziale
  ereditata», «Credenziale predefinita», «Utilizzi»; «N risultato su M» con singolare e plurale) e il nome «Carta»
  della regione se l'utente lo approva (il PM te lo dice; altrimenti lascia quello di oggi);
- `frontend/src/test/fakeBackend*.ts`: **aggiungi** un documento grande selezionabile (40 host in 5 sottocartelle,
  più una cartella piatta con oltre 16 elementi) senza cambiare il campione di oggi né i suoi conteggi;
- nuovi e2e `frontend/e2e/map*.spec.ts` (ed eventuale page object nuovo); la galleria (sezione nuova «Carta»).

Non toccare: `features/details/*` (fase 5), `features/tree/*` salvo la lettura, editor, import, validazione, sessioni.

## Cosa fare

1. **Disposizione** come funzione pura e testata (input: cartella aperta, figli, nodi collegati, dimensione del
   riquadro; output: posizioni, raggi, etichette): orbita interna r 125 per gli elementi della cartella (nodi r 11),
   esterna r 220 per fratelli e nodi collegati (credenziali, jump host); centro r 50 con nome Caprasimo 20 e
   conteggio 11.5. Caso a sistemi (3b): orbita principale r 215, un sistema per sottocartella posato sull'orbita,
   aperto (diametro 184, nodi 14 con nome, scelto 30) quello del nodo scelto, chiusi gli altri (78–98 in proporzione,
   nodi 10 senza nome). Cartella piatta oltre 16 elementi diretti: solo il centro col conteggio e un rimando
   all'indice (DEC-051.4). Etichette fuori dal cerchio, allineate dal lato verso cui puntano (funzione `label`
   della tavola), **senza sovrapposizioni** per 1–60 elementi (test di proprietà). Le misure si scalano sul
   riquadro reale della colonna (che cambia con la finestra).
2. **Rotte e linee**: rotta accento 3.5 px da «tu» attraverso i jump host fino al nodo scelto; credenziale ereditata
   accent-2 3.5 px dalla credenziale al nodo (non nella vista a sistemi). Si disegnano con `DrawnLine`.
3. **Selezione**: nodo scelto r 19 pieno accento, alone r 30 a 2.5 px accento al 45%, nome Caprasimo 19. Colori dei
   nodi: SSH accent-2, RDP accent-300, credenziale neutral-200; colore personalizzato del nodo dove l'indice lo
   mostra. La carta segue la selezione dell'indice (stesso stato, nessun doppione) e un clic su un nodo la cambia.
4. **Orbite**: punteggiate (2.5 px neutral-600, `dasharray` `1 10` e `1 13`, estremi tondi), ruotano in versi
   opposti con `Orbit`. I nodi non si spostano con la rotazione (restano cliccabili e leggibili): ruotano i
   tratteggi, come nelle tavole.
5. **Stati** (proprietà del componente, così le fasi 5–7 li usano senza riscriverlo): cartella selezionata (S7:
   alone sul centro e linea salvia dalla credenziale predefinita); ricerca (S8: i nodi che non corrispondono al 28%,
   al centro «N risultato su M»; la ricerca è quella della barra); documento vuoto (S9: orbite vuote e segnaposto
   tratteggiato «+», che apre lo stesso menu «+» della barra o non è interattivo: scegli e motiva); credenziale
   selezionata (S10: linee salvia verso chi la usa, gli altri al 40%); nodo non supportato (S11: fuori dalle orbite,
   cerchio tratteggiato); uno spazio sotto la carta per la striscia del comando (S12: la riempie la fase 5); nodi
   o linee aggiuntivi tratteggiati (anteprima dell'editor e dell'import, fasi 6; linee problema → nodo, fase 7a).
6. **Legenda** in basso a sinistra con le voci che servono allo stato corrente.
7. **Accessibilità**: i nodi sono raggiungibili da tastiera (un solo stop di Tab per la carta, frecce per muoversi
   fra i nodi, Invio per selezionare), con nome accessibile come le righe dell'indice (`rowLabel`); la regione ha un
   nome; la carta decorativa (orbite, linee) è nascosta ai lettori di schermo; focus visibile su ogni nodo.
8. **Movimento**: ingressi in sequenza dei nodi, linee che si disegnano, orbite che girano; con Fermo tutto fermo e
   già disegnato (primitive della fase 2).
9. **Finestra**: la carta riempie la colonna centrale e si adatta; sotto 1040 px è nascosta (fase 3).

## Lucchetto degli e2e

Più mandati girano in parallelo sulla stessa macchina. Prima di `npm run e2e` prendi il lucchetto
`mkdir /private/tmp/claude-501/portolano-e2e.lock` (se esiste già, aspetta e riprova ogni 30 s, al massimo 20
minuti); rilascialo con `rmdir` appena finito, anche se gli e2e falliscono. Un timeout isolato di Vitest a 5 s in
test che non hai toccato va rieseguito e riportato.

## Criteri di accettazione

- confronto con 2a, 3b, S7–S12 (dati del campione di oggi e del documento grande);
- test della disposizione: posizioni stabili, nessuna sovrapposizione di etichette con 1–60 elementi, cartella
  piatta oltre 16;
- e2e: clic su un nodo seleziona come l'indice; tastiera sulla carta; ricerca che attenua; documento grande in 3b;
  screenshot di ogni stato; carta nascosta sotto 1040 px;
- nessun render di React al movimento del puntatore (la carta non ascolta il puntatore);
- tutti i gate del brief verdi, con l'output reale.
