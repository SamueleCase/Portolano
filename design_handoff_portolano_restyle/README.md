# Handoff: restyle di Portolano

## In breve

Restyle completo dell'interfaccia di Portolano (gestore di connessioni SSH e RDP per macOS). Il comportamento dell'app non cambia: cambiano aspetto, struttura della finestra principale e movimento.

Tre idee reggono tutto il lavoro:

1. **Linguaggio visivo Organic** al posto del tema attuale: fondo scuro caldo, terracotta e salvia, titoli in Caprasimo, testo in Figtree, forme molto arrotondate.
2. **La carta a orbite**: la cartella aperta non è più solo una riga dell'albero. È una carta al centro della finestra, con gli elementi in orbita; la rotta (tu → jump host → host) e l'ereditarietà delle credenziali si leggono come linee.
3. **Movimento scenografico**: contatore di caricamento, linee che si disegnano, cornici ad angolo, etichette numerate, orbite che ruotano, ingressi in sequenza, cursore che attira i bottoni e accende schede e costellazione. Tutto si spegne con «Riduci movimento».

Resta di Portolano: lo sfondo a costellazione, l'albero a sinistra (ora indice numerato), i testi, i flussi.

## Cosa sono questi file

I file in `design/` sono **riferimenti di design in HTML**: mostrano aspetto e movimento voluti. Non sono codice da copiare nell'app. Il lavoro è **ricreare questi design nel frontend esistente di Portolano** (React, TypeScript, CSS module, token in `frontend/src/design/tokens.ts`), con i suoi componenti e le sue convenzioni.

Per aprirli serve tenere insieme tutta la cartella `design/` (i `.dc.html` caricano `support.js`, `sky.js`, `_ds/` e `logo/`) e servirla con un server statico locale.

Ogni valore (misure, colori, raggi, tempi) è scritto in linea nel markup. Ogni tavola ha un attributo `data-screen-label` con il nome usato in questo documento: cercalo nel file per trovare la tavola.

## Fedeltà

**Alta fedeltà.** Colori, caratteri, spaziature e movimenti sono quelli finali. Le tavole sono disegnate a **1210 × 756 px** (la finestra degli screenshot e2e attuali) e sono statiche: l'app vera deve adattarsi a finestre più grandi e più piccole, cosa che le tavole non mostrano.

## Direzione approvata

| Cosa | Scelta | Dove |
| --- | --- | --- |
| Tema | **2a** «Notte + caricamento a rotta» | `Portolano redesign.dc.html`, sezione 2 |
| Carta con molti elementi | **3b** «Sistemi» | `Portolano redesign.dc.html`, sezione 3 |
| Menu di sinistra | scheda semitrasparente che si accende con il cursore | tutte le tavole da 2a in poi |
| Logo | **Rotta** (1a del file logo, rifinito in 2a/2b) | `Portolano logo.dc.html`, sezione 2 |
| Altre schermate | S1–S13 | `Portolano schermate.dc.html` |

**Non approvate, solo riferimento**: 1a «Carta» e 1b «Notte» nel file redesign (primo giro), 3a «Anelli» e 3c «Elenco», i marchi 1b «Orbita» e 1c «Sasso». Non implementarle.

`Portolano attuale.dc.html` è la ricostruzione dell'app di oggi, usata come punto di partenza.

## Token

La fonte è `design/_ds/organic-…/styles.css` (token e classi di Organic). Vanno riportati in `frontend/src/design/tokens.ts` e `global.css`, sostituendo quelli attuali.

### Colori di base (Organic)

| Token | Valore |
| --- | --- |
| `--color-bg` | `#f5ead8` |
| `--color-surface` | `#ebddc5` |
| `--color-text` | `#201e1d` |
| `--color-accent` (terracotta) | `#c67139` |
| `--color-accent-2` (salvia) | `#7a8a5e` |
| `--color-neutral-100 / 200 / 300` | `#f9f4ed` / `#eee7db` / `#dcd3c4` |
| `--color-neutral-600 / 700 / 800 / 900` | `#82796a` / `#645c50` / `#474238` / `#2e2b25` |
| `--color-accent-100 / 200 / 300 / 400 / 500 / 600` | `#fff2eb` / `#ffe1d0` / `#ffc6a5` / `#f6a06b` / `#d67f48` / `#b2622d` |
| `--color-accent-2-200 / 300 / 400 / 500 / 600` | `#e1eecc` / `#ccdbb2` / `#aebf92` / `#8fa073` / `#728157` |

I gradini mancanti delle rampe (neutral 400–500, accent 700–900, accent-2 100 e 700–900) sono in `styles.css`.

### Tema «notte» (quello dell'app)

L'app usa solo il tema scuro. Nelle tavole è l'attributo `data-theme="notte"`, che rimappa i ruoli:

| Ruolo | Diventa | Valore |
| --- | --- | --- |
| `--color-bg` | neutral-900 | `#2e2b25` |
| `--color-surface` | neutral-800 | `#474238` |
| `--color-text` | neutral-100 | `#f9f4ed` |
| `--color-accent` | accent-400 | `#f6a06b` |
| `--color-accent-2` | accent-2-400 | `#aebf92` |
| `--color-divider` | neutral-100 al 18% | `color-mix(in srgb, #f9f4ed 18%, transparent)` |

Usi ricorrenti sul tema notte:

- Testo secondario: neutral-300 (`#dcd3c4`) e neutral-200 (`#eee7db`). **Non usare neutral-400 per testo piccolo su scheda**: è stato corretto in verifica perché poco leggibile.
- Voce selezionata nel menu: fondo neutral-700 (`#645c50`), testo accent-200 (`#ffe1d0`).
- Orbite e tratti inattivi: neutral-600 (`#82796a`).
- Fondo di terminale e striscia del comando: `color-mix(in srgb, #2e2b25 55%, black)`.

### Tipografia

- **Titoli**: Caprasimo 400. Interlinea 1–1.15, `letter-spacing: -0.015em`.
- **Testo**: Figtree 400 / 600 / 700.
- Scala usata: nome del nodo nella scheda 42–46 px; titoli di pagina 44–68 px; contatore di caricamento 230 px; voci di primo livello dell'indice 19 px (Caprasimo); voci figlie 13.5 px/600 (Figtree); testo 13–14.5 px; etichette di sezione 11 px/700 maiuscolo, `letter-spacing: .1em`; testo minimo 11 px.
- I font oggi arrivano da Google Fonts nelle tavole. **Nell'app vanno inclusi in locale**: è un'app desktop e deve funzionare senza rete.

### Forme, spazi, ombre

- Raggi: `--radius-sm` 8, `--radius-md` 16, `--radius-lg` 28. Schede e dialoghi `calc(28px * 1.15)` ≈ 32 px. Bottoni, tag, campi e segmentati a pillola (`999px`).
- Spazi: `--space-1` 4.4, `-2` 8.8, `-3` 13.2, `-4` 17.6, `-6` 26.4, `-8` 35.2 px.
- Ombre: `--shadow-sm` `0 1px 2px`, `--shadow-md` `0 3px 10px`, `--shadow-lg` `0 12px 32px`, tutte su `#2e2b25` al 14 / 16 / 22%.
- Icone: Lucide, `stroke-width: 2.75`, estremi e giunti tondi.
- Focus da tastiera: `outline: 2px solid var(--color-accent); outline-offset: 2px`.

## Elementi ricorrenti

Questi vanno costruiti una volta e riusati ovunque.

**Cornice ad angolo.** Due angoli (alto-sinistra e basso-destra) sulle schede importanti: 34 × 34 px, bordo 2.5 px su due lati, raggio 32 px sull'angolo esterno, colore accent o accent-2, `pointer-events: none`.

**Etichetta di sezione numerata.** `01` in accent (o accent-2), un trattino 24–30 × 3 px che si disegna, poi il nome in maiuscolo 11 px/700. La numerazione riparte in ogni scheda.

**Scheda con luce del cursore.** Fondo `radial-gradient(280px circle at <cursore>, color-mix(in srgb, var(--color-accent) 22%, transparent), transparent 70%)` sopra `--color-surface`. Fuori dalla scheda la luce è spenta.

**Scheda del menu.** Come sopra, con luce al 26% e fondo `color-mix(in srgb, var(--color-surface) 84%, transparent)` più `backdrop-filter: blur(10px)`. Padding `16px 12px 14px`.

**Riga dell'indice.** Pillola, padding `5px 12px`. Numero `01` 11 px/700 accent in una colonna di 18 px, solo sul primo livello. Primo livello Caprasimo 19 px; figli Figtree 13.5 px/600; terzo livello rientrato di 26 px. A destra un conteggio o uno stato in 11.5 px neutral-200. Hover: anello interno 2 px accent-2. Selezionata: vedi sopra.

**Bottone primario.** Classe `.btn-primary` di Organic: pieno accent, testo `--color-bg`, Caprasimo. «Connetti» nella scheda: padding 12 px, 17 px, con freccia a destra.

**Tag.** Pillola 11 px, padding `3px 10px`. Varianti accent, accent-2, neutral, con bordo.

**Interruttore.** 46 × 26 px (42 × 24 nell'editor), pallino 20 px (18), acceso su accent, spento su neutral-600.

**Segmentato.** Classe `.seg` di Organic; l'opzione scelta è piena accent con testo `--color-bg`, 600.

## Movimento

Implementazione di riferimento: la classe in fondo a `Portolano redesign.dc.html` (metodi `start`, `pointer`) e `sky.js`. Curva comune: `cubic-bezier(.2, .8, .2, 1)`.

| Movimento | Specifica |
| --- | --- |
| Ingresso in sequenza | `opacity 0→1` e `translateY 24px→0`, 850 ms, ritardo `250 ms + indice × 80 ms` |
| Linea che si disegna | `stroke-dashoffset` da lunghezza a 0, 1500 ms, ritardo `450 ms +` ritardo proprio (0–1500 ms) |
| Orbita | rotazione continua lineare, un giro in 60–150 s; orbite vicine girano in versi opposti |
| Contatore di caricamento | `000%`→`100%`, cifre tabellari; la P del marchio si disegna in sincrono |
| Bottone magnetico | entro 36 px dal bordo si sposta di `(dx × 0.16, dy × 0.28)`; ritorno in 250 ms |
| Luce del cursore | il centro del gradiente segue il puntatore dentro la scheda |
| Costellazione | 120 punti, 12% grandi, legami sotto 170 px; il cursore si lega ai punti entro 170 px (linea 1.4 px, opacità fino a 0.8) |

Colori della costellazione sul tema notte: linee neutral-300, punti accent-2-400. L'app ha già la costellazione in `frontend/src/design/background/constellation.ts`: va estesa (colori e legame con il cursore), non riscritta.

Nelle tavole il caricamento gira in ciclo ogni 4.2 s per poterlo guardare. Nell'app deve seguire l'avanzamento reale.

### Tre livelli di intensità

Le tavole hanno un controllo «movimento» con tre valori. Vanno collegati alle preferenze esistenti:

| Livello | Ingressi | Linee | Orbite | Costellazione | Magnete |
| --- | --- | --- | --- | --- | --- |
| Scenografico (predefinito) | 24 px, 850 ms | 1500 ms | ruotano | velocità 1 | sì |
| Sobrio | 8 px, 300 ms, passo 25 ms | 500 ms | ferme | velocità 0.4 | no |
| Fermo | nessuno | già disegnate | ferme | ferma | no |

- «Riduci movimento» nelle preferenze e `prefers-reduced-motion` → **Fermo**.
- «Sfondo animato: Acceso / Ridotto / Spento» → costellazione a velocità 1 / 0.4 / nascosta.

## Schermate

### Finestra principale: `2a Finestra principale` (file redesign)

Sostituisce barra + albero + tab + dettaglio di oggi.

- **Finestra**: padding 18 px, colonna con gap 16 px, costellazione a tutto fondo.
- **Barra**: pillola alta 52 px su `--color-surface`, padding `0 8px 0 92px` (i 92 px lasciano posto ai controlli della finestra di macOS). Contiene marchio 24 px, «Portolano» Caprasimo 18 px, percorso a briciole 13.5 px (ultimo elemento in grassetto), campo di ricerca largo 300 px allineato a destra, bottone tondo «+» primario.
- **Corpo**: griglia `206px minmax(0,1fr) 356px`, gap 18 px.
- **Sinistra, indice** (206 px): scheda del menu. In alto i filtri (Tutti, SSH, RDP, Credenziali, ★) come tag; sotto l'indice numerato; in fondo lo stato del vault.
- **Centro, carta**: vedi sotto.
- **Destra, scheda di dettaglio** (356 px): cornice ad angolo, luce del cursore, padding `20px 22px 16px`, gap 9 px. Dall'alto: tipo e tag; nome 46 px con stella se preferito; indirizzo completo 13.5 px/600 troncato; «Connetti» a tutta larghezza; quattro azioni secondarie in griglia 2 × 2 (Modifica, Mostra comando, Duplica, Elimina); `01 Rotta` con la catena a tag; `02 Credenziale effettiva` con origine, utente, dominio, password, chiave; `03 Informazioni`.

### La carta a orbite

Componente nuovo. Sostituisce visivamente la selezione nell'albero, ma **l'indice a sinistra resta la navigazione completa**.

**Caso semplice** (cartella con pochi elementi diretti, tavola 2a):

- Centro: disco r 50 su `--color-surface`, nome della cartella Caprasimo 20 px, conteggio 11.5 px.
- Due orbite punteggiate (r 125 e r 220; tratto 2.5 px neutral-600, `stroke-dasharray: 1 10` e `1 13`, estremi tondi) che ruotano in versi opposti.
- Elementi della cartella sull'orbita interna, nodi r 11. Fratelli e nodi collegati (credenziali, jump host) sull'orbita esterna.
- Nodo selezionato: r 19 pieno accent, alone r 30 a 2.5 px accent al 45%, nome in Caprasimo 19 px.
- Colore dei nodi: SSH accent-2, RDP accent-300, credenziale neutral-200.
- **Rotta**: linea accent 3.5 px da «tu» attraverso i jump host fino al nodo.
- **Credenziale ereditata**: linea accent-2 3.5 px dalla credenziale al nodo.
- Legenda in basso a sinistra.

**Caso con sottocartelle** (tavola `3b Carta a sistemi`, 40 host in 5 sottocartelle):

- Un'orbita principale r 215 attorno al centro della cartella.
- Ogni sottocartella è un «sistema»: un cerchio punteggiato posato sull'orbita, con nome e conteggio al centro e i suoi elementi sulla circonferenza.
- Sistema **aperto** (quello del nodo scelto): diametro 184 px, fondo `--color-surface`, nome in Caprasimo 17 px, nodi di 14 px con il nome accanto, nodo scelto 30 px.
- Sistemi **chiusi**: diametro 78–98 px in proporzione al numero di elementi, nodi di 10 px senza nome.
- Le etichette stanno all'esterno del cerchio, allineate dal lato verso cui puntano (vedi la funzione `label` nella classe del file).
- La linea della credenziale ereditata **non** è disegnata in questa vista: si incrociava con i nomi.

**Altri stati della carta** (file schermate):

- `S7`: cartella selezionata. Alone attorno al disco centrale; linea salvia dalla credenziale predefinita alla cartella.
- `S8`: ricerca. I nodi che non corrispondono scendono al 28% di opacità.
- `S9`: documento vuoto. Orbite vuote e un segnaposto tratteggiato con «+».
- `S10`: credenziale selezionata. Linee salvia verso chi la usa; gli altri nodi al 40%.
- `S11`: nodo non supportato. Fuori dalle orbite, cerchio tratteggiato.
- `S12`: «Mostra comando». Striscia scura sotto la carta con il comando in monospace.
- `S3`: validazione. Ogni problema è unito al suo nodo da una linea del colore della scheda.
- `S2`, `S6` e l'editor di 2a: anteprima. Il nodo in modifica o la cartella in arrivo compaiono tratteggiati sulla carta, e la catena dei jump host si disegna mentre la si compone.

**Requisiti che le tavole non mostrano:**

- I nodi sono cliccabili e raggiungibili da tastiera, con nome accessibile. La carta non deve essere l'unico modo per arrivare a un nodo.
- Serve una regola di disposizione vera (angoli, raggi, collisioni delle etichette) per qualsiasi numero di elementi: nelle tavole le posizioni sono calcolate per quei dati.
- La carta si adatta alla dimensione della finestra.

### Caricamento: `2a Caricamento`

Schermata nuova: oggi l'app non ha un caricamento. «Portolano» in alto a sinistra; marchio grande (400 px) a destra, con la traccia della P in neutral-700 e il tratto accent che la percorre; in basso a sinistra nome del file 14 px e contatore Caprasimo 230 px.

### Editor: `2a Editor` (passo 1) e `S6` (passo 2)

Pannello a destra largo 580 px, staccato di 18 px dai bordi, con cornice ad angolo; a sinistra la carta con l'anteprima.

- Testata: icona tonda 46 px, tipo di operazione 12.5 px, nome in Caprasimo 28–30 px, «Annulla».
- Passi: `01 Generale` — linea — `02 Connessione`. Il passo corrente è pieno accent; quello completato è tag accent-2.
- Passo 1: Nome, Posizione (con «Cambia…»), Descrizione, Note, Icona, Colore, Preferito, Tag, Proprietà custom. In fondo «Avanti» e «Salva».
- Passo 2: Host e Porta, Credenziale (Eredita / Cambia), Jump host come righe riordinabili numerate, Opzioni avanzate (Agent forwarding, Compressione, X11 forwarding, X11 trusted, Keepalive), Opzioni libere. In fondo «Indietro» e «Salva».
- La riga con la catena `tu — bastion — … — web01` che oggi sta nel pannello è stata **tolta**: la mostra la carta.

### Primo avvio: `2a Primo avvio`

Marchio al centro di due orbite; titolo e sottotitolo in basso a sinistra; le due scelte sono schede posate sulle orbite, unite al centro da una linea (accent per «Crea un nuovo documento», accent-2 per «Apri un documento esistente»).

### Le altre (file schermate)

| Tavola | Schermata | Note |
| --- | --- | --- |
| `S1` | Sessione SSH | Schede delle sessioni sopra l'area di lavoro; `01 Sessione` con indirizzo e stato; rotta che si disegna; terminale in scheda scura con cornice salvia |
| `S2` | Import da Royal TSX, passo 2 | Stesso pannello dell'editor, quattro passi; la cartella in arrivo compare sulla carta |
| `S3` | Validazione | Titolo con il conteggio, tag per gravità, «Ricontrolla»; una scheda numerata per problema con «Vai al nodo» |
| `S4` | Preferenze | Una scheda a due colonne, sei sezioni numerate nell'ordine del codice: Documento, Vault, Terminale esterno, Programma SSH, RDP, Aspetto |
| `S5` | Dialoghi | Sblocco del vault, password di un nodo, eliminazione. Larghi 350 px. Sono affiancati solo per confronto: nell'app ne compare uno alla volta |
| `S13` | Sessione RDP | Il desktop è nella finestra esterna del client; la scheda mostra stato, client, durata, «Mostra log» |

## Testi

I testi delle tavole vengono dagli screenshot e dai file in `frontend/src/i18n/`. **I file i18n restano la fonte di verità.** Una stringa presente in una tavola ma non in i18n è nuova e va confermata prima di aggiungerla. Quelle note:

- «1 risultato su 4» al centro della carta in ricerca (`S8`).
- Le etichette numerate `01`, `02`… e i nomi delle sezioni dove oggi non c'è un'intestazione.
- La legenda della carta: «Rotta», «Credenziale ereditata», «Credenziale predefinita», «Utilizzi».
- In `S8` l'app evidenzia le lettere cercate dentro il nome; la tavola non lo mostra, ma il comportamento va tenuto.

Dati d'esempio, da non prendere alla lettera: la durata `00:04:12` in `S13`, il percorso del documento predefinito in `S4`, la riga «Chiave privata · non impostato» e l'elenco degli utilizzi in `S10` (tavola composta dai testi, senza uno screenshot di partenza).

## Stato

Nessuno stato applicativo nuovo, a parte:

- avanzamento del caricamento del documento (0–100);
- livello di movimento, derivato da preferenze e impostazione di sistema;
- posizione del puntatore, locale ai componenti (luce, magnete, costellazione): non deve passare dallo stato globale né provocare render di React a ogni movimento.

## Logo e icona

In `design/logo/`:

- `portolano-mark.svg`, `portolano-mark-notte.svg`: il marchio su chiaro e su scuro.
- `portolano-mark-small.svg`, `portolano-mark-small-notte.svg`: taglio per misure sotto i 32 px (tratto 7.5 e nodi r 8.5 su griglia 64, invece di 5.5 e 7).
- `portolano-icon.svg`, `portolano-icon-small.svg`: i due disegni dell'icona su tela 1024, piastra 824 × 824 con raggio 185 su `#2e2b25`.
- `Portolano.iconset/`: 10 PNG da 16 a 1024 px.

Il marchio su griglia 64: tracciato `M20 54V12h15a11 11 0 0 1 0 22H20`, nodi in (20,54) partenza, (20,12), (46,23), (20,34) arrivo. Partenza nel colore del testo, rotta in accent, arrivo in accent-2. Va sostituito nel componente `Logo`.

Da fare sull'icona:

- I PNG a doppia densità si chiamano `…-2x.png`: vanno **rinominati in `…@2x.png`** prima di generare il `.icns`.
- Il `.icns` non c'è: va generato dall'iconset e messo dove lo vuole la configurazione dell'app.
- L'icona è piatta, senza l'ombra tipica delle icone macOS, e la piastra è un rettangolo arrotondato semplice.
- Gli SVG non contengono il nome «Portolano»: è testo in Caprasimo, non tracciato.

## Decisioni aperte

Da chiudere con il proprietario del prodotto prima di toccare le parti interessate.

1. **Monospace.** Organic non ha un carattere a spaziatura fissa. Nelle tavole host e utenti sono in Figtree 600; terminale e comando usano il monospace di sistema. L'app oggi usa IBM Plex Mono. Proposta: tenerlo per terminale, comando e XML importato.
2. **Cartelle piatte con molti elementi.** 3b copre solo le cartelle con sottocartelle. Per 40 host senza sottocartelle esiste solo la bozza 3a «Anelli», non approvata.
3. **Colori di stato.** Le tavole usano solo terracotta e salvia per connesso, avviso, nota. L'app oggi ha verde, ambra, rosso e blu di stato. Decidere se tenerli.
4. **Colori personalizzati dei nodi.** I campioni nell'editor sono stati ridisegnati sulle rampe di Organic. I documenti esistenti possono contenere colori della vecchia tavolozza: non vanno alterati.
5. **Quando mostrare il caricamento.** Solo all'apertura di un documento, o anche all'avvio.
6. **Prestazioni in WKWebView.** Sfocatura dello sfondo, canvas e molte animazioni insieme non sono stati misurati.
7. **Finestre strette.** Sotto quale larghezza la carta si riduce o sparisce.

## File

```
design_handoff_portolano_restyle/
├── README.md                      questo documento
├── PROMPT_CLAUDE_CODE.md          prompt per l'agente che coordina il lavoro
└── design/
    ├── Portolano redesign.dc.html   2a (tema), 3b (carta); 1a, 1b, 3a, 3c solo riferimento
    ├── Portolano schermate.dc.html  S1–S13
    ├── Portolano logo.dc.html       marchio e icona (sezione 2)
    ├── Portolano attuale.dc.html    l'app di oggi, ricostruita
    ├── sky.js                       costellazione con legame al cursore
    ├── support.js                   runtime delle tavole (non serve all'app)
    ├── _ds/organic-…/styles.css     token e classi di Organic
    └── logo/                        SVG e iconset
```
