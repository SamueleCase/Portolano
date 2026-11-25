# Mandato 1b – Componenti di base

Leggi prima `docs/ui/restyle/brief-comune.md`. Commit di partenza: quello che contiene questo file sul ramo
`restyle` (con il mandato 1a già integrato). Porta e2e: **4202**.

## Obiettivo

Ridisegnare i componenti di base sul linguaggio Organic e aggiungere i due elementi ricorrenti che mancano (cornice
ad angolo, etichetta di sezione numerata), senza cambiare ruoli, nomi accessibili, proprietà pubbliche usate dalle
feature e comportamento.

Tavole di riferimento: `Portolano redesign.dc.html` → `2a Finestra principale` (bottoni, tag, etichette numerate,
scheda di dettaglio), `2a Editor` (campi, interruttore 42 × 24, segmentato, passi); `Portolano schermate.dc.html` →
`S4 Preferenze` (segmentati, interruttore 46 × 26, campi con «Sfoglia…»), `S5 Dialoghi` (dialoghi 350 px, cornici),
`S3 Validazione` (tag per gravità).

## Da leggere

- handoff: «Token», «Elementi ricorrenti» (tutto), «Tipografia»;
- DEC-051 punti 5 (rosso solo per errori e azioni distruttive) e 15;
- i componenti elencati sotto, i loro test e le sezioni della galleria che li mostrano.

## File che puoi modificare

- in `frontend/src/components/`: `Button`, `Tag`, `TagInput`, `FilterChip`, `TextField`, `TextArea`, `Select`,
  `FormField`, `field.module.css`, `SegmentedControl`, `Toggle`, `ToggleRow`, `Card`, `GlassPanel`, `GroupHeader`,
  `Dialog`, `Toast`, `Tooltip`, `Stepper`, `StatusBadge`, `SeverityMarker`, `Spinner` (`.tsx`, `.module.css`, test);
- nuovi in `frontend/src/components/`: `CornerFrame` e, se serve un componente distinto da `GroupHeader`,
  `SectionLabel` (con test);
- `frontend/src/components/Bars.module.css`: solo il commento superato alla riga ~123 (cita Hanken Grotesk); in
  `Card.tsx` correggi anche il commento sui raggi «14 instead of 12»;
- `frontend/src/design/tokens.ts`: **solo aggiunte** di token di misura per questi componenti;
- `frontend/src/gallery/sections/*` e `frontend/src/gallery/fixtures.ts` per mostrarli in tutti gli stati;
- `frontend/e2e/gallery*.spec.ts` e `frontend/e2e/galleryPage.ts`, solo se un selettore dipende dalla struttura
  cambiata.

Non toccare: feature, `app/`, altri componenti, movimento (`appearance.ts`, `background/`, animazioni nuove: sono
della fase 2; le transizioni CSS esistenti restano con i token di durata di oggi).

## Cosa fare

- **Bottone**: primario pieno accento con testo del fondo, in Caprasimo, a pillola; secondario a pillola con bordo
  e testo in Caprasimo (come «Modifica», «Annulla», «Sfoglia…» nelle tavole); distruttivo nel rosso di stato;
  «Connetti» grande (padding 12 × 17 px) con la freccia a destra, come variante o misura già prevista.
- **Tag**: pillola 11 px, padding `3px 10px`, varianti accent, accent-2, neutral, con bordo (handoff). Filtri
  dell'indice come tag, scelto pieno accento.
- **Campo, area di testo, select**: a pillola (l'area di testo con il raggio più grande), fondo del terminale come
  nelle tavole, focus con l'anello accento della tavola `2a Editor`.
- **Segmentato**: classe `.seg` di Organic: opzione scelta piena accento, testo del fondo, 600.
- **Interruttore**: 46 × 26 con pallino 20 (normale), 42 × 24 con pallino 18 (compatto, per l'editor) come
  proprietà di misura; acceso accento, spento neutral-500.
- **Scheda e vetro**: schede piene sulla superficie con raggio 32 px; il vetro del menu (84% e sfocatura 10 px)
  come variante di `GlassPanel`. Proprietà facoltativa per la cornice ad angolo.
- **Cornice ad angolo** (`CornerFrame`): due angoli, alto-sinistra e basso-destra, 34 × 34, bordo 2.5 px su due
  lati, raggio 32 px sull'angolo esterno, colore accent o accent-2, `pointer-events: none`, `aria-hidden`.
- **Etichetta di sezione numerata**: `01` in accent o accent-2, un trattino 24–30 × 3 px, il nome in maiuscolo
  11 px/700 con `letter-spacing: .1em`. Resta un heading vero (oggi `GroupHeader` è un heading di livello 3: il
  test di `Panels.test.tsx` lo controlla); il numero è facoltativo, lo passa chi la usa, ed è `aria-hidden` se il
  nome basta. Il trattino è statico: lo farà disegnare la fase 2.
- **Dialogo**: raggio 32 px, titolo in Caprasimo, cornice ad angolo, larghezza piccola 350 px; le larghezze più
  grandi restano finché le fasi 6–7 non le ridisegnano.
- **Toast, tooltip, passi (`Stepper`), badge di stato e di gravità**: stessi colori e forme (pillole, Caprasimo
  dove la tavola lo usa); il passo corrente pieno accento, quello completato tag accent-2 (tavola `2a Editor`).

## Criteri di accettazione

- ruoli, nomi accessibili e API dei componenti usate dalle feature invariati (le feature compilano senza modifiche);
- misure del handoff verificate nella galleria (riportale nel report per ogni componente);
- tutti i gate del brief verdi, e2e compresi, con l'output reale;
- nessun colore o misura letterale fuori da `tokens.ts`;
- percorsi degli screenshot della galleria (`e2e-screenshots/gallery/*`) nel report.
