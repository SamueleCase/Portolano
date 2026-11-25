# Mandato 1a – Token e font

Leggi prima `docs/ui/restyle/brief-comune.md`. Commit di partenza: quello che contiene questo file sul ramo
`restyle`. Porta e2e: **4201**.

## Obiettivo

Portare nei token dell'app il tema «notte» di Organic e i suoi font, senza cambiare componenti né schermate: dopo
questo mandato l'app ha i colori, i caratteri, i raggi, gli spazi e le ombre nuovi sugli stessi componenti di oggi.

Tavole: `Portolano redesign.dc.html`, `2a Finestra principale` (riferimento dei colori in uso); fonte dei valori
`design_handoff_portolano_restyle/design/_ds/organic-*/styles.css` e il blocco `data-theme="notte"` nel file
redesign.

## Da leggere

- handoff: «Token» (tutto), «Elementi ricorrenti» (solo per i colori), «Movimento» (solo la curva comune);
- DEC-051 punti 2, 3, 5, 6, 15;
- `frontend/src/design/*` per intero, `docs/SPEC-UI.md` §1.6 e §5.2.

## File che puoi modificare

- `frontend/src/design/{tokens.ts,tokens.test.ts,global.css,fonts.ts,contrast.ts,contrast.test.ts,contrastPairs.ts,terminalTheme.ts}`;
- `frontend/src/main.tsx` (solo l'import dei font, se serve);
- `frontend/package.json`, `frontend/package-lock.json` (solo i font);
- `frontend/src/gallery/sections/FoundationsSection.tsx` (e il suo CSS module, se c'è);
- negli e2e solo i test che controllano i font: in `frontend/e2e/main-window.spec.ts` il test «uses the fonts
  shipped with the app» e in `frontend/e2e/gallery.spec.ts` quello delle cifre di Hanken Grotesk.

Non toccare: i componenti, le feature, `appearance.ts`, `background/`, i token di movimento ridotto
(`reducedMotionTokens`: sono della fase 2), Rust.

## Cosa fare

1. **Nomi**: tieni i nomi semantici di oggi (`--color-text-primary`, `--color-accent`, `--color-accent-text`,
   `--color-glass-panel`, …) e dagli i valori nuovi; **aggiungi** i token che mancano: le rampe complete
   (`--color-neutral-100…900`, `--color-accent-100…900`, `--color-accent-2-100…900`), `--color-surface`,
   `--color-divider`, `--color-accent-2`, `--font-heading` (Caprasimo), `--radius-sm/md/lg`, il raggio delle schede
   `calc(28px * 1.15)` come valore calcolato, `--shadow-sm/md/lg`, la curva comune. Nessun token vecchio si
   cancella in questo mandato, anche se resta senza uso.
2. **Mappatura sul tema notte** (handoff, «Tema notte» e «Usi ricorrenti»):
   - fondo neutral-900; superfici e vetro sulla superficie neutral-800 (il menu: 84% più sfocatura 10 px; schede e
     dialoghi pieni);
   - testo primario neutral-100, secondario neutral-200, attenuato neutral-300 (**mai neutral-400 per testo**);
   - accento pieno e testo d'accento accent-400; testo sull'accento il colore del fondo; hover dell'accento dentro
     la rampa, verificato col contrasto;
   - selezione del menu: fondo neutral-700, testo accent-200;
   - tratti inattivi neutral-600; interruttore spento neutral-500 (DEC-051.15), acceso accent-400;
   - terminale e striscia del comando: `color-mix(in srgb, #2e2b25 55%, black)` **precalcolato** in esadecimale;
   - tipi di nodo: SSH accent-2-400, RDP accent-300, credenziale neutral-200, cartella e non supportato neutri;
   - stato (DEC-051.5): ok accent-2-400, avviso accent-400, info/nota neutro; errore un rosso unico che regga AA
     sulla superficie e sul fondo; blu e ambra spariscono;
   - campioni dei nodi (DEC-051.6): i sei colori della tavola `2a Editor` (cercali nel markup, sezione «Colore»);
   - costellazione (`constellationColors`): linee neutral-300, punti accent-2-400.
3. **Valori leggibili dal JS**: `contrast.ts` e `terminalTheme.ts` leggono i token come colori concreti. Ogni
   `color-mix` usato da loro va scritto come `#RRGGBB` o `rgba(...)` equivalente; se aggiungi un token in
   `color-mix` per il CSS, non metterlo nelle coppie del contrasto.
4. **Tipografia**: Figtree 400/600/700 per il testo (`--font-ui`), Caprasimo 400 per i titoli (`--font-heading`),
   IBM Plex Mono invariato (DEC-051.2); Hanken Grotesk si toglie da `package.json` e da `fonts.ts`. Pacchetti
   `@fontsource/caprasimo` e `@fontsource/figtree` (`~5.3.0`). Verifica che Figtree abbia le cifre tabellari
   (`tabular-nums`) e adatta il test e2e delle cifre; se non le ha, fermati e riportalo.
5. **Spazi**: `--space-1/2/3/4/6/8` coi valori di Organic (4.4, 8.8, 13.2, 17.6, 26.4, 35.2 px), `--space-5` 22 px,
   `--space-7` 30.8 px. I `--space-fine-*` e i `--size-*` restano come sono.
6. **Raggi e ombre**: i raggi di oggi (`--radius-control`, `--radius-card`, `--radius-panel`, …) prendono i valori
   della scala nuova più vicina al loro uso (controlli a pillola, schede 32 px, piccoli 8 px); le ombre sulle tre
   di Organic, sul colore del fondo.
7. **Focus**: `outline: 2px solid var(--color-accent); outline-offset: 2px` in `global.css`.
8. **Icone**: `--stroke-icon` 2.75; gli altri tratti delle icone in proporzione.
9. **Contrasto**: riscrivi `contrastPairs.ts` sulle superfici nuove (fondo, superficie, menu sopra la costellazione
   come superficie piena, campo, selezione, terminale, accento, errore, interruttori) e tieni il test: tutte le
   coppie AA (testo 4.5:1, contorni 3:1). Una coppia sotto soglia si corregge restando nella rampa, e lo scrivi nel
   report.
10. **Galleria**: la sezione delle fondamenta mostra le rampe e i token nuovi.

## Criteri di accettazione

- tutti i gate del brief verdi, e2e compresi, con l'output reale;
- `grep` dei colori esadecimali fuori da `frontend/src/design/` senza risultati nuovi;
- nessuna richiesta di rete per i font (il controllo CSP di `e2e/fixtures.ts` resta verde);
- screenshot `e2e-screenshots/main-window/main-window.png` e `gallery/01-foundations.png` allegati al report (percorso)
  e descritti in due righe.

## Da restituire

Quanto chiede il brief, più la tabella «token di oggi → valore nuovo → rampa di Organic» per i colori.
