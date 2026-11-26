# Restyle dell'interfaccia: piano

Piano del PM per il restyle descritto in `design_handoff_portolano_restyle/README.md` (d'ora in poi **handoff**). Il
prompt di lavoro è `design_handoff_portolano_restyle/PROMPT_CLAUDE_CODE.md`. Ramo: `restyle`, da `main` a `16e114d`.

Stato: **piano approvato il 2026-11-25; tutte le proposte del §6 accettate (DEC-051). Fase 1 in corso.** Regole
comuni dei mandati: `docs/ui/restyle/brief-comune.md`. Le stringhe del §5 restano da confermare: si portano
all'utente quando un mandato ne ha bisogno.

---

## 1. Punto di partenza (verificato il 2026-11-25 su `16e114d`)

| Controllo | Comando | Esito |
|---|---|---|
| TypeScript | `npm run typecheck` | verde |
| ESLint | `npm run lint` | verde, 0 avvisi |
| Prettier | `npm run format:check` | verde |
| Unitari | `npm test` | 104 file, 890 test superati |
| Build | `npm run build` | verde |
| Bindings | `npm run bindings:check` | verde |
| E2E | `npm run e2e` (WebKit, finto backend) | 137 test superati |
| Rust | `cargo fmt --all --check`, `cargo clippy --workspace --all-targets -- -D warnings` | verdi |
| Rust | `cargo test --workspace` | 1374 superati, 0 falliti, 2 ignorati |
| Smoke | `bash scripts/smoke.sh` | `SMOKE OK` |

Ambiente, da ripetere in ogni mandato:

- i comandi `npm` vanno lanciati in `frontend/` con **Node 22.23.2**:
  `export PATH="$HOME/.nvm/versions/node/v22.23.2/bin:$PATH"`. Con la v20 predefinita Vitest non avvia i worker;
- Rust: `export PATH="/opt/homebrew/opt/rustup/bin:$HOME/.cargo/bin:$PATH"`;
- lo smoke va lanciato con `bash`: con `sh` si ferma su un errore di sintassi e finisce con codice 0;
- e2e in parallelo fra worktree: `PORTOLANO_E2E_PORT=<porta libera> npm run e2e`;
- tavole di riferimento: `node ../docs/ui/restyle/tavole.mjs ../design_handoff_portolano_restyle/design <cartella>`
  da `frontend/` (serve la rete: le tavole caricano React e i font da CDN). Produce un PNG per `data-screen-label`.

Due inesattezze del handoff, da non ripetere nei mandati:

- le tavole sono 1210 × 756, ma la finestra degli e2e e dell'app è **1280 × 800**. Il confronto è di disposizione,
  misure e colori, non al pixel;
- il `.icns` esiste già (`crates/portolano-app/icons/icon.icns`): va rigenerato, non aggiunto.

---

## 2. Mappa tavole → codice

`FE` = `frontend/src`. Gli screenshot e2e finiscono in `frontend/e2e-screenshots/` (ignorata da git).

| Tavola | Codice di oggi | i18n | E2E e screenshot |
|---|---|---|---|
| Token, font | `FE/design/{tokens,global.css,fonts,contrast,contrastPairs,terminalTheme}.ts`, `package.json` | – | `main-window.spec` (font), `gallery.spec` (cifre tabellari), `gallery/*` |
| Componenti base | `FE/components/{Button,Tag,FilterChip,TextField,TextArea,Select,FormField,field,SegmentedControl,Toggle,ToggleRow,Card,GlassPanel,GroupHeader,Dialog,Toast,Tooltip}` | `components.ts` | `gallery/01…16`, `Panels.test` (`GroupHeader` = heading 3) |
| Movimento, preferenze | `FE/design/appearance.ts`, `FE/app/useAppearance.ts`, `FE/design/background/*`, `features/preferences/AppearanceSettings`, `crates/portolano-app/src/prefs.rs` (solo lettura) | `preferences.ts` | tutti gli e2e emulano `reducedMotion: reduce` |
| 2a Finestra principale | `FE/app/{MainWindow,Toolbar,WorkArea,SessionTab,workTabs,DocumentBanner}`, `features/tree/*`, `components/{TreeRow,VaultStatus,HighlightedText}`, `crates/portolano-app/tauri.conf.json` (`trafficLightPosition`) | `app.ts`, `tree.ts`, `components.ts` | `main-window.spec`, `main-window-keyboard.spec` + `keyboardPage.ts` (selettori CSS e ordine di Tab), `tree.spec` |
| Carta (2a, 3b, S7–S12) | **nuova**; dati da `features/tree/treeModel.ts`, `details/{route,credentialOrigin}.ts`, `ipc/queries.ts` | `details.ts`, legenda nuova | nessuno; il campione `FE/test/fakeBackendSample.ts` non ha 40 host in 5 sottocartelle |
| Dettaglio (2a, S7, S10–S12) | `features/details/*`, `components/{RouteChain,CredentialFacts,KeyValueGrid,CommandPreview}` | `details.ts` | `details.spec`, `delete.spec` |
| 2a Caricamento | solo `<p role="status">` in `App.tsx`; il backend **non espone avanzamento** | `app.ts` | – |
| 2a Editor, S6 | `features/editor/*`, `components/{SidePanel,Stepper,ColorPicker,IconPicker,TagInput,KeyValueEditor,SortableList}` | `editor.ts`, `components.ts` | `editor.spec`, `editor-window.spec` |
| S2 Import | `features/import/*` (oggi un `Dialog` da 560 px) | `import.ts` | `import.spec`, `import-flow.spec` |
| 2a Primo avvio, S9 | `features/first-run/{FirstRun,EmptyDocument}` | `firstRun.ts` | `first-run.spec` |
| S1, S13 Sessioni | `features/sessions/*`, `components/terminal/Terminal`, `components/Tabs` | `sessions.ts` | `sessions.spec`, `main-window.spec` (`ssh-session`) |
| S3 Validazione | `features/validation/*`, `components/{ValidationRow,SeverityMarker,StatusBadge}` | `validation.ts` | `validation.spec`, `validation-tab.spec` |
| S4 Preferenze | `features/preferences/*` (oggi un `Dialog` da 760 px) | `preferences.ts` | `preferences.spec`, `editor-window.spec` |
| S5 Dialoghi | `components/Dialog`, `features/dialogs/*`, `details/DeleteConfirm` | `dialogs.ts`, `details.ts` | `dialogs.spec`, `secrets.spec` |
| Logo e icona | `components/Logo`, `FE/design/appIcon.svg`, `crates/portolano-app/icons/*` | `components.ts` (`logo.wordmark`) | `Panels.test`, `main-window.spec` (primo svg della barra) |

I test unitari lavorano quasi tutti per ruolo e nome accessibile: reggono il restyle finché ruoli e nomi restano.
Vanno invece riscritti `contrastPairs.ts` e `tokens.test.ts`, i controlli dei font negli e2e, `keyboardPage.ts`
(se la barra cambia come nelle tavole) e `ColorPicker.test` (campioni nuovi).

---

## 3. Come si lavora

- **Un sotto-agente per mandato**, in un worktree proprio, con il brief comune (`docs/pm/brief-common-ui.md`, da
  aggiornare con le regole del handoff) più il mandato. Il PM integra nel ramo `restyle`.
- **Token in due tempi.** La fase 1 dà i valori nuovi ai nomi semantici di oggi e aggiunge quelli che mancano; i
  token vecchi spariscono solo nella fase 9, quando nessun CSS li usa più. Così l'app resta coerente fra una fase e
  l'altra.
- **Proprietà dei file**: dalla fase 3 in poi più mandati in parallelo, solo su file disgiunti (tabella §4). I file
  condivisi (`components/*`, `design/*`, `test/fakeBackend*.ts`, i page object degli e2e) hanno un solo proprietario
  per fase; chi ne ha bisogno lo chiede al PM.
- **Verifica di ogni consegna**:
  1. il PM legge il diff: confini del mandato, solo token, nessun comportamento toccato;
  2. il PM esegue tutti i controlli del §1;
  3. un **verificatore** diverso dall'autore confronta gli screenshot e2e con le tavole (script `tavole.mjs`) ed
     elenca le differenze per gravità; controlla anche tastiera, focus e nomi accessibili;
  4. le correzioni tornano allo stesso mandato; la fase si chiude senza difetti rilevanti;
  5. un commit per fase che dice cosa cambia e quale tavola realizza.
- Le decisioni prese durante il lavoro vanno in `docs/DECISIONS.md` (DEC-051 e seguenti).
- Le stringhe nuove le elenca il mandato; il PM le porta all'utente prima di aggiungerle.

---

## 4. Fasi

Le fasi 1 e 2 sono in sequenza e vanno chiuse prima delle altre.

### Fase 1 – Fondamenta

| Mandato | File | Accettazione |
|---|---|---|
| **1a Token e font** | `FE/design/{tokens.ts,global.css,fonts.ts,contrast*.ts,tokens.test.ts,terminalTheme.ts}`, `FE/main.tsx`, `package.json`/lock (font), `FE/gallery/sections/FoundationsSection.tsx`, e2e dei font | tema notte del handoff come valori dei token; rampe, raggi, spazi, ombre, curva comune, focus; Caprasimo e Figtree locali (`@fontsource`), nessuna richiesta di rete (CSP `font-src 'self'` senza violazioni); i `color-mix` precalcolati dove li legge il JS (`terminalTheme`, contrasto); test del contrasto riscritto sulle coppie nuove, tutte AA; icone a tratto 2.75 |
| **1b Componenti base** | `FE/components/{Button,Tag,FilterChip,TextField,TextArea,Select,FormField,field,SegmentedControl,Toggle,ToggleRow,Card,GlassPanel,GroupHeader,Dialog,Toast,Tooltip,Stepper}.*`, nuovi `CornerFrame` e `SectionLabel`, sezioni della galleria | misure del handoff («Elementi ricorrenti»); ruoli e nomi invariati; galleria con tutti gli stati; `npm test` ed e2e della galleria verdi |

### Fase 2 – Movimento

| Mandato | File | Accettazione |
|---|---|---|
| **2 Primitive e costellazione** | nuova `FE/design/motion/` (ingresso in sequenza, linea che si disegna, orbita, contatore, magnete, luce del cursore), `FE/design/appearance.ts`, `FE/app/useAppearance.ts`, `FE/design/background/*`, galleria | livello di movimento derivato da preferenze e sistema (tabella del handoff, come deciso al §6-B); il puntatore aggiorna il DOM o il canvas senza render di React (test che conta i render); costellazione estesa, non riscritta: colori notte, legame con il cursore, velocità per livello; con «Fermo» linee già disegnate e niente ingressi; prima misura delle prestazioni (§6-6) |

### Fase 3 – Struttura (dipende da §6-A)

| Mandato | File | Accettazione |
|---|---|---|
| **3 Finestra principale** | `FE/app/{MainWindow,Toolbar,WorkArea,SessionTab,workTabs}.*`, `FE/components/{Tabs,TreeRow,VaultStatus}.*`, `features/tree/*`, `tauri.conf.json` (solo `trafficLightPosition`), `e2e/{main-window,main-window-keyboard,tree}.spec.ts`, `keyboardPage.ts`, `mainWindowPage.ts` | barra a pillola 52 px con marchio, percorso, ricerca e «+»; semafori centrati (DEC-050.1); griglia 206 / carta / 356 con segnaposto per carta e dettaglio; indice numerato a scheda con filtri e vault; tutta la tastiera di oggi (frecce, typeahead, ⌘↩, Alt+↑/↓, menu contestuale, drag & drop); schede delle sessioni |

### Fase 4 – Carta a orbite (dipende da §6-2 e §6-7)

| Mandato | File | Accettazione |
|---|---|---|
| **4 Carta** | nuova `FE/features/map/` (funzione di disposizione pura con test, componente SVG, tastiera), `FE/test/fakeBackendSample.ts` (40 host in 5 sottocartelle), e2e nuovo `map.spec.ts` | caso semplice e a sistemi; rotta e credenziale; stati S7–S12 come proprietà del componente; nodi focalizzabili con nome accessibile, l'indice resta la navigazione completa; nessuna sovrapposizione di etichette con 1–60 elementi (test di proprietà); si adatta alla finestra |

### Fase 5, 6, 7 – in parallelo, file disgiunti (dopo la fase 4)

| Mandato | File | Accettazione |
|---|---|---|
| **5 Dettaglio** | `features/details/*`, `components/{RouteChain,CredentialFacts,KeyValueGrid,CommandPreview}.*`, `details.spec`, `delete.spec` | scheda 2a per SSH, RDP, cartella, credenziale, non supportato; «Mostra comando» come striscia S12; stati della carta collegati |
| **6 Editor e import** | `features/{editor,import}/*`, `components/{SidePanel,ColorPicker,IconPicker,TagInput,KeyValueEditor,SortableList}.*`, relativi e2e | pannello 580 px con cornice; passi 1 e 2; riga della catena tolta; import nel pannello a quattro passi; anteprima tratteggiata sulla carta |
| **7a Sessioni e validazione** | `features/{sessions,validation}/*`, `components/{terminal,ValidationRow,SeverityMarker,StatusBadge}`, relativi e2e | S1, S13, S3 con le linee problema → nodo |
| **7b Preferenze, dialoghi, avvio** | `features/{preferences,dialogs,first-run}/*`, `details/DeleteConfirm`, `FE/app/{App,useStartup}.*` (caricamento), relativi e2e | S4, S5, primo avvio, documento vuoto, caricamento (§6-5) |

### Fase 8 – Logo e icona

`components/Logo.*`, `FE/design/appIcon.svg`, `crates/portolano-app/icons/*`: marchio Rotta (normale e piccolo sotto i
32 px), PNG `@2x` rinominati, `.icns` rigenerato con `iconutil`, icone di Tauri; bundle controllato con
`scripts/check-bundle.sh`.

### Fase 9 – Chiusura

Token vecchi tolti; screenshot e2e rigenerati; controllo di accessibilità (tastiera, focus, nomi, contrasto);
prestazioni misurate nell'app vera; aggiornamento di `docs/SPEC-UI.md` §5.2, `docs/ui/inventario.md` (nota di
superamento), README (sezione dell'app), `docs/progress.md`; `npm run bundle` e verifica dall'utente sull'app
installata.

---

## 5. Stringhe

I testi delle tavole sono quasi tutti già in i18n (controllati: primo avvio, preferenze, validazione, import,
sessioni, dialoghi, dettaglio, ricerca). Mancano, da confermare:

- legenda della carta: «Rotta» esiste (`components.route.label`), mancano **«Credenziale ereditata»**,
  «Credenziale predefinita» come voce di legenda (oggi è un'etichetta dell'editor) e «Utilizzi» come voce di
  legenda (oggi è un titolo del dettaglio);
- **«1 risultato su 4»** al centro della carta in ricerca;
- i nomi delle sezioni numerate dove oggi non c'è un'intestazione (li elencano i mandati);
- il marchio: oggi `components.logo.wordmark` è «portolano» minuscolo, le tavole scrivono «Portolano»;
- S5 «Verrà salvata nel vault quando salvi il nodo…»: non trovata in i18n con queste parole; il mandato 7b verifica
  se è una riformulazione di un testo esistente.

---

## 6. Domande all'utente

Decisioni aperte del handoff (1–7) e conflitti con la documentazione (A–H). Ogni voce ha la proposta del PM.

- **1 Monospace**: IBM Plex Mono per terminale, comando e XML; host e utenti in Figtree 600.
- **2 Cartelle piatte grandi**: fino a 16 elementi l'orbita interna; oltre, la carta mostra solo il centro con il
  conteggio e un rimando all'indice, finché non c'è un disegno approvato.
- **3 Colori di stato**: connesso / nessun problema in salvia, avviso in terracotta, nota in neutro; resta un solo
  rosso per errori e azioni distruttive (la tinta di oggi, ricalcolata su AA). Via blu e ambra.
- **4 Colori dei nodi**: i sei campioni nuovi delle tavole; i colori salvati non si toccano e, se non sono fra i
  campioni, compaiono come «Personalizzato» (come oggi).
- **5 Caricamento**: il backend non dà avanzamento e la regola 1 vieta di toccarlo. Proposta: il contatore segue i
  passi reali del frontend (stato → documento → albero) e la schermata compare all'avvio e all'apertura di un
  documento solo se il caricamento dura più di ~300 ms; nessuna durata minima finta.
- **6 Prestazioni**: misura in fase 2 nell'app vera (`npm run tauri dev`) con una sonda dei frame solo in sviluppo;
  soglia 50 fps; se non regge, la sfocatura del menu si toglie per prima.
- **7 Finestre strette** (minima 900 × 560): sotto 1180 px la scheda di dettaglio scende a 320 px; sotto 1040 px
  la carta sparisce e il centro mostra il dettaglio.
- **A DEC-050 (barra e albero, tua decisione di ieri)**: le tavole rimettono ricerca e «+» nella barra, spostano
  «Connetti» nella scheda di dettaglio e non disegnano Valida e Preferenze. Proposta: seguire le tavole e tenere
  Valida e Preferenze come bottoni icona nel piè dell'indice, accanto al vault (DEC-050.3 in parte). Semafori e
  menu nativo restano come DEC-050.1 e .4.
- **B Livelli di movimento**: oggi «Riduci movimento» fa dissolvenze da 120 ms (SPEC-UI §6 ambiguità 5) e «Sfondo
  ridotto» ferma la costellazione; il handoff vuole «Fermo» senza ingressi e la costellazione a velocità 0.4.
  «Sobrio» non ha una preferenza che lo attivi. Proposta: «Riduci movimento» e sistema → Fermo; altrimenti
  Scenografico; «Sobrio» non si implementa (aggiungerlo richiede una preferenza nuova nel backend).
- **C Font e dipendenze**: SPEC-UI §2.1 fissa Hanken Grotesk e Plex Mono. Proposta: aggiungere
  `@fontsource/caprasimo` e `@fontsource/figtree` (licenza OFL), togliere Hanken Grotesk.
- **D Preferenze e import**: oggi sono dialoghi; S4 disegna le preferenze come pagina con «Chiudi» nella barra, S2
  l'import nel pannello dell'editor, che copre barra e indice come in 2a Editor. Proposta: seguire le tavole; Esc e
  ⌘, si comportano come oggi.
- **E Documenti recenti**: il primo avvio di oggi li elenca, la tavola no. Proposta: tenerli in un elenco sotto il
  sottotitolo.
- **F Schede delle sessioni**: in 2a non ci sono schede, in S1/S3/S13 la prima è «dettaglio». Proposta: la fila di
  schede compare solo quando c'è almeno una sessione o la validazione.
- **G Contrasto**: l'interruttore spento delle tavole (neutral-600 su scheda) è a 2.3:1, sotto il 3:1 dei
  controlli (SPEC-UI §1.6). Proposta: binario neutral-500 (#a19786); il resto delle coppie usate passa AA.
- **H Fonte dell'aspetto**: DEC-027 («mock definitivo») e `inventario.md` §2–4 vengono superati dal handoff.
  Proposta: DEC-051 lo registra; l'inventario resta la fonte di testi e comportamento.

---

## 7. Punti passati alle fasi successive

- **Fase 1b**: commenti superati in `components/Bars.module.css:123` (Hanken Grotesk) e `components/Card.tsx:9`
  (raggi 14/12).
- **Fase 3**: le coppie sotto AA dei componenti di oggi (testo attenuato e colori di stato su selezione n700 e su
  hover, icona «non supportato») sono nel test del contrasto come difetti noti (`test.fails`): sul selezionato
  indice e schede usano n200 o accent-200; quando passano, le coppie vanno spostate fra quelle normali.
- **Fasi 3 e 7**: il rosso d'errore e la salvia si confondono per i deuteranopi (ΔE ≈ 1.7 in simulazione). Lo
  stato non deve mai stare nel solo colore: testo o icona accanto a pallini, bordi dei campi, toast (SPEC-UI §1.6).
- **Fase 6**: campioni dei nodi (`--color-swatch-*`), `ColorPicker.test` e nomi dei campioni (stringhe nuove).
- **Fase 9**: SPEC-UI cita ancora Hanken Grotesk (§2.1, §5.2, §6 ambiguità 22); campi a 13.5 px e 38 px contro i
  14 px e 36 px di Organic (token globali `--font-size-base`, `--size-control`); token senza uso da togliere
  (`--font-size-button*`, `--size-toggle-*`, `--width-dialog-small`).
- **Fasi 3–7**: `GroupHeader` senza `number` mostra il solo trattino: chi ridisegna una scheda passa i numeri; le
  `Card` piene dentro superfici dello stesso colore si distinguono poco, da rivedere quando si rifà la struttura.
- **Fasi 3–4 (dalla fase 2)**: `Orbit` offre solo 60/100/150 s, le tavole usano anche 70–130 s e un anello da 14 s
  attorno al nodo scelto: estendere l'API se serve; `DrawnLine` non disegna linee tratteggiate (il handoff le fa
  comparire con una dissolvenza di 600 ms); `--color-spotlight*` duplicano l'accento invece di derivarlo.
- **Stringhe approvate (DEC-051.18), da aggiungere dove servono**: legenda e «N risultato su M» → fase 4; marchio
  «Portolano» → fase 8; testo di «Riduci movimento» (DEC-051.17) → mandato 7b; didascalie della galleria → fase 9.
- **Luce del cursore**: contrasto al centro accettato come eccezione (DEC-051.16).
- **Da fare con l'utente**: misura delle prestazioni nell'app vera con `VITE_PORTOLANO_FPS=1 npm run tauri dev`.

## 8. Registro

| Fase | Stato | Note |
|---|---|---|
| 0 Ricognizione | fatta | controlli verdi (§1), mappa (§2), domande (§6) approvate: DEC-051 |
| 1a Token e font | fatta | merge `b18d997`; tre consegne (semafori su token nativi, coppie sotto AA tracciate con `test.fails`, galleria); verificatore: chiudibile; gate dell'autore e del PM verdi (911 unitari + 9 attesi falliti, 137 e2e) |
| 1b Componenti base | fatta | merge `1fc7788`; tre consegne (nome accessibile dei passi, quattro minori del verificatore); verificatore: chiudibile, nessun rilevante; gate del PM su `restyle` verdi (927 unitari + 9 attesi falliti, 137 e2e) |
| **Fase 1** | **chiusa** | |
| 2 Movimento | fatta | merge `603c5a3`; tre consegne (luce spenta con Fermo; magnete a riposo al cambio di livello, codice morto); verificatore: chiudibile, nessun rilevante; gate del PM su `restyle` verdi (993 unitari + 9 attesi falliti, 139 e2e); `perf:glass` 75 fps, nessun frame oltre 20 ms |
| **Fase 2** | **chiusa** | misura nell'app vera dell'utente (2026-11-26, WKWebView, struttura di fase 1): media 73.6 fps, 71 frame su 2695 oltre 20 ms (2.6%), peggiore 123 ms, contati dall'avvio (caricamento compreso). Soglia di 50 fps rispettata; si ripete a fine fase 4, con carta e orbite |
| 3 Struttura | fatta | merge `1797ad3`; due consegne (stati dell'indice interi, separatore da i18n, vault su una riga con gli strumenti sotto, ingressi solo alla prima comparsa, densità compatta); verificatore: chiudibile dopo il rilevante, corretto; gate del PM su `restyle` verdi (1012 unitari + 4 attesi falliti, 151 e2e; Rust: fmt, clippy, 1374 test). `trafficLightPosition` (34, 46) |
| **Fase 3** | **chiusa** | nomi accessibili «Carta» e «Percorso» in attesa dell'utente (oggi «Nodi del documento» e «Posizione») |
| 4, 7b, 8 | in corso | dopo la 3, in parallelo su file disgiunti (lucchetto degli e2e in `/private/tmp/claude-501/portolano-e2e.lock`). Riordino: il caricamento passa da 7b a 8, perché usa il marchio |
| 5, 6, 7a | ferme | dopo la 4 (usano gli stati della carta) |
| 9 | ferma | in fondo |
