# Decisioni

Registro delle decisioni prese durante l'implementazione: domande poste all'utente e deviazioni o
chiarimenti rispetto a `SPEC.md`. Le voci più recenti stanno in fondo.

---

## 2026-11-10 – Prerequisiti e contratto di WP0

Risposta dell'utente: "Va bene b". Interpretata come approvazione di tutte le raccomandazioni proposte
(opzione B per i punti 2–4, "sì" per i punti 1 e 5).

### DEC-001 – Installazione della toolchain
- **Domanda**: rustup/cargo e FreeRDP non sono installati; si possono installare con brew?
- **Decisione**: sì. Installati `rustup` (Rust stable 1.99.1) e `freerdp` 3.33.1 (binario `sdl-freerdp`).
- **Motivo**: Rust è necessario per l'implementazione; FreeRDP serve a verificare `/from-stdin` (SPEC §7.3).
- **Nota**: il formula `rustup` di brew è keg-only: i comandi si eseguono con
  `PATH=/opt/homebrew/opt/rustup/bin:$HOME/.cargo/bin:$PATH`. Il `~/.zshrc` dell'utente non è stato modificato.

### DEC-002 – `resolve_parent_path` e opzione `-p` (SPEC §4.2)
- **Domanda**: la firma `resolve_parent_path(&self, path)` non può creare cartelle e non ha il parametro
  `create_missing` citato nel testo.
- **Decisione**: due metodi su `Document`:
  - `resolve_parent_path(&self, path: &str) -> Result<(Option<Uuid>, String)>`: sola lettura;
  - `ensure_parent_path(&mut self, path: &str) -> Result<(Option<Uuid>, String)>`: crea le cartelle
    intermedie mancanti (usato da `add … -p`).
- **Motivo**: la risoluzione in sola lettura resta disponibile su un documento immutabile (`show`, `connect`, UI).

### DEC-003 – `AppConfig` e indipendenza del core dai protocolli (SPEC §1.5 e §9)
- **Domanda**: le sezioni `[ssh]` e `[rdp]` tipizzate nel core violerebbero la regola per cui un nuovo
  protocollo non modifica il core.
- **Decisione**: il core tipizza solo `default_document`, `[vault]` e `[terminal]`. Le altre sezioni di primo
  livello (`[ssh]`, `[rdp]`, …) sono conservate come tabelle TOML grezze (`BTreeMap<String, toml::Value>`) e
  ogni `Protocol` deserializza la propria (`SshConfig`, `RdpConfig` in `portolano-connectors`).
  Il formato di `config.toml` resta quello del §9.
- **Motivo**: rispetta il §1.5 senza cambiare nulla per l'utente. `config set` sulle sezioni dei protocolli è
  validato dal protocollo, non dal core.

### DEC-004 – Comando per `connect --new-window` (SPEC §7.1, §7.2)
- **Domanda**: `PlanContext` non contiene il percorso del documento né le opzioni di vault/config che il
  processo figlio deve ricevere.
- **Decisione**: `ConnectOptions` riceve il campo `relaunch_args: Vec<String>`. La CLI lo riempie con le
  opzioni globali effettivamente specificate (`--file`, `--vault`, `--vault-file`, `--config`); il piano lo
  antepone a `connect @<id>`.
- **Motivo**: la nuova finestra usa esattamente lo stesso documento, vault e config del comando che l'ha
  aperta, e `plan` resta puro. Questi valori non sono segreti.

### DEC-005 – Dettagli di WP0 non fissati dalla SPEC
- **Decisione**:
  - Rust **edition 2024**, versione minima = stable corrente (`rust-version` nel workspace);
  - i tipi del §3 senza `derive` esplicito nella SPEC hanno gli stessi derive di `Document`
    (`Debug, Clone, PartialEq, Serialize, Deserialize`), più `Default` dove la SPEC lo indica;
  - crate con `publish = false` e senza campo `license`.

### DEC-007 – Il PM procede in autonomia (modifica a `PM-PROMPT.md`)
- **Richiesta dell'utente**: "deve andare da solo".
- **Decisione**: il PM non chiede più conferme all'utente, compreso il checkpoint dell'ondata 0.
  - I dubbi che la SPEC non copre li decide il PM con l'opzione più aderente alla SPEC e a §1/§11.3, li registra
    qui e li riassume nell'aggiornamento di fine ondata.
  - Si interrompe l'utente solo per azioni che richiedono la sua presenza fisica (prompt del Keychain, test
    manuali su host reali) o per azioni irreversibili fuori dal repo.
  - In `.claude/settings.local.json` (non versionato) ci sono i permessi per lavorare senza prompt; `git push`
    resta vietato.

### DEC-008 – Validazione delle sezioni di config dei protocolli (decisa dal PM)
- **Dubbio** (emerso in WP0): DEC-003 affida al protocollo la validazione di `config set` su `[ssh]`/`[rdp]`, ma
  il trait `Protocol` non ha un metodo per farlo.
- **Decisione**: si aggiunge a `Protocol` il metodo obbligatorio
  `fn validate_config(&self, section: &toml::Value) -> Result<(), String>`; la sezione è quella con nome
  uguale a `id()`. La CLI chiama il protocollo, senza conoscere `SshConfig`/`RdpConfig`.
- **Motivo**: rispetta §1.5; un nuovo protocollo porta con sé la propria validazione.

### DEC-009 – Dove vive il client askpass (decisa dal PM)
- **Dubbio** (emerso in WP0): il protocollo askpass (§7.2) ha il server nei connettori e il client nella CLI
  (`commands/askpass.rs`), con il rischio di duplicare nomi delle variabili e formato dei messaggi.
- **Decisione**: entrambi i lati stanno in `portolano-connectors::ssh::askpass` (WP4), che espone la funzione
  client `run_client(prompt: &str) -> i32` (exit code) e le costanti delle variabili d'ambiente.
  `commands/askpass.rs` e `main.rs` (WP6) si limitano a rilevare `PORTOLANO_ASKPASS=1` prima di clap e a
  chiamarla.
- **Motivo**: un solo modulo possiede il formato del protocollo, e i test di integrazione sul socket del §7.4
  esercitano client e server reali nello stesso crate.

### DEC-010 – `resolve_credential` su nodi senza `CredentialSpec` (decisa dal PM)
- **Dubbio** (revisione di WP0): §4.3 dice "usa la spec del nodo", ma `Credential` e `Unsupported` non hanno una
  `CredentialSpec`.
- **Decisione**: `Connection` e `Folder` usano la propria `credential`. Un nodo `Credential` restituisce i propri
  campi con `origin = Credential { node: <se stesso> }`. Un nodo `Unsupported` restituisce
  `Error::NoCredential { id }` ("il nodo … non ha credenziali"), variante aggiunta da WP0.
- **Motivo**: `show --resolved` su una credenziale mostra in modo naturale i suoi dati; un nodo non supportato
  non ha nulla da risolvere e un errore esplicito è più chiaro di un risultato vuoto.

### DEC-011 – Chiavi sconosciute in `config.toml` (decisa dal PM)
- **Dubbio** (revisione di WP0): con DEC-003 le sezioni dei protocolli sono raccolte con `flatten`, quindi un
  refuso come `default_documnt = "…"` verrebbe accettato in silenzio.
- **Decisione**: `AppConfig::load` accetta come chiavi non riconosciute solo **tabelle** (le sezioni dei
  protocolli); qualsiasi altro valore di primo livello sconosciuto dà `Error::InvalidConfig` con il nome della
  chiave. La validazione del contenuto delle sezioni resta ai protocolli (DEC-008).
- **Motivo**: un refuso in una chiave scalare non passa inosservato, senza che il core conosca i protocolli.

### DEC-012 – Dipendenze aggiunte da WP0 su richiesta della revisione
- `flate2` e `zip` (per l'importer, §8.3.1) e `toml` nella CLI (per `config show/set`, DEC-003/008) sono
  dichiarate da WP0, perché i `Cargo.toml` sono di sua proprietà (§12). `rand` è rimosso: non serve,
  `getrandom` copre tutti gli usi.

## 2026-11-11

### DEC-013 – Connessioni integrate nell'app: rimandate
- **Domanda dell'utente**: la connessione non è integrata nell'app?
- **Decisione**: in FASE 1/2a si resta come da SPEC: SSH nel terminale (corrente o nuova finestra), RDP nella
  finestra di FreeRDP. Il terminale SSH integrato è previsto con la UI (FASE 2). L'**RDP integrato** (IronRDP)
  si farà **in seguito**, come lavoro separato, non ora.
- **Motivo**: scelta dell'utente; il core attuale (modello, vault, piani di lancio) resta la base anche per la
  versione integrata.

### DEC-014 – Dettagli di percorsi e riferimenti (domande di WP1, decise dal PM)
1. **Radice**: si aggiunge `pub fn resolve_location(&self, path: &str) -> Result<Option<Uuid>>`, dove `None` è
   la radice (coerente con `children(Option<Uuid>)` e `move_node(.., Option<Uuid>, ..)`). `resolve_path("/")`
   restituisce `InvalidPath` ("la radice non è un nodo"). La CLI usa `resolve_location` dove la radice è un
   valore valido (`tree /`, `list /`, `move X /`).
2. **`@id` dopo il primo segmento**: si cerca fra i **discendenti** (a qualsiasi profondità) dei candidati
   correnti; in prima posizione equivale a tutto il documento.
3. **Nomi che sembrano un id**: è un riferimento per id solo `@` + UUID o `@` + ≥ 6 cifre esadecimali; il resto è
   un nome. Un nodo chiamato esattamente come un riferimento per id è raggiungibile solo per id (limite accettato,
   nessun escape `\@`).
4. **`references_to` e `ByName`**: conta un `ByName` che **risolve** al target secondo il §4.3 (incluso il
   fallback case-insensitive), così `delete` non lascia riferimenti rotti senza avviso.
5. **`secret_refs_in` e i `settings`**: il core cerca anche nei `settings` gli oggetti nella forma di una propria
   `CredentialSpec::Inline` (`"mode": "inline"`) e ne raccoglie la `password`. È il formato di un tipo del core,
   come la convenzione `$ref`, quindi il core non conosce i protocolli; evita segreti orfani nel vault quando si
   cancella una connessione RDP con gateway inline (possibile da import).
6. **Forma di `path_of`**: con lo `/` iniziale (`/Clienti/ACME/web01`), senza il nome del documento.
- Inoltre approvato: escape sconosciuti, `\` finale e `/` finale danno `InvalidPath`; tutti i codici di
  `validate` del core hanno severità `Error`.

### DEC-015 – Prompt della passphrase di `ssh-add` (decisa dal PM)
- **Dubbio**: con la chiave letta da stdin (`ssh-add -t 300 -`, §7.2), OpenSSH chiede la passphrase con un prompt
  della forma `Enter passphrase for (stdin): ` (eventualmente seguito da ` (will confirm each use)`), che non
  corrisponde alla regex del §7.2 `^Enter passphrase for key '(?P<path>.+)': ?$` (quella è di `ssh`).
- **Decisione**: il server askpass riconosce anche la forma di `ssh-add`:
  `^Enter passphrase for (?P<path>[^']+?)(?: \(will confirm each use\))?: ?$`, che produce un
  `PromptMatcher::Passphrase { key_path }`. Per lo step `SshAddKey` la voce askpass usa `key_path = "(stdin)"`.
  Le due regex restano distinte e testate entrambe.
- **Verifica**: il testo esatto del prompt si conferma nella verifica finale con un `ssh-agent` temporaneo e una
  chiave di test usa e getta (mai l'agent dell'utente); se diverge, si aggiorna la regex.
- **Verificato dal vivo il 2026-11-11** (OpenSSH_10.3p1, agent temporaneo, chiave ed25519 usa e getta): il prompt è
  esattamente `Enter passphrase for (stdin): `, corrisponde alla regex di questa decisione e non a quella del §7.2;
  con l'askpass che risponde, la chiave viene caricata (`Identity added: (stdin)`, durata 5 minuti).
- **Motivo**: senza questa forma la passphrase delle chiavi nel vault non verrebbe mai servita dall'askpass.

### DEC-016 – Esigenze del mock UI che toccano il core (decise dal PM)
Dall'analisi del mock in `docs/ui/` (FASE 2) contro SPEC e contratto. Si decidono ora perché costerebbe caro
cambiarle dopo; le esigenze aggiungibili in FASE 2 senza rompere nulla sono in `progress.md`, le correzioni al solo
mock in `docs/ui/NOTE.md`.
1. **Lock del documento (WP2)**: niente più lock esclusivo per tutta la vita dello `Store`, che bloccherebbe la CLI
   (anche `connect --new-window`) mentre l'app è aperta. Il lock su `<file>.lock` si prende solo durante le
   operazioni: condiviso in `load`, esclusivo in `save`/`create`. Lo `Store` ricorda l'impronta (SHA-256) dei byte
   letti o scritti per ultimi; `save` ricontrolla l'impronta sotto lock esclusivo e, se il file è cambiato nel
   frattempo, fallisce con `Error::ModifiedExternally { path }` ("il documento … è stato modificato da un altro
   processo: ricaricalo"). Sostituisce il requisito "il lock impedisce un secondo `Store::open`".
2. **Lancio in due passi (WP4)**: `execute` si divide in una preparazione (avvia il server askpass, risolve i
   segreti, produce programma/argomenti/env del passo interattivo e un guard che al drop chiude socket e azzera i
   segreti) e un avvio. `execute` resta come composizione dei due. Serve al terminale integrato della FASE 2
   (DEC-013), che avvierà `ssh` in una propria PTY.
3. **Credenziale "chiedi all'avvio" (WP4, poi WP6)**: `ConnectOptions` riceve
   `session_credential: Option<SessionCredential { username, domain, password: Option<SecretRef> }>`. Con origine
   `Prompt`: se presente si usa come una `Inline`; se assente il piano non passa utente né password e lascia che
   sia il client a chiederli (warning nel piano). La CLI chiede utente e password su TTY e mette la password in un
   vault in memoria per quella sola sessione. `CredentialSpec::Prompt` resta senza campi (l'"utente proposto" del
   mock non si fa ora).
4. **Invariante dei segreti (WP1)**: un `SecretRef` appartiene a un solo punto del documento. `validate` lo
   controlla con il codice `duplicate_secret_ref` (Error). Evita che cancellare un nodo cancelli la password di un
   altro (es. dopo un futuro "Duplica").
5. **Eliminazione forzata di una credenziale referenziata (WP1, poi WP6)**: nuova funzione del core
   `detach_credential_references(&mut self, credential: Uuid) -> Vec<Uuid>`: ogni `CredentialSpec` (sul nodo o
   dentro i `settings`) che punta alla credenziale per id o per nome diventa `Prompt`; restituisce i nodi modificati
   e ne aggiorna `modified`. `delete --force` la usa, così le connessioni restano utilizzabili chiedendo le
   credenziali.
6. **Livello `Info` nella validazione (WP1)**: `Severity` riceve `Info`; il core segnala i nodi non supportati con
   `unsupported_node` (Info). L'exit 4 di `validate` resta solo per gli `Error`.
7. **Client RDP per connessione (WP4)**: `RdpSettings.client: Option<RdpClient>`; precedenza
   `--client` > impostazione della connessione > `config.rdp.client`.
8. **Restano come da SPEC** (si corregge il mock): `ByName` cerca in tutto il documento (§4.3); una password Royal
   saltata è `Partial`, `Skipped` vale solo per il cestino (§8.3); la condivisione di documenti in cartelle
   sincronizzate resta fuori scope (§14).

### DEC-017 – Vault su file con più processi (decisa dal PM)
- **Dubbio** (report di WP3): `FileVault` riscrive `vault.json` dalla propria copia in memoria; con due processi
  aperti (app e CLI, DEC-016.1) l'ultimo che scrive cancella i segreti aggiunti dall'altro.
- **Decisione**: `set` e `delete` fanno lettura-modifica-scrittura sotto lock esclusivo su `vault.json.lock`
  (`fd-lock`): rileggono e decifrano il file corrente, applicano la modifica, riscrivono in modo atomico. `get` e
  `contains` leggono il file corrente sotto lock condiviso (la chiave derivata resta in memoria, il salt è fisso
  per file). Nessuna copia dei segreti tenuta in memoria fra un'operazione e l'altra.
- Inoltre: i parametri KDF letti dal file hanno limiti massimi ragionevoli (oltre → `VaultError::Corrupt`), così
  un file manomesso non blocca il processo; abilitata la feature `zeroize` di `chacha20poly1305` e `argon2`; il
  modulo `vault/file.rs` è diviso in sottomoduli `vault/file/*.rs`.

### DEC-018 – Eliminazione e orchestrazione riusabile dall'app (decise dal PM, dal mock aggiornato)
1. **Regola di `delete`** (sostituisce la riga `delete` del §10.2 per la parte sui riferimenti): si contano i
   riferimenti **da fuori** del sottoalbero eliminato verso **qualunque** nodo del sottoalbero (credenziali, jump
   host, …), usando `references_to`. Senza `--force` l'eliminazione si rifiuta per ogni tipo di nodo, con l'elenco
   dei riferimenti. Con `--force`: per ogni credenziale del sottoalbero si chiama `detach_credential_references`
   (i nodi passano a `Prompt`, DEC-016.5); gli altri riferimenti (es. `$ref` dei jump) restano e `validate` li
   segnala come `dangling_ref`, così il core non conosce i protocolli. Restano invariati `-r`, `-y` e la
   cancellazione dei segreti del sottoalbero dopo il salvataggio.
2. **Orchestrazione in una libreria**: le operazioni che la SPEC assegna alla CLI e che l'app dovrà rifare
   (inserimento dell'import §8.4 con conflitti, ordine segreti → icone → documento e rollback; composizione di
   `validate` con protocolli e `missing_secret`; `delete` con riferimenti e segreti; `secret set/clear`; `add`/`edit`
   con i segreti) vanno in un nuovo crate **`portolano-ops`** (`crates/portolano-ops`, dipende da core, connectors,
   import). Funzioni pubbliche senza stampe né TTY: ricevono `&Store`, `&dyn Vault`, i registry e callback per
   prompt e conferme, e restituiscono risultati strutturati. La CLI (`portolano-cli`) dipende da `portolano-ops` e i
   suoi `commands/*.rs` sono adattatori sottili (parsing, I/O, output). Entrambi i crate sono di WP6.
- **Motivo**: l'app della FASE 2 esegue gli stessi flussi (import, validazione, eliminazione, segreti); senza una
  libreria Tauri dovrebbe duplicare la logica (SPEC §0: "il core va esposto come libreria pulita").

### DEC-019 – Scelte dell'importer Royal sui campi [ipo] (proposte da WP5, approvate dal PM)
1. Nomi di campo ipotizzati: `SecureGatewayID`, `RDSGatewayID`, `GatewayHostName`, `GatewayUsageMethod`,
   `CustomProtectedField1..10`, `PrivateKeyContent` (con `PrivateKeyMode` ≠ 0), `Passphrase`. Ogni dato ricostruito
   da questi campi lascia l'originale in `extra` e rende il nodo `Partial` ("campi Royal non verificati").
   `GatewayUsageMethod`: 1/2 → gateway usato; 0/4 → nessun gateway; altro o assente → nessun gateway e `Partial`.
2. `RoyalRDSGateway` diventa un nodo `Unsupported` (un `RdpGateway` non può riferirsi a un nodo); host e porta sono
   copiati nelle connessioni che lo usano, la credenziale del gateway resta `Inherit`.
3. I campi cifrati si riconoscono per nome (password, passphrase, secret, chiave incorporata, campi custom
   protetti) e non vengono mai conservati, nemmeno nel `raw` dei nodi `Unsupported` (D3). Un campo cifrato non
   gestito viene scartato e il nodo è `Partial`.
4. La password si chiede solo per il modo di credenziale attivo; `CredentialPassword` con un altro modo si scarta.
5. `DOMINIO\utente` si divide anche nelle credenziali inline (modo 2).
6. Fermano l'import (`InvalidInput`): `ID` mancante, non valido o duplicato; `RoyalDocument` assente o ripetuto.
   `ParentID` inesistente, non cartella o ciclico → nodo sotto la radice con warning.
7. Valori non validi (porta, colore, date, immagine) restano in `extra` e contano fra i campi non mappati; un'immagine
   non riconosciuta rende il nodo `Partial`. Con `CustomImage` e `CustomImageName` insieme vince l'immagine.
8. Nei test d'integrazione un `#![allow]` di crate per `unwrap`/`expect`/`panic`, motivato (le funzioni di supporto
   dei test non sono `#[test]`).
- **Campioni reali**: con `PORTOLANO_SAMPLES_DIR=samples` dalla radice del repo il test di conteggio passa; i 7
  `Partial` del documento con password sono le 7 password cifrate attese.

### DEC-020 – Opzioni reali di FreeRDP 3.33 (verificate da WP4 con `sdl-freerdp /help`)
- Il gateway si indica con `/gateway:g:<host>[:<port>],u:<user>,d:<domain>` (l'opzione `/gw:` del §7.3 non esiste);
  mai `p:`.
- Password da stdin con `/from-stdin:force` (la password è letta prima della connessione).
- Non esiste un'opzione esplicita per riusare le credenziali sul gateway: se la credenziale del gateway coincide con
  quella della destinazione si omettono `u:`/`d:` e si conta sul comportamento predefinito di FreeRDP; altrimenti
  si passano `u:`/`d:` con il warning "la password del gateway la chiederà FreeRDP".
- **Da verificare dal vivo** (verifica manuale dell'utente su un host reale con gateway): riuso delle credenziali sul
  gateway e `/from-stdin:force` insieme al gateway.
- Prima dell'host, `ssh` riceve `--`, così un host preso dal documento non può essere interpretato come opzione.

### DEC-021 – Profondità massima dell'albero (decisa dal PM)
- **Dubbio** (revisione di WP5): `serde_json` ha un limite di ricorsione di 128 livelli, cioè circa 63 cartelle
  annidate; un albero più profondo si salverebbe ma non si ricaricherebbe. Inoltre le funzioni ricorsive
  (importer, albero) vanno in stack overflow con annidamenti di migliaia di livelli. §4.1 assumeva < 1000.
- **Decisione**: profondità massima **50 livelli** di nodi (i figli della radice sono al livello 1), costante pubblica
  `MAX_DEPTH` nel modello del core. `insert`, `move_node` ed `ensure_parent_path` rifiutano un'operazione che la
  supererebbe con `Error::TooDeep { max }` ("l'albero supererebbe la profondità massima di {max} livelli"). Lo store
  verifica che un documento alla profondità massima, con impostazioni annidate, faccia andata e ritorno. L'importer
  aggancia alla radice, con warning e stato `Partial`, gli oggetti che supererebbero il limite.
- **Motivo**: un limite esplicito e documentato è più chiaro di un errore di parsing a sorpresa; 50 livelli sono ben
  oltre l'uso reale (nei campioni la profondità è 3).

### DEC-022 – API di `portolano-ops` e dettagli della CLI (piano di WP6, approvato dal PM)
- **API**: approvata come proposta da WP6. Principi: nessuna stampa/TTY/exit; le funzioni che modificano lavorano su
  una copia e sostituiscono il documento solo se tutto riesce; un unico percorso di salvataggio (segreti → icone →
  documento, rollback dei segreti se il salvataggio fallisce, cancellazione dei segreti non più usati dopo il
  salvataggio, con gli errori di pulizia riportati nell'esito); conferme e richieste all'utente come API in due fasi
  (`preview_delete` → `delete`, `login_request` → `plan_connection`); vault aperto al primo uso (`LazyVault`);
  `SessionVault` per DEC-016.3; `validate` con vault facoltativo (vault bloccato nella UI).
1. `secret set` su un segreto già referenziato **sovrascrive la voce sul posto** senza cambiare il documento (il
   documento può essere condiviso fra macchine con portachiavi diversi). Lo staging con riferimento nuovo resta
   un'esigenza dell'editor della UI in FASE 2.
2. `add ssh --key FILE`: la chiave va in `settings.options` come `IdentityFile=<path>` e `IdentitiesOnly=yes`
   (`CredentialSpec::Inline` non ha un campo per la chiave). Limite: `show --resolved` non la mostra come chiave della
   credenziale. Per una chiave riusabile si usa `add cred --key` più `--cred`.
3. `--jump`: se il valore risolve a un nodo diventa `$ref` (deve essere una connessione `ssh`); `NotFound` senza `/`
   né `@` iniziale → indirizzo; `NotFound` con `/` o `@` → errore; `Ambiguous` → errore.
4. `missing_secret` ha severità **Warning** (multi-macchina: il documento è coerente, manca la voce nel vault locale).
5. `add`, la rinomina di `edit` e `move` rifiutano un nome già usato da un fratello (`NameTaken`, confronto esatto);
   l'import resta libero.
6. `--vault-file`/`PORTOLANO_VAULT_FILE` senza `--vault`/`PORTOLANO_VAULT` implica il backend `file`; con
   `--vault keychain` esplicito è un errore d'uso (exit 2).
7. Codici d'uscita: 2 uso (clap, `--json` su un comando di scrittura); 3 non trovato/ambiguo; 4 validazione e input
   che renderebbe invalidi documento o config; 5 vault (anche segreti rimasti dopo un salvataggio riuscito, con
   avviso); 6 connessione prima del lancio; 1 il resto (inclusi riferimenti senza `--force`, cartella non vuota
   senza `-r`, `ModifiedExternally`, `DocumentMissing`); altrimenti il codice del client.
8. `relaunch_args` contiene anche i valori arrivati da variabili d'ambiente, con percorsi assoluti;
   `PORTOLANO_VAULT_PASSWORD` non si passa mai.
9. `import --verbose`: non offerto (l'importer conserva negli `items` solo i non `Imported`); limite annotato.
10. `init --force` sovrascrive il documento (resta il `.bak`) e non tocca il vault: i segreti del vecchio documento
    restano nel vault; da documentare nel README.
- Limiti annotati: `secret set/clear` non raggiunge le credenziali inline dentro i `settings` (es. gateway RDP
  importato) e l'`update` dell'import non le conserva; `config show` mostra le sezioni dei protocolli solo se
  presenti nel file.

### DEC-023 – Master password del vault mai nell'ambiente dei figli; CLI in italiano (decise dal PM)
1. **Problema** (revisione di WP6): `PORTOLANO_VAULT_PASSWORD`, letta dalla CLI, restava nell'ambiente ereditato da
   `ssh`, FreeRDP, `ssh-add` e terminale (§1.1 lo vieta). **Decisione**: il nome della variabile diventa una costante
   pubblica del core (`portolano_core::vault::MASTER_PASSWORD_ENV`), usata dalla CLI; `portolano-connectors` la toglie
   (`env_remove`) dall'ambiente di **ogni** processo figlio che lancia. Test con una sonda che fallisce se la variabile
   è presente. Eccezione di proprietà: WP6 modifica per questo `vault/mod.rs` del core e `exec.rs` dei connettori.
2. **Messaggi della CLI**: gli errori d'uso e l'help di clap vanno in italiano (§10.3): `try_parse`, traduzione dei
   tipi di errore principali mantenendo l'exit 2, intestazioni e descrizioni dei flag di aiuto in italiano.

### DEC-024 – Modello di fiducia e indurimento (dalla revisione di sicurezza, decise dal PM)
- **Modello di fiducia**: il documento può arrivare da altri (repo condiviso, import Royal) e **non** è fidato quanto
  `~/.ssh/config`. La configurazione (`config.toml`) e i processi dello stesso utente sono dentro il perimetro di
  fiducia, come per gli helper di credenziali di git: un processo dell'utente che riscrive la config può ottenere i
  segreti, e questo rischio residuo è accettato e documentato nel README.
1. **Opzioni ssh pericolose**: `SshSettings.options` rifiuta (in `validate_settings`, quindi in `add`/`edit`, e come
   errore in `validate` e in `connect` per documenti scritti a mano o importati) le opzioni che eseguono comandi o
   cambiano ambiente/agent: `ProxyCommand`, `ProxyJump` (si usa `jump_hosts`), `LocalCommand`, `PermitLocalCommand`,
   `KnownHostsCommand`, `PKCS11Provider`, `SecurityKeyProvider`, `ProxyUseFdpass`, `SendEnv`, `SetEnv`, `Include`,
   `Match`, `IdentityAgent`, `ControlPath`, `ControlMaster`, `RemoteCommand`, `ForwardAgent` (si usa
   `agent_forwarding`), confronto senza distinguere maiuscole. Chi ne ha bisogno le mette nel proprio `~/.ssh/config`.
2. **Programmi sostituiti in config**: `[ssh] program` e `[rdp] freerdp_program` devono essere percorsi assoluti a file
   regolari non scrivibili dal gruppo o da altri; altrimenti `connect` rifiuta con errore chiaro. Rischio residuo
   (stesso utente) documentato.
3. **Caratteri di controllo**: l'output della CLI (`tree`, `list`, `show`, `validate`, report d'import, `connect
   --print`) li rende visibili (es. `\u{1b}`) invece di emetterli; `validate` segnala con un Warning
   `control_characters` nomi, host e utenti che li contengono; host e utente di destinazione SSH rifiutano gli stessi
   caratteri vietati dei jump (DEC sul `-J`) e i caratteri di controllo. Requisito documentato: OpenSSH ≥ 8.4.
4. **Ciphertext Royal con nomi non previsti**: oltre al riconoscimento per nome, l'importer tratta come cifrato
   (scartato, nodo `Partial`) un valore base64 che decodifica a ≥ 32 byte con lunghezza multipla di 16, nei campi che
   non sono note né immagini (D3).
5. **Memoria**: le letture di segreti da stdin (`--password-stdin`, `--key-stdin`) e le risposte askpass usano buffer
   preallocati che si azzerano, con un limite di dimensione; la master password presa dall'ambiente resta nel blocco
   environ del processo (limite documentato).
6. `RawField`/`RawObject` dell'importer con `Debug` manuale che non mostra i valori.
7. Master password del vault su file: minimo 12 caratteri alla creazione.
- Nota per la FASE 2: le icone SVG importate vanno mostrate solo come `<img>`, mai inserite nel DOM.

### DEC-025 – FreeRDP che deve chiedere una password (dal report di WP7, decisa dal PM)
- **Problema**: senza `--wait` FreeRDP è staccato con stdin vuoto (o chiuso dopo la password), quindi non può chiedere
  all'utente la password mancante della destinazione o quella del gateway con credenziale diversa.
- **Decisione**: quando FreeRDP dovrà chiedere qualcosa (nessuna password per la destinazione, oppure gateway con
  credenziale diversa da quella della destinazione), il piano lo esegue in primo piano (`wait = true`, terminale
  ereditato) con un warning che lo spiega; negli altri casi resta staccato. Comportamento da confermare nella verifica
  manuale dell'utente.

### DEC-026 – Opzioni ssh ammesse invece che vietate, e rifiniture dell'indurimento (revisione di WP8, decise dal PM)
1. **Lista di opzioni ammesse** (sostituisce l'elenco di divieti di DEC-024.1): la revisione ha trovato alias e opzioni
   non elencate che eseguono programmi (`SmartcardDevice`, `XAuthLocation`) o aprono la rete dell'utente e
   silenziano il controllo della host key (`RemoteForward`, `DynamicForward`, `StrictHostKeyChecking=no`, …). Una lista
   di divieti insegue sempre nuove parole chiave: `SshSettings.options` accetta **solo** opzioni di un elenco chiuso
   che non eseguono comandi, non aprono inoltri o tunnel, non cambiano destinazione, utente, porta, agent, ambiente o
   file letti, e non indeboliscono la verifica della host key. Esempi: `IdentityFile` e `IdentitiesOnly` (DEC-022.2),
   `ConnectTimeout`, `ConnectionAttempts`, `ServerAliveCountMax`, `TCPKeepAlive`, `PreferredAuthentications`,
   `PubkeyAuthentication`, `PasswordAuthentication`, `KbdInteractiveAuthentication`, gli algoritmi (`Ciphers`,
   `MACs`, `KexAlgorithms`, `HostKeyAlgorithms`, `PubkeyAcceptedAlgorithms`), `Compression`, `LogLevel`,
   `RequestTTY`, `AddKeysToAgent`, `CheckHostIP`, `VisualHostKey`, `AddressFamily`; `StrictHostKeyChecking` solo con
   `yes`, `ask` o `accept-new`. L'elenco definitivo, con il motivo di ciascuna voce, sta nel codice. Tutto il resto va
   nel `~/.ssh/config` dell'utente.
2. **Utente di destinazione SSH**: allineato a OpenSSH (`valid_ruser`): ammessi lo spazio non seguito da `-` e il
   backslash non finale (es. `DOMINIO\utente` per server Windows); restano vietati i metacaratteri della shell e i
   caratteri di controllo. Gli utenti e gli host dei jump mantengono la regola più severa (`-J` è separato da
   virgole).
3. **Programmi in config** (DEC-024.2 rafforzata come `safe_path()` di OpenSSH): il file e tutte le directory del suo
   percorso (anche dopo i symlink) devono appartenere all'utente o a root e non essere scrivibili da gruppo o altri.
   Un `[ssh] program` non valido non impedisce le connessioni RDP e viceversa: l'errore riguarda solo il protocollo
   usato.
4. **Output**: anche l'output `--json` rende visibili DEL e i caratteri di controllo C1 (serde_json esegue l'escape
   solo di U+0000–U+001F); anche i controlli bidi (U+202A–U+202E, U+2066–U+2069, U+200E/F, U+061C) sono resi visibili.
5. **Help in italiano**: la localizzazione dell'help (intestazioni "Opzioni globali", "Valori ammessi",
   "predefinito") è un'estensione di DEC-023.2; restano in inglese `[OPTIONS]` e `[env: …]` (limite di clap).
6. Il prompt della nuova master password indica il minimo di 12 caratteri.
- **Da verificare dal vivo** (DEC-025): con password della destinazione su stdin e gateway con credenziale diversa,
  FreeRDP potrebbe leggere anche la password del gateway da stdin (chiuso) o chiederla con una finestra grafica.

### DEC-027 – Avvio della FASE 2 (UI): stack e mock (decisione dell'utente, 2026-11-11)
- **Stack confermato dall'utente**: app desktop **Tauri v2** (Rust) che usa i crate esistenti (`portolano-ops` in
  testa) + interfaccia **React + TypeScript**. Valutato Flutter e scartato: l'RDP integrato si farà con **IronRDP**
  (Rust, con client web WASM/canvas), che in Tauri si integra direttamente; con Flutter servirebbe un bridge
  Rust↔Dart per tutto il core e per l'RDP, e il mock HTML/CSS andrebbe ricostruito.
- **Mock**: quello in `docs/ui/project/` è definitivo; le correzioni elencate in `docs/ui/NOTE.md` non vengono
  riportate nel mock ma integrate direttamente nella specifica della UI (`docs/SPEC-UI.md`).
- **RDP integrato**: resta un passo successivo alla UI (DEC-013), ma la UI prevede fin da ora lo spazio per il
  pannello RDP nelle tab di sessione, così l'aggiunta non cambierà la struttura.
- **Metodo**: come per la FASE 1/2a: specifica (`docs/SPEC-UI.md`) + prompt PM, implementazione con sottoagenti in
  worktree, revisione indipendente prima di ogni merge, quality gate estesi al frontend.

### DEC-028 – Esito dei punti incerti della ricognizione (prove di UI-WP0, decise dal PM)
1. **Sidecar e `--config`**: confermato SPEC-UI §4.10. `externalBin` solo in `tauri.bundle.json`; nel bundle
   `Contents/MacOS/portolano` sta accanto all'app, entrambi firmati ad hoc con hardened runtime, e
   `codesign --verify --deep --strict` passa. I gate Rust passano senza la cartella `binaries/`.
2. **Askpass su `/dev/tty` nella PTY**: funziona (conferma della host key e prompt sconosciuto senza eco, test
   `crates/portolano-app/tests/askpass_tty.rs`). Il client askpass però stampa il prompt nascosto **prima** di
   spegnere l'eco (comportamento di `rpassword`), quindi un input incollato subito dopo il prompt può comparire in
   chiaro. **Decisione**: in UI-WP3 il client askpass spegne l'eco prima di scrivere il prompt e la riaccende anche in
   caso di errore, con un test; il comportamento resta identico per la CLI.
3. **`'unsafe-inline'` negli stili**: resta necessario solo in `style-src` (xterm 6 con renderer DOM produce 14
   violazioni senza; i colori del tema si perdono). `script-src` resta `'self'`. Si aggiunge
   `"dangerousDisableAssetCspModification": ["style-src"]`, perché il nonce che Tauri aggiungerebbe a `style-src`
   farebbe ignorare `'unsafe-inline'` a WebKit. Da verificare nel bundle reale nella verifica finale.
4. **TIFF e PDF in `<img>`** da `portolano-icon://`: WKWebView li mostra (provato in `tauri dev`). Il segnaposto serve
   solo per formati non riconosciuti o file illeggibili.
5. **Permessi**: `core:event:default`, `core:window:default`, `core:window:allow-start-dragging`,
   `opener:allow-open-url` limitato a `http(s)://*` e i permessi dei comandi dell'app. **Nessun permesso del plugin
   dialog**: tutti i dialoghi dell'interfaccia sono componenti React e i percorsi li sceglie Rust (§4.6), quindi
   `dialog:allow-message` si toglie. Modalità d'errore di tauri-specta: `ErrorHandlingMode::Result`.
6. **Prestazioni del vetro**: misura preliminare, non affidabile (la webview ha smesso di produrre frame dopo 51
   frame): canvas animato e 3 pannelli `blur(18px)` a 1280×800, DPR 2, p50 33 ms, p95 41 ms. **Decisione**: UI-WP1
   ferma l'animazione dello sfondo quando la finestra non è visibile o non ha il focus, rispetta
   `prefers-reduced-motion` e l'interruttore di §6, e limita l'animazione a 30 fps; il PM rimisura con Web Inspector
   al primo checkpoint visivo prima di confermare i valori di blur.
7. **Bundle**: `Portolano.app` 18,5 MiB, `.dmg` 6,0 MiB. La prova del Keychain con l'app firmata ad hoc resta un test
   manuale dell'utente (SPEC-UI §9).
- **Contatori `usize`** nei tipi di ops e import: specta-typescript li rifiuta. Si annotano con
  `#[cfg_attr(feature = "specta", specta(type = u32))]` (nessun DTO duplicato; i conteggi reali sono molto sotto il
  limite) e un test dell'app esporta tutti i tipi di §3.5, così un tipo non esportabile emerge subito. Non si usa
  `dangerously_cast_bigints_to_number()`.
- **Icone personalizzate**: lo schema `portolano-icon://` serve solo file regolari (niente symlink), entro un limite
  di dimensione, e solo se lo SHA-256 dei byte coincide con il nome; controllo dell'hash e tipi MIME sono quelli del
  core, non duplicati nell'app (revisione di UI-WP0).
- **CSP in sviluppo**: in `tauri dev` non è stato possibile verificare che `devCsp` venga applicata; la CSP valida è
  quella del bundle, verificata nella verifica finale. Gli e2e servono già le pagine con la CSP di `tauri.conf.json` e
  falliscono a ogni violazione.

### DEC-029 – Proprietà dei file e dipendenze dell'ondata B (decise dal PM, 2026-11-12)
- **Dubbio**: SPEC-UI §8 non assegna `frontend/src/ipc/**`, il finto backend, `main.tsx`, `i18n/` per area e le icone
  dell'app; UI-WP3 dipende da `AppState` e dalla registrazione dei comandi, che UI-WP2 scrive in parallelo, e dai
  componenti di UI-WP1 (`Terminal`, `Tabs`).
1. **UI-WP1** possiede anche `frontend/src/gallery/**`, l'innesto di `?gallery` in `main.tsx`, le utilità
   `test/render.tsx` e `test/setup.ts`, gli e2e della galleria e della misura del vetro (con lo script `perf:glass`)
   e `crates/portolano-app/icons/**` (icona dell'app dal logo, ambiguità 3).
2. **UI-WP2** possiede anche `frontend/src/bindings.ts`, `frontend/src/ipc/**` (tranne il trasporto delle sessioni)
   e il finto backend in memoria `frontend/src/test/fakeBackend*.ts`, che risponde a tutti i comandi con la semantica
   del Rust ed è la base dei test dell'ondata C. Fra i comandi di "Connessione" di §4.3 fa solo `connect_preview` e
   `login_request`; `open_session`, `session_*`, `open_in_terminal` ed evento `session-ended` sono di UI-WP3.
3. **UI-WP3** lavora in **due fasi**: la prima, in parallelo, con `SessionManager`, tipi di sessione, canali, la
   correzione DEC-028.2 del client askpass e la parte del frontend che non usa componenti (trasporto dietro
   un'interfaccia e quello finto, store, registro delle viste); la seconda, dopo il merge di UI-WP1 e UI-WP2, con
   i comandi Tauri sopra l'`AppState` di UI-WP2 e le viste costruite con i componenti di UI-WP1. Le righe
   d'integrazione (`lib.rs`, `state.rs`, `commands/mod.rs`, `build.rs`, capability, bindings) le aggiunge UI-WP3 in
   fase 2. L'ordine di merge resta WP1 → WP2 → WP3.
4. **Icone builtin**: nomi fissati qui, in inglese kebab-case (sono dati del documento: `Icon::Builtin { name }`),
   con le etichette italiane nell'interfaccia. Fonte nel backend (UI-WP2, esportata come costante nei bindings) e
   mappa nome → componente Lucide nel frontend (UI-WP1), allineate da un test:
   `server`, `desktop`, `laptop`, `database`, `terminal`, `cloud`, `network`, `router`, `globe`, `key`, `lock`,
   `shield`, `folder`, `hard-drive`, `cpu`, `container`, `box`, `building`, `home`, `user`, `users`, `mail`,
   `printer`, `phone`, `wifi`, `git-branch`, `code`, `settings`, `star`, `tag`.
5. **i18n per area**: `frontend/src/i18n/<area>.ts`, composti in `texts` da `i18n/it.ts` (struttura di UI-WP1);
   ogni WP aggiunge il proprio file e una riga in `it.ts`. I conflitti su quella riga e sui file generati
   (`bindings.ts`, `permissions/autogenerated`) li risolve il PM al merge, rigenerando i file generati.
6. **Sfondo senza focus**: fermo (DEC-028.6), non al 30% della velocità come nell'inventario §3.1.

### DEC-030 – Domande del piano di UI-WP3 (decise dal PM, 2026-11-12)
1. **Eco dell'askpass (DEC-028.2)**: `portolano-connectors` dipende da `nix` (stessa versione 0.28 già nel lockfile
   tramite `portable-pty`, feature `term` e `signal`) per spegnere l'eco prima del prompt e ripristinarlo anche alla
   ricezione di SIGINT/SIGTERM/SIGHUP/SIGQUIT (schema di `readpassphrase` di OpenSSH); il client askpass non usa più
   `rpassword`, che resta nella CLI. `unsafe` resta vietato.
2. `pub mod sessions;` in `crates/portolano-app/src/lib.rs` già in fase 1, così il codice si compila e si testa;
   il conflitto con UI-WP2 su quella riga lo risolve il PM al merge.
3. **Password su stdin in una sessione terminale** (FreeRDP in primo piano con password della destinazione salvata e
   gateway con un'altra credenziale, DEC-025): nell'app non si scrive un segreto nella PTY (finirebbe nell'eco verso il
   frontend). `open_session` rifiuta con un errore chiaro che indica "Apri in terminale esterno", dove vale il
   comportamento della CLI. Limite annotato in `progress.md`.
4. **Tipo di sessione** ricavato dalla forma del piano in una funzione testata di `sessions/`: SSH → `terminal`; RDP
   con file temporaneo (Windows App) → `external`; `Run` staccato → `rdp-external`; `Run` in primo piano →
   `terminal`. `LaunchPlan` non cambia.
5. **`open_session(node, options, login?, size)`** riceve anche la dimensione iniziale del terminale (`cols`, `rows`)
   e restituisce `{ id, kind }`: il frontend sa quale vista montare e per RDP il tipo lo decide il backend.
6. **Revisione della fase 1**: lo stdin del segreto di FreeRDP lo scrive un metodo
   `PreparedLaunch::write_stdin_secret` dei connettori (eccezione di proprietà su `exec.rs` per UI-WP3), così l'app
   non espone mai il valore; mentre l'eco è spento anche `SIGTSTP`, `SIGTTIN` e `SIGTTOU` restano bloccati e arrivano
   dopo il ripristino del terminale (Ctrl-Z non sospende il processo con l'eco spento); il log di FreeRDP resta
   aperto per descrittore per tutta la sessione, perché la pulizia dei temporanei (10 minuti) non lo cancelli.

### DEC-031 – Revisione di UI-WP2 (decise dal PM, 2026-11-12)
1. **Icone oltre `MAX_ICON_BYTES` nell'import**: non fanno fallire l'import. L'importer Royal le scarta già nella
   mappatura, come un formato non riconosciuto: valore in `extra`, nodo `Partial` con motivo nel report, visibile
   anche nell'anteprima e in `--dry-run` (eccezione di proprietà su `portolano-import` per UI-WP2).
2. **Annullamento di un'eliminazione**: ripristina solo ciò che è ancora nello stato lasciato dall'eliminazione (la
   credenziale ancora `Prompt`, i percorsi dei `settings` ancora col valore dopo lo stacco); le modifiche fatte nel
   frattempo restano e i nodi lasciati come sono si riportano nell'esito. Un annullamento fallito per un errore
   recuperabile (`ModifiedExternally`, `NameTaken`, I/O) rimette l'eliminazione fra quelle in sospeso.
3. **"Duplica"**: nessun riferimento esistente deve cambiare risoluzione e la copia deve usare le proprie credenziali.
   I `ByName` interni alla copia (anche nei `settings`) che risolvono a una credenziale copiata diventano `ById` verso
   la copia; **ogni** credenziale copiata, radice compresa, riceve un nome " (copia)", " (copia 2)"… che, senza
   distinzione di maiuscole, non è il nome di alcun nodo né un nome cercato da un `ByName` (anche pendente), e l'esito
   elenca le rinomine (regola estesa nel secondo giro di revisione: rinominare solo i bersagli lasciava casi ambigui).
   La copia non eredita `source` (non è un nodo importato).
4. **Percorso della chiave SSH (`keyFile`)**: è un dato del documento passato a `ssh`, che l'app non apre mai: è
   ammesso come testo (eccezione a SPEC-UI §1.5, validato: assoluto o `~/`, niente caratteri di controllo); in più
   `choose_key_file` apre il dialogo nativo e restituisce il percorso scelto, per il bottone "Sfoglia…".
5. **QueryClient**: `ipc/` esporta `createQueryClient()` con `networkMode: "always"` e `retry: false` (backend
   locale via IPC: niente pausa "offline", errori deterministici subito); `main.tsx` e `test/render.tsx` lo usano.
6. **Nome vuoto**: `add_node`/`edit_node` rispondono `invalid` con il campo `name`.
7. Il calcolo degli "ereditati" dell'anteprima d'eliminazione sta in `portolano-ops` (campo di `DeletePreview`),
   non nell'app.

### DEC-032 – Design system: contrasto, testo del documento e tastiera (UI-WP1, decise dal PM, 2026-11-12)
1. **Correzioni di contrasto** rispetto all'inventario (SPEC-UI §5.2, inventario §7), stessa tinta, verificate dal
   test `contrastPairs`:

   | Token | Inventario | Valore | Rapporto |
   |---|---|---|---|
   | `--color-accent` (riempimento) | `#2F7D5B` | `#2B7454` | testo sopra 5,00:1 |
   | `--color-accent-hover` | `#38916A` (più chiaro) | `#25664A` (più scuro) | 6,05:1 |
   | `--color-error-text` | `#E5695F` | `#EE8279` (il rosso originale resta per riempimenti, bordi e marcatori) | ≥ 4,5:1 |
   | `--color-text-unsupported` | `#8A8479` | `#A39D92` (l'originale resta per le icone) | ≥ 4,5:1 |
   | `--color-border-control` | alfa .16 | `rgba(255,245,225,.42)` | ≥ 3:1 |
   | `--color-toggle-track-off` | alfa .16 | `rgba(255,255,255,.34)` | 3,10 pannello, 3,08 dialogo |
   | `--color-toggle-track-on` (nuovo) | accento | `#2F7D5B` (l'accento originale) | 3,32 pannello, 3,18 dialogo |
2. **Testo del documento**: ogni componente che riceve testo che può venire dal documento lo rende visibile da sé
   con `visibleText` (idempotente); i chiamanti non devono ricordarsene (SPEC-UI §1.3).
3. **Riduci movimento**: lo spinner resta come pulsazione d'opacità (indicatore essenziale); il resto diventa
   dissolvenze.
4. **Aperto – Tab in WebKit**: come Safari, WKWebView con Tab raggiunge solo i campi di testo, a meno che l'utente non
   abbia attivato la navigazione da tastiera di macOS; gli e2e usano Option+Tab. Per SPEC-UI §1.6 l'app deve
   raggiungere tutti i controlli con Tab: da risolvere lato Rust (preferenza di WKWebView) o, se impossibile, da
   documentare nel README. Assegnato all'ondata C (UI-WP4, che possiede `app/` e le scorciatoie), con verifica in
   `tauri dev`.
5. **Screenshot**: WebKit headless di Playwright non disegna `backdrop-filter`; il vetro si valuta in `tauri dev`.

### DEC-033 – Revisione di UI-WP3 (decise dal PM, 2026-11-13)
1. **"Apri in terminale esterno" per RDP**: con FreeRDP il piano RDP con `new_window` riapre `portolano connect @<id>`
   in una nuova finestra del terminale (lo stesso passo `OpenInTerminal` di SSH, con `relaunch_args`), dove vale il
   comportamento della CLI (DEC-025, DEC-030.3). Vale anche per `portolano connect --new-window` della CLI, che prima
   ignorava l'opzione per RDP con un avviso. Con Windows App la nuova finestra non ha senso: `open_in_terminal`
   rifiuta con un errore chiaro ogni piano che non termina con `OpenInTerminal`. Eccezione di proprietà su
   `portolano-connectors/src/rdp/**` per UI-WP3.
2. **Ordine di input e ridimensionamenti**: il trasporto del frontend serializza per sessione (una chiamata alla
   volta, l'input in attesa accorpato, del ridimensionamento conta solo l'ultimo), così la PTY riceve i tasti in ordine.
3. **"Riprova"**: riapre con le stesse opzioni (non segrete) e lascia all'host la richiesta di un nuovo login per
   "chiedi all'avvio"; la nuova sessione sostituisce la vecchia **al suo posto** nelle tab e resta selezionata; se la
   riapertura fallisce la tab resta, con l'errore.
4. **Schede RDP e Windows App** come nel mock: vetro, raggio 18, larghezze con token semantici nuovi
   (`--width-session-card` 520 px, `--width-session-failure` 560 px; eccezione su `design/tokens.ts` per UI-WP3).
   Durante la connessione il bottone è "Chiudi", "Disconnetti" solo a sessione connessa (come il mock).
5. Il codice d'uscita di un processo ucciso da un segnale è 128 + n, come nella CLI; la nuova finestra riceve anche
   `--vault`/`--vault-file` dell'app (DEC-004); il sidecar si richiede solo ai piani che lo usano.
6. Limite annotato: con SIGTTIN bloccato (DEC-030.6), il client askpass lanciato in background (`&`) riceve EIO
   invece di fermarsi fino al primo piano.
7. Deviazione minore dal mock: la tab RDP mostra il client come "FreeRDP" e non "FreeRDP (automatico)", perché il
   piano non dice se il client viene da `auto` o è stato imposto.
8. **"Riprova"** con "chiedi all'avvio": il controller delle sessioni chiede il nuovo login all'host (`onRetry`), che
   in UI-WP4 lo ottiene con `login_request` e il dialogo delle credenziali; il login non viene mai conservato.

### DEC-034 – xterm.js e `freezePrototype` (deciso dal PM al checkpoint visivo 1, 2026-11-13)
- **Problema** (trovato dall'utente in `tauri dev`: galleria nera): con `freezePrototype: true` (SPEC-UI §4.8) Tauri
  congela `Object.prototype` prima della pagina; `@xterm/xterm` 6.0.0 (codice di VS Code) esegue al caricamento
  `o.toString = s` su un oggetto normale, che con il prototipo congelato fallisce ("Attempted to assign to readonly
  property"). Ogni schermata con il terminale si romperebbe anche nel bundle. Gli e2e non lo vedevano perché non
  simulano `freezePrototype`. Non esiste una versione stabile corretta (ultima 6.0.0; 6.1 solo beta).
- **Decisione**: `freezePrototype` resta. Una trasformazione di build mirata (plugin di Vite, valida anche per il
  pre-bundling delle dipendenze in sviluppo) sostituisce quell'assegnazione con `Object.defineProperty` nel solo
  modulo di xterm, e fa fallire il build se lo schema non compare esattamente come previsto (un aggiornamento di
  xterm non passa in silenzio). Gli e2e congelano `Object.prototype` prima della pagina, come Tauri, così ogni
  libreria incompatibile emerge nei test.
- **Alternativa scartata**: togliere `freezePrototype`, che rinuncia a una difesa contro l'inquinamento dei prototipi.
- Limite: il controllo del plugin scatta solo sul file `lib/xterm.mjs`; se una versione futura di xterm cambiasse
  file, a segnalarlo sarebbero gli e2e con il prototipo congelato (la versione resta fissata a 6.0.0). Il plugin vive
  in `frontend/src/build/` (codice del solo build, fuori dal bundle), aggiunto a SPEC-UI §5.1.

### DEC-035 – Checkpoint visivo 1 approvato; piano dell'ondata C (2026-11-16)
- **Checkpoint 1**: dopo la correzione di DEC-034 l'utente ha risposto "vai": aspetto della galleria e delle tab di
  sessione approvato senza correzioni. La misura del vetro in WKWebView (DEC-028.6) non è stata fornita: i valori di
  blur restano quelli dell'inventario e la misura si ripete al checkpoint visivo 2.
- **Proprietà dei file dell'ondata C** (SPEC-UI §8 non assegna `state/` né il montaggio delle funzioni nella cornice):
  1. **UI-WP4** possiede anche `frontend/src/state/**` (stato dell'interfaccia: selezione, tab, pannelli, toast,
     preferenze) e definisce i **punti d'aggancio** della cornice: un insieme tipizzato di richieste (apri l'editor per
     aggiungere/modificare, chiedi una password per un nodo e un campo, sblocca o crea il vault, chiedi le credenziali
     all'avvio, apri l'import, apri la validazione, apri le preferenze) che la barra, l'albero, il dettaglio, il menu
     nativo e le scorciatoie emettono, e un registro dove una funzione dichiara il componente che le serve. Senza
     registrazione la richiesta non è offerta (bottone disattivato), non c'è codice segnaposto. Fa anche la conferma
     d'eliminazione (inventario §5.11), parte del flusso di eliminazione di §8, e il tasto Tab in WKWebView
     (DEC-032.4), con l'eccezione di proprietà sulla configurazione della finestra in `crates/portolano-app`.
  2. **UI-WP5** e **UI-WP6** lavorano in **due fasi** come UI-WP3: prima le proprie funzioni, autonome, con test,
     galleria/e2e sul finto backend; poi, dopo il merge di UI-WP4, `git merge main` e la registrazione nei punti
     d'aggancio (righe d'integrazione in `app/` e `state/` concesse). Ordine di merge invariato: WP4 → WP5 → WP6.
  3. Il dialogo delle credenziali all'avvio (DEC-016.3) è di UI-WP5; lo usano la connessione di UI-WP4 e "Riprova"
     delle sessioni (`onRetry`, DEC-033.8).

### DEC-036 – Piano di UI-WP4 (decise dal PM, 2026-11-16)
1. **Tab in WKWebView** (chiude in parte DEC-032.4): `wry` 0.57 imposta già `tabFocusesLinks = YES` su ogni
   WKWebView di macOS, che fa raggiungere con Tab tutti i controlli; il limite visto negli e2e è di Playwright WebKit.
   Nessuna modifica al Rust; verifica dal vivo in `tauri dev` al checkpoint visivo 2.
2. **Finto backend per gli e2e della cornice**: `installFakeBackend()` accetta uno stato iniziale impostato dal test
   (nessun documento aperto, risposte dei dialoghi nativi) e il trasporto finto delle sessioni uno scenario di riserva
   per i nodi sconosciuti; eccezione di proprietà su `frontend/src/test/fakeBackend.ts` e `fakeSessions.ts` per UI-WP4.
3. Con lo `StatusScreen` sostituito si tolgono `i18n/status.ts` e `e2e/status.spec.ts`; il controllo dei font inclusi
   passa all'e2e della finestra principale.

### DEC-037 – Piano di UI-WP6 (decise dal PM, 2026-11-16)
1. **e2e dell'import**: il meccanismo per impostare lo stato iniziale del finto backend è di UI-WP4 (DEC-036.2). In
   fase 1 UI-WP6 prova i flussi con Vitest (stato preparato nel test) e con e2e a dati fissi nella galleria; gli e2e dei
   flussi completi vanno in fase 2. UI-WP6 arricchisce i dati d'import del finto (almeno tre richieste di password, un
   file illeggibile che fa fallire `import_preview` con `io`) con un'eccezione sul solo modulo d'import del finto.
2. **Dal report al nodo**: il DTO dell'albero porta `sourceId` (facoltativo) dei nodi importati, nel backend e nel
   finto; il frontend cerca il nodo sotto la radice dell'import e poi in tutto l'albero. Eccezione di proprietà per
   UI-WP6 sul DTO dell'albero in `crates/portolano-app/src/dto/`, sui suoi test e sui bindings rigenerati.
3. **Trascinamento del file**: in Tauri il drop di file arriva al Rust e il frontend non passa percorsi; il passo 1
   s'intitola "Scegli il documento di Royal TSX" e apre il dialogo nativo. Il trascinamento con un gestore in Rust è
   una miglioria annotata in `progress.md`.
4. Le password dell'import restano in un `ref` del wizard fino a `import_apply`, che le vuole tutte insieme (API in due
   fasi di DEC-031); il `ref` si svuota dopo ogni tentativo, alla chiusura e allo smontaggio. Limite documentato: se
   l'applicazione fallisce vanno riscritte.

### DEC-038 – Piano di UI-WP5 (decise dal PM, 2026-11-16)
1. **`NodePicker` per cartelle e radice**: serve all'editor ("Posizione · Cambia…"), a "Sposta in…" (UI-WP4) e alla
   destinazione dell'import (UI-WP6). Lo aggiunge su `main` un piccolo lavoro separato (prop facoltativa per scegliere
   le cartelle, anche vuote, e la "Radice del documento"), compatibile con l'uso attuale; i tre WP la incorporano con
   `git merge main`.
2. **Segreti in staging dell'editor**: fra "Imposta" e "Salva" stanno in un contenitore privato e non reattivo
   dell'editor (mai in react-hook-form, Zustand, Query, DOM); la forma conosce solo il segno "da impostare/da
   cancellare". Il contenitore si svuota a ogni Salva, riuscito o no (in caso d'errore: "Le password impostate non
   sono state salvate: impostale di nuovo"), con Annulla, alla chiusura e allo smontaggio.
3. **Anteprima della credenziale** nel selettore: "Eredita" e "Da una credenziale" dai dati di `node_details`; "Per
   nome" dalle credenziali dell'albero con la regola di SPEC §4.3 (nome esatto, poi senza maiuscole). È solo
   un'anteprima; decide il backend al salvataggio (deviazione minima da SPEC-UI §2, commentata nel codice).
4. **Credenziale del gateway RDP**: il selettore offre Eredita, Nessuna, Da una credenziale, Per nome; una spec
   Inline o Prompt già presente (da import) si mostra e resta com'è finché non la si cambia (limite di DEC-022).
5. **Chiave privata nel vault**: il dialogo usa una `<textarea>` mascherata (`-webkit-text-security`, autocompletamento
   e controllo ortografico spenti) per conservare gli a capo, con lo stesso staging.
6. La riga del titolo della sezione in `i18n/gallery.ts` fa parte della registrazione nella galleria.

### DEC-039 – Revisione della fase 1 di UI-WP6 (decise dal PM, 2026-11-16)
1. **Conteggi per tipo del report d'import**: il frontend non ricopia `classify` dell'importer (SPEC-UI §2). Il report
   di `portolano-import` porta, per ogni tipo sorgente, il tipo di nodo in cui viene mappato (o i conteggi per tipo di
   nodo), e il conteggio degli elementi del cestino senza il contenitore `RoyalTrash`. Eccezione di proprietà per
   UI-WP6 sul report di `portolano-import` (con i test della CLI che ne dipendono), sui bindings e sul finto.
2. **Motivi del report neutri**: il motivo di una password non importata non cita un comando della CLI ("impostala
   dal nodo"), perché lo stesso report compare nella CLI e nell'app; eccezione sul testo in
   `portolano-import/src/royal/map/context.rs`.
3. "Errore" sui conflitti: il suggerimento non promette l'elenco dei nodi in conflitto (che l'errore non porta).
4. Percorsi del report e delle richieste mostrati con il separatore del glossario (" / ") da un unico helper di
   presentazione.
5. Le uscite dal perimetro del finto (`fakeBackendMisc.ts` che riesporta l'import, una riga di
   `fakeBackend.test.ts`) sono approvate.

### DEC-040 – Revisione della fase 1 di UI-WP5 (decise dal PM, 2026-11-16)
1. **Submit dei dialoghi annidati**: il `<form>` di `Dialog` (UI-WP1) ferma la propagazione dell'evento `submit`, che
   in React risale l'albero dei componenti anche attraverso i portal (un "Fatto" nel selettore di credenziale salvava
   l'editor); l'editor accetta solo il proprio submit. Eccezione di proprietà su `components/Dialog.tsx` per UI-WP5.
2. **Spostamento atomico nell'editor**: `edit_node` riceve anche la cartella di destinazione (facoltativa) e la
   applica nello stesso salvataggio, con il controllo del nome finale nella destinazione finale; il frontend invia un
   solo comando. Eccezione su `portolano-ops/src/nodes`, sui DTO d'ingresso dell'app e sui bindings.
3. **Errori strutturati sulle impostazioni dei protocolli**: la validazione dei `settings` restituisce la chiave
   dell'impostazione (e il nome dell'opzione ssh rifiutata) come dati, e `IpcErrorDetails::Invalid` porta un campo come
   `settings.options` / `settings.jump_hosts` con l'opzione; il frontend non legge più il testo del messaggio.
   Eccezione su `portolano-connectors` (validazione dei settings), `portolano-ops` (errore) e `portolano-app`
   (`error.rs`), con i test della CLI che ne dipendono (testi invariati).
4. Se l'utente annulla lo sblocco del vault al Salva, non parte nessun comando e i segreti restano in staging
   (precisazione di DEC-038.2: il contenitore si svuota a ogni Salva **inviato**).
5. Lo stub di `scrollIntoView` per jsdom va in `test/setup.ts` (eccezione); `e2e/editorPage.ts` è approvato.
- Attuazione (approvata dal PM): la cartella di destinazione sta in `EditorChanges` di ops (non in `NodeEdit`, che la
  CLI costruisce per letterale) e in `NodeEditInput.parent?: { id: string | null }` dell'app; `validate_settings` del
  trait `Protocol` restituisce `SettingsError { setting, option, message }` con lo stesso testo di prima, e
  `IpcErrorDetails::Invalid.field` vale `settings.options.<opzione>`, `settings.jump_hosts`, `settings.<chiave>` o
  `settings`.

### DEC-041 – Revisione di UI-WP4 (decise dal PM, 2026-11-16)
1. **Richieste annidate**: una funzione aperta dalla cornice può chiederne un'altra (es. l'editor o l'import che
   chiedono lo sblocco del vault) senza chiudersi: le richieste del codice si impilano sopra quella corrente e quelle a
   risposta (`requestUnlock(): Promise<boolean>`, `requestLogin`) si risolvono al chiamante; una richiesta diretta
   dell'utente con un dialogo già aperto si rifiuta invece di sostituirlo. Le funzioni montate hanno accesso alle
   azioni della finestra.
2. **Vault bloccato**: un comando fallito con `vaultLocked` apre lo sblocco (se registrato) e, a sblocco riuscito,
   ripete il comando; senza registrazione resta il toast.
3. **"Ricrea"** del documento mancante (SPEC-UI §5.4) riscrive nel suo percorso il documento ancora aperto in memoria,
   con un comando nuovo del backend (scrittura atomica sotto lock, come `save`), senza perdere contenuto né lasciare
   segreti orfani. Eccezione di proprietà per UI-WP4 su `crates/portolano-app` (comando, permesso, bindings) e, se
   serve, su `portolano-core::store`.
4. **Nodo non supportato**: niente "Duplica" da nessun punto (inventario §5.3: resta solo "Elimina", più "Sposta in…").
5. **Rotta della sessione e jump host**: il dettaglio del nodo porta dal backend le tappe dei jump (etichette), così il
   frontend non legge la struttura dei `settings` ssh; eccezione sul DTO del dettaglio, sul finto e sui bindings.
6. **Componenti di UI-WP1 toccati da UI-WP4** (eccezioni): `TreeRow` (si accorcia l'host prima del nome), `Toast`
   (il conto alla rovescia di "Annulla" non si ferma oltre la scadenza del backend e quel toast non esce per il limite
   di tre), `ContextMenu` (motivo delle voci disattivate), token nuovi in `design/tokens.ts` per le misure della
   barra laterale e del dettaglio. `e2e/mainWindowPage.ts` per le funzioni di supporto comuni degli e2e.
7. **Tab di sessione dopo un cambio di documento o l'eliminazione del nodo**: restano (i processi girano) con il
   riepilogo della sessione come titolo. Se l'ultimo documento non si apre all'avvio si ripiega sul predefinito.

### DEC-042 – Sblocco del vault solo quando la connessione lo usa (deciso dal PM, 2026-11-16)
- **Problema** (fase 2 di UI-WP5): con il vault su file bloccato la cornice chiedeva lo sblocco prima di **ogni**
  connessione (correzione m7 del secondo giro di UI-WP4), anche per credenziali senza segreti; con "Apri senza
  segreti" la connessione non partiva.
- **Decisione**: Connetti e "Riprova" provano subito; solo se il backend risponde `vaultLocked` la cornice chiede il
  vault (`requestVault`) e ripete **lo stesso tentativo con lo stesso login**, tenuto solo nella chiusura di quella
  chiamata (mai in store), così il login di "Chiedi all'avvio" non si chiede due volte. Senza sblocco resta l'errore.
  Eccezione di proprietà su `frontend/src/app/connections.ts` per UI-WP5.

### DEC-043 – Revisione completa di UI-WP5 (decise dal PM, 2026-11-17)
Elenco delle correzioni in `docs/pm/ui-wp5-correzioni.md`. Decisioni di perimetro e di presentazione:
1. **Finto backend**: `checkSettings` in `test/fakeBackendNodes.ts` (errori `settings.*` come l'app, DEC-040.3) è
   approvato come parte dell'eccezione sul finto di DEC-040.
2. L'utilità di test `renderInWindow.tsx` si sposta da `features/dialogs/` a `frontend/src/test/` (eccezione).
3. **"Avanti" dell'editor resta secondario** (deviazione dall'inventario §4.1, che lo elenca fra i primari): con
   "Salva" disponibile in entrambi i passi (SPEC-UI §5.4) l'azione predefinita è Salva e un secondo bottone primario
   nello stesso piede sarebbe ambiguo. Da mostrare all'utente al checkpoint visivo 2.
4. **Helper di percorsi e albero**: l'editor e i dialoghi usano quelli della cornice in `features/tree/treeModel.ts`
   (DEC-039.4: un solo helper di presentazione dei percorsi), senza copie. Se un helper non è esportato, l'esportazione
   è un'eccezione concessa su quel file.
5. **Spostamento impossibile nell'editor**: l'errore è quello dello spostamento (`InvalidMove`, `NotAFolder`,
   `TooDeep`), non `NameTaken` sul campo nome, perché nessuna rinomina lo renderebbe possibile.
6. Con il vault bloccato l'editor permette di sostituire e cancellare in staging anche un segreto già salvato (lo
   sblocco arriva al Salva); se `components/SecretRow.tsx` richiede una prop per separare il badge dalle azioni, è
   un'eccezione concessa.
7. **Secondo giro – avviso di modifica esterna nell'editor**: si chiude solo alla riuscita di "Ricarica" (non a una
   qualunque rilettura del dettaglio, che il blocco del vault o il ritorno della finestra provocano), così i campi in
   conflitto si segnalano sempre (SPEC-UI §4.4). Eccezione minima su `frontend/src/ipc/mutations.ts` (una
   `mutationKey` sul ricaricamento del documento).
8. **Errori di gruppo**: la descrizione dell'errore va sul controllo che riceve il focus, non su un gruppo senza nome:
   `SegmentedControl`, `ColorPicker`, `CredentialField` e `SecretRow` ricevono, se non l'hanno già, una prop
   facoltativa per `aria-describedby` (eccezione su `components/`, senza cambiare gli altri usi).
9. **Percorsi leggibili**: `features/tree/treeModel.ts` espone un unico helper che unisce nomi con il separatore del
   glossario (usato da `readablePath` e dall'indice dei dialoghi). La copia in `components/NodePicker.tsx` resta
   (un componente non dipende da `features/`): da unificare in UI-WP7 spostando l'helper in un modulo comune.

### DEC-044 – Chiusura di UI-WP6 dopo il merge di UI-WP5 (decise dal PM, 2026-11-17)
1. **Chiave privata nell'import**: la richiesta di una chiave privata (`field.kind` della chiave) usa lo stesso campo
   mascherato a più righe dell'editor (DEC-038.5), riusato e non ricopiato: se il campo vive dentro `SecretDialog`, UI-WP6
   lo estrae in un componente esportato da `frontend/src/features/dialogs/` (eccezione di proprietà), senza cambiare
   il comportamento del dialogo. Le altre richieste restano un campo password a una riga.
2. **e2e "vault bloccato → sblocco → 1 / 3"**: con il dialogo di sblocco vero di UI-WP5 montato nella cornice; il
   `TestUnlockVault` del solo test di fase 1, se non serve più, si toglie.
3. **Esito della chiusura** (controllo del PM sul diff `a23f04b..50aa192`):
   - Campo estratto in `features/dialogs/MaskedKeyField.tsx`, usato da `SecretDialog` e da `PasswordStep`.
     `TestUnlockVault.tsx` è tolto: i test del wizard montano lo sblocco vero.
   - **Correzione della maschera approvata** (`a373731`, cambia l'aspetto del dialogo di UI-WP5 in meglio): prima la
     classe con `-webkit-text-security` stava sul contenitore del campo. In WebKit la proprietà si eredita, quindi anche
     l'etichetta e il messaggio d'errore comparivano a pallini. Ora la maschera vale solo per la `textarea`. Da
     mostrare al checkpoint 2.
   - **Riga fuori perimetro approvata**: `sourceId: null` nel nodo d'esempio di `features/dialogs/treeIndex.test.ts`
     (UI-WP5). Serve solo a far compilare il merge, perché il DTO dell'albero ha `sourceId` da DEC-037.2.
   - **Limiti accettati**:
     - il finto backend non ha richieste di chiave privata: il flusso della chiave è coperto da Vitest e da un esempio
       in galleria con il suo e2e WebKit, ma non da un e2e nella finestra principale;
     - il testo `vaultUnavailable` ("sblocco non ancora disponibile") non si raggiunge più nell'app, resta come difesa:
       si toglie o si riformula in UI-WP7;
     - il dialogo di sblocco annidato sopra il wizard, semitrasparente, lascia leggere il testo sotto di sé: è
       l'aspetto dei dialoghi annidati della cornice (UI-WP1), da valutare al checkpoint 2.

### DEC-045 – Checkpoint visivo 2 approvato; piano dell'ondata D (2026-11-17)
1. **Checkpoint 2**: l'utente ha risposto "vai". Approvati senza correzioni:
   - le schermate di `frontend/e2e-screenshots/{main-window,editor,import,validation}/`;
   - le scelte DEC-043.3 ("Avanti" secondario) e DEC-044.3 (maschera solo sull'area della chiave);
   - i limiti annotati.

   Le verifiche dal vivo in `tauri dev` (Tab in WKWebView, DEC-036.1; misura del vetro, DEC-035) non sono state
   fornite. I valori di blur restano quelli dell'inventario. Entrambe le verifiche passano fra i test manuali del
   rapporto finale.
2. **Ondata D**: UI-WP7 (sviluppo) e la revisione di sicurezza (due revisori in sola lettura, backend e webview)
   partono insieme da `main`.
   - I finding di sicurezza li corregge UI-WP7 nel suo worktree, dopo i propri compiti. Le eccezioni di proprietà
     le concede il PM finding per finding.
   - Il PM aggiorna `progress.md` e `DECISIONS.md` (come nelle ondate precedenti); UI-WP7 scrive il README.
3. **Pulizie affidate a UI-WP7**:
   - l'helper dei percorsi leggibili passa in un modulo comune che `components/` e `features/` possono importare, e
     `NodePicker` lo usa (chiude DEC-043.9);
   - il ramo `vaultUnavailable` del wizard e il suo testo si tolgono: nell'app i dialoghi del vault sono sempre
     registrati, e una richiesta senza registrazione non è offerta (DEC-035);
   - `npm audit` di nuovo (progress.md, ondata B).
4. **E2e mancanti alla DoD** (SPEC-UI §7, §9):
   - un e2e complessivo con segreto sentinella sui flussi che ricevono segreti (password e chiave nell'editor in
     staging, dialogo della password, credenziali all'avvio, sblocco e creazione del vault, password dell'import). Il
     test controlla che il segreto non compaia in risposte IPC ed eventi del finto backend, DOM dopo l'invio,
     `localStorage`/`sessionStorage`, console, cache di TanStack Query;
   - la navigazione con Tab (Option+Tab in WebKit, come `gallery-keyboard.spec.ts`) nella finestra principale, con
     il focus visibile e il focus contenuto nei dialoghi e nel pannello dell'editor.

### DEC-046 – Esito della revisione di sicurezza e della revisione di UI-WP7 (decise dal PM, 2026-11-18)
Correzioni elencate in `docs/pm/ui-wp7-correzioni.md`, tutte affidate a UI-WP7.
1. **Comando del terminale personalizzato** (finding medio, provato):
   - la webview può scrivere `terminal.command` (una riga per `/bin/sh -c`) e farla eseguire con `open_in_terminal`:
     una webview compromessa ottiene l'esecuzione di codice persistente;
   - controllare il primo elemento con `safe_path()` non basta (`/bin/sh -c …` passa);
   - la correzione cambia ciò che l'utente vede nelle Preferenze, quindi la sceglie l'utente.
   - **Scelta dell'utente (2026-11-19): conferma nativa.**
     - Quando la webview salva un `terminal.command` diverso da quello attuale, Rust mostra un dialogo nativo di
       macOS (aperto da Rust, non dalla webview) con il testo esatto del comando, reso visibile. I bottoni sono
       "Annulla" e "Usa questo comando".
     - Senza conferma il valore non si salva: errore "annullato", e il campo torna al comando salvato.
     - La CLI (`portolano config set`) e il valore già presente in `config.toml` non cambiano.
2. **Navigazione e testo non fidato**:
   - guardia di navigazione sulla finestra principale, solo l'origine dell'app;
   - `visibleText` su ogni testo che arriva da documento, file Royal o host, compresi i messaggi degli `IpcError` e
     la coda del log di FreeRDP.

   Il rischio del testo non fidato è l'inganno visivo, non l'iniezione: React mostra tutto come testo.
3. **Link del terminale**: si aprono solo con ⌘-clic e l'indirizzo vero si vede al passaggio del mouse, come Terminale
   di macOS. La conferma con un dialogo nuovo non c'è nel mock ed è scartata.
4. **Dipendenze**: `eslint` passa a 10.15.0 e `typescript-eslint` a 8.73.0 (dipendenze di sviluppo).
   - Motivo: chiudono le 9 vulnerabilità moderate di `minimatch` senza salti di versione maggiore.
   - Prevale su SPEC-UI §2.1 (`~10.14`, `~8.72`).
   - `npm audit --omit=dev` era già a 0.
5. **Rifiniture accettate**:
   - CSP `default-src 'none'; sandbox` su tutte le risposte di `portolano-icon://`;
   - password RDP azzerata dopo la scrittura su stdin (eccezione minima sui connettori);
   - guard sullo slot della master password;
   - campi della master password rimontati dopo ogni invio;
   - sentinella Rust e sentinella e2e più ampie: anche le sessioni finte, gli argomenti della console e la prova che il
     segreto arriva al backend.
6. **Revisione di UI-WP7**:
   - il controllo del bundle confronta l'UUID Mach-O del sidecar nel bundle;
   - il focus visibile si giudica per differenza;
   - una sola copia degli helper della tastiera e dei percorsi leggibili, con eccezioni su `features/import`,
     `features/validation`, `gallery-keyboard.spec.ts` e `i18n`;
   - seme `vaultMissing` del finto approvato;
   - correzioni del README.
7. **Contesto annotato**: anche senza il punto 1, una webview compromessa può spostare un nodo verso un host suo
   (cambiandone l'host e la verifica della host key) e farsi mandare i segreti. La difesa vera è l'isolation pattern,
   fuori scope (SPEC-UI §10): resta fra i limiti noti del README.
8. **`npm audit` dopo l'aggiornamento**: 12 avvisi alti, tutti da un solo avviso su `picomatch` (GHSA-fc5q-39xc-vjpf,
   ReDoS), che non ha nessuna versione corretta.
   - Arriva tramite `vite`, `vitest`, `@vitejs/plugin-react` e `typescript-eslint`: solo strumenti di sviluppo, con
     input fidati.
   - `npm audit --omit=dev`: 0.
   - **Accettato** e annotato fra i limiti. Nessun `audit fix --force`, che darebbe `vitest` 3.1.4, un salto
     all'indietro con cambi incompatibili.
   - Il 2026-11-19, nel secondo giro di revisione, `npm audit` completo dava 0 avvisi: l'avviso non compare più. La
     riga del README sull'esito di `npm audit` non deve dipendere dalla data.
9. **Guardia di navigazione su Windows**: ammette anche `http://tauri.localhost`, solo con `cfg(windows)`, perché il
   workspace deve compilare anche lì (SPEC-UI §10).
10. **Test della sentinella Rust**: non deve scrivere nella cache reale dell'utente
    (`~/Library/Caches/dev.portolano.Portolano/tmp`), come nessun test. La cartella temporanea dei connettori si
    rende configurabile per i test con il minimo cambiamento. È un'eccezione sui connettori, senza variabili
    d'ambiente globali nel processo dei test.
11. **Annullamento riconoscibile**:
    - il dialogo di S1 annullato risponde con un `ErrorCode::Cancelled` nuovo (bindings rigenerati, una riga in
      `ipc/errors.ts`);
    - `useConfigSettings` non lo mostra come errore e il campo torna al valore salvato;
    - il frontend continua a non leggere il testo dei messaggi (DEC-040.3).
12. **Test della CLI fuori dalla cache reale**: `bare_cmd` ed `env_cmd` di `crates/portolano-cli/tests/cli/testutil.rs`
    passano al processo figlio una `HOME` dentro la cartella del test, come `scripts/smoke.sh`. I log vuoti
    `probe-freerdp-*.log` già lasciati dai test in `~/Library/Caches/dev.portolano.Portolano/tmp` si cancellano.
13. **Testo visibile in Rust**: la regola che rende visibili i caratteri di controllo, usata dalla CLI e dal dialogo
    di conferma di S1, passa in `portolano-core`. Così ne resta una sola copia in Rust.

### DEC-047 – Secondo giro delle revisioni di UI-WP7 (decise dal PM, 2026-11-19)
Esito:
- chiusi S2–S6, W1–W5 e R1–R11;
- S1 si può ancora aggirare;
- correzioni in `docs/pm/ui-wp7-correzioni.md`, sezione "Terzo giro".

1. **Bottone predefinito della conferma**: il dialogo nativo ha "Annulla" come bottone predefinito, quello di Invio.
   - Conferma solo il clic su "Usa questo comando", riconosciuto per etichetta.
   - Motivo: una webview compromessa vede i tasti del terminale integrato e può aprire il dialogo un attimo prima di
     un Invio dell'utente.
2. **Testo del dialogo**: la regola del testo visibile (in `portolano-core`, quindi anche per la CLI) rende visibili
   anche i separatori di riga e di paragrafo (Zl, Zp) e i caratteri di formato (Cf, larghezza zero compresa).
   - Il frontend (`visibleText`) segue la stessa regola.
   - Il comando da confermare si rifiuta se contiene un a capo di qualunque tipo o se supera 1024 caratteri.
   - Si apre al massimo una conferma alla volta: una richiesta arrivata mentre un dialogo è aperto si rifiuta.
3. **Tooltip dei link del terminale**:
   - l'host si mostra per primo e non si accorcia mai: si accorcia al centro solo il percorso;
   - le credenziali nell'URL (`utente@`) si mostrano in modo evidente;
   - il tooltip resta dentro la finestra e si toglie quando il terminale si smonta.
4. **Rifiniture del WP**, eccezioni concesse:
   - `check-bundle.sh` con messaggi d'errore che scattano davvero;
   - README rimesso a capo, con la riga su `npm audit` indipendente dalla data;
   - Promise della console con `catch`;
   - l'errore `vaultLocked` del trasporto finto nel registro (eccezione su `app/sessionTransport.ts`);
   - focus misurato prima della fermata invece di blur e refocus, se affidabile, altrimenti annotato;
   - `readableImportPath` sostituito da `readablePath` se le due differenze (`\` finale, `/` iniziale) non toccano i
     percorsi dell'import, altrimenti annotate;
   - un test che `run()` registri la guardia di navigazione, se fattibile senza aprire finestre.
5. **Esito del terzo giro** (2026-11-19):
   - T3 non è fattibile, perché il runtime finto di Tauri non chiama i gestori di navigazione: la guardia resta
     coperta dai test di `navigation.rs` e dalla verifica dal vivo;
   - approvati `components/terminal/LinkHint.tsx` con i suoi stili e la riga d'import nella galleria.
   - **ZWJ e ZWNJ** (U+200D, U+200C) **restano intatti** nella regola generale del testo visibile (core e frontend):
     servono alle emoji composte e ad alcune scritture, e un nome con un'emoji di famiglia non deve mostrare
     escape.
   - Il dialogo di conferma del comando del terminale rende visibili anche quei due caratteri: lì ogni carattere
     invisibile deve vedersi.
   - Esc sul dialogo nativo non annulla (NSAlert lega Esc solo a un bottone "Cancel"): si chiude con il clic su
     "Annulla", o con Invio, che annulla. Va fra i test manuali.
6. **Regressione di T4** (verifica della webview):
   - un link come `https://%ZZ@evil.example/` è valido per `new URL`, ma `decodeURIComponent` lancia un errore mentre
     React disegna il riquadro, e l'intera interfaccia si smonta;
   - correzione: decodifica tollerante dell'utente, che senza `%` validi resta com'è, passato da `visibleText`;
   - test con `%ZZ`, `%E0%A4%A` e `%C0%80`;
   - un confine d'errore attorno al riquadro, così un errore lì non tocca il resto della finestra.
7. **Chiusura** (2026-11-20):
   - La verifica mirata di T1–T2 del revisore del backend si è interrotta con la sessione. Per non allungare i tempi
     l'ha fatta il PM sul codice e sulle librerie:
     - in `tauri-plugin-dialog` 2.8.4 e `rfd` 0.17.2 il primo bottone di `OkCancelCustom` ("Annulla") è quello di
       Invio, e solo il secondo restituisce `Custom("Usa questo comando")`;
     - il controllo di a capo e lunghezza avviene prima del dialogo, sul valore che verrebbe salvato;
     - il turno della conferma si libera nel `Drop`;
     - `config_set` è asincrono, quindi il dialogo bloccante non occupa il thread principale.
   - N1, N2 e N3 del secondo giro sono chiusi; T13 è rivisto dal PM.
   - UI-WP7 è integrato con il merge `ddd0cf3`.

### DEC-048 – Drag & drop dell'albero nell'app vera (decisa dal PM, 2026-11-24)
1. **Problema**:
   - l'utente segnala che nell'app installata il drag & drop dell'albero non funziona;
   - gli e2e passano perché girano in Playwright WebKit senza Tauri.
2. **Causa**:
   - `dragDropEnabled` della finestra è attivo di default e installa su WKWebView un gestore nativo dei file
     trascinati;
   - il gestore di Tauri risponde sempre "gestito", quindi wry non chiama `draggingUpdated` né
     `performDragOperation` di WKWebView (wry 0.57.2, `wkwebview/drag_drop.rs`);
   - senza quelle chiamate il drag & drop HTML5 interno alla pagina non funziona.
3. **Decisione**:
   - `dragDropEnabled: false` nella finestra `main`, perché il gestore nativo non serve: il trascinamento del file
     Royal sul wizard resta rimandato (DEC-037.3) e, se si farà, userà un'altra strada;
   - un URL o un file trascinato da fuori porterebbe WebKit a navigare, ma la guardia di navigazione (DEC-046.2) lo
     rifiuta;
   - un test Rust sulla configurazione impedisce che il valore torni attivo;
   - la verifica dal vivo (trascinamento nell'albero, file e URL trascinati da fuori) va fra i test manuali.

### DEC-049 – Prompt del Portachiavi all'apertura dell'app (decisa dal PM, 2026-11-24)
1. **Problema**:
   - l'utente segnala che all'apertura dell'app installata macOS mostra il prompt "Portolano vuole utilizzare i dati
     riservati memorizzati in dev.portolano" una volta dopo l'altra, e l'albero resta in caricamento;
   - la firma ad hoc cambia a ogni build, quindi macOS non riconosce l'app che ha salvato le voci.
2. **Causa**:
   - `Vault::contains` di default chiama `get`, che legge il **valore** della voce;
   - in `keyring` 4.2 / `apple-native-keyring-store` 1.0.2 anche `get_credential` usa `find_generic_password`, che
     legge il valore;
   - ogni lettura del valore richiede l'autorizzazione dell'ACL, quindi lo stato dei segreti mostrato nell'albero
     costa un prompt per ogni voce.
3. **Decisione**:
   - `KeychainVault` implementa `contains` con una ricerca dei soli attributi (`kSecReturnAttributes`, senza
     `kSecReturnData`: `ItemSearchOptions` di `security-framework` o la `search` dello store), che non passa
     dall'ACL e non chiede nulla;
   - la lettura del valore resta solo dove serve il segreto (connessione, nuova finestra, test della password);
   - test: unitari dove possibile; la verifica dal vivo dell'assenza del prompt all'apertura va fra i test manuali,
     perché nei test automatici il Portachiavi reale non si usa.
4. **Annotato, non deciso**:
   - con la firma ad hoc "Sempre" vale solo fino alla build successiva;
   - una firma stabile (un certificato di firma del codice locale) eviterebbe i prompt dopo ogni reinstallazione, ma
     è un'azione fuori dal repo (certificato nel Portachiavi): la sceglie l'utente.
5. **Esito**:
   - `contains` di `KeychainVault` usa `keyring_core::Entry::search`, che chiede solo gli attributi
     (`apple-native-keyring-store` 1.0.2), dopo aver fatto installare a `keyring` il suo store;
   - deviazione approvata: dipendenza diretta `keyring-core` 1.0.1, già transitiva nel lockfile e solo su macOS,
     perché `keyring` 4.2 non espone la ricerca;
   - tutti i percorsi di sola lettura dello stato (albero, dettaglio, `secret_status`, validazione) passavano già da
     `contains`;
   - il valore si legge solo per connessione e duplicazione.

### DEC-050 – Barra e albero riorganizzati su richiesta dell'utente (2026-11-24)
L'utente, provando l'app installata, chiede queste modifiche, che prevalgono sul mock e sull'inventario §5.1–5.2.
1. **Semafori**:
   - i bottoni di macOS (`trafficLightPosition`) vanno centrati in verticale sulla barra disegnata dalla UI e stanno
     dentro il suo margine sinistro;
   - oggi sono più in alto del contenuto della barra;
   - il logo e il nome del documento si spostano quanto serve.
2. **Barra in alto**: a destra resta solo "Connetti" (primario). "+ Connessione", "+ Cartella", "+ Credenziale",
   "Importa", "Valida" e "Preferenze" lasciano la barra.
3. **Albero**:
   - accanto alla ricerca c'è un bottone "+" con un menu: Nuova connessione (con la scelta SSH/RDP di oggi), Nuova
     cartella, Nuova credenziale, un separatore, Importa…;
   - nel piè dell'albero, a destra, ci sono due bottoni icona con tooltip ed etichetta accessibile: Valida e
     Preferenze (ingranaggio).
4. **Invariati**:
   - i comandi e le scorciatoie del menu nativo;
   - i punti d'aggancio (DEC-035): una funzione non registrata resta non offerta;
   - la navigazione da tastiera: il menu "+" con le frecce, Esc che torna al bottone, i due bottoni del piè
     raggiungibili con Tab.
5. **Verifica**: screenshot nuovi per l'utente; il controllo finale dell'aspetto lo fa l'utente sull'app installata.

### DEC-051 – Restyle dell'interfaccia: fonte dell'aspetto e decisioni aperte (decisione dell'utente, 2026-11-25)
Il restyle è descritto in `design_handoff_portolano_restyle/README.md` (il **handoff**) e pianificato in
`docs/ui/restyle/PIANO.md`. L'utente ha approvato tutte le proposte del piano (§6).
1. **Fonte dell'aspetto**: il handoff supera DEC-027 («mock definitivo»), `docs/ui/inventario.md` §2–4 e
   SPEC-UI §5.2 per token, font, componenti e movimento. L'inventario resta la fonte di testi e comportamento. Il
   comportamento, il backend, i comandi, il formato del documento e il vault non cambiano.
2. **Monospace**: IBM Plex Mono resta per terminale, comando e XML; host e utenti in Figtree 600.
3. **Font**: si aggiungono `@fontsource/caprasimo` e `@fontsource/figtree` (OFL), inclusi nel bundle; Hanken
   Grotesk si toglie (deroga a SPEC-UI §2.1).
4. **Cartelle piatte grandi**: fino a 16 elementi diretti la carta li mette sull'orbita interna; oltre, mostra solo il
   centro con il conteggio e rimanda all'indice, finché non c'è un disegno approvato.
5. **Colori di stato**: salvia per connesso e nessun problema, terracotta per gli avvisi, neutro per le note; un solo
   rosso per errori e azioni distruttive, ricalcolato su AA. Blu e ambra di stato si tolgono.
6. **Colori dei nodi**: i sei campioni delle tavole; i colori salvati non si toccano e, se non sono fra i campioni,
   compaiono come «Personalizzato».
7. **Caricamento**: il contatore segue i passi reali del frontend (stato → documento → albero); la schermata compare
   all'avvio e all'apertura di un documento solo se il caricamento dura più di ~300 ms; nessuna durata minima finta,
   nessun avanzamento nuovo dal backend.
8. **Prestazioni**: misura nell'app vera (`npm run tauri dev`) con una sonda dei frame solo in sviluppo; soglia
   50 fps; se non regge, si toglie per prima la sfocatura del menu.
9. **Finestre strette** (minima 900 × 560): sotto 1180 px la scheda di dettaglio scende a 320 px; sotto 1040 px la
   carta sparisce e il centro mostra il dettaglio.
10. **Barra e indice** (supera DEC-050.2 e in parte DEC-050.3): ricerca e «+» (con il menu di DEC-050.3) tornano
    nella barra; «Connetti» va nella scheda di dettaglio; Valida e Preferenze restano bottoni icona nel piè
    dell'indice, accanto al vault. DEC-050.1 (semafori) e DEC-050.4 (menu nativo, punti d'aggancio, tastiera)
    restano.
11. **Movimento** (supera SPEC-UI §6 ambiguità 5 e 19): «Riduci movimento» e `prefers-reduced-motion` → livello
    «Fermo» (nessun ingresso, linee già disegnate, orbite e costellazione ferme); altrimenti «Scenografico».
    «Sfondo animato: Acceso / Ridotto / Spento» → costellazione a velocità 1 / 0.4 / nascosta. «Sobrio» non si
    implementa: richiederebbe una preferenza nuova nel backend.
12. **Preferenze e import**: le preferenze diventano una pagina (S4) con «Chiudi» nella barra; l'import usa il
    pannello dell'editor (S2), che copre barra e indice come in «2a Editor». Esc e ⌘, si comportano come oggi.
13. **Documenti recenti**: restano nel primo avvio, in un elenco sotto il sottotitolo.
14. **Schede delle sessioni**: la fila di schede compare solo quando c'è almeno una sessione o la validazione; la
    prima è «dettaglio».
15. **Contrasto**: l'interruttore spento usa neutral-500 (`#a19786`, 3.5:1 sulla scheda) invece di neutral-600
    (2.3:1); vale sempre SPEC-UI §1.6 con il test automatico.
16. **Luce del cursore** (2026-11-26, deroga a SPEC-UI §1.6): resta all'intensità del handoff (accento al 22% sulle
    schede, 26% sul menu). Al centro della luce il testo piccolo in accento scende a ~3.3:1 e l'attenuato sul menu a
    4.46:1: è un'eccezione accettata, perché il calo dura solo finché il puntatore sta lì. Con «Fermo» la luce è
    spenta.
17. **«Riduci movimento»**: il testo d'aiuto diventa «Ferma lo sfondo e le animazioni. Segue anche l'impostazione di
    sistema.».
18. **Stringhe nuove approvate**: legenda della carta «Credenziale ereditata», «Credenziale predefinita», «Utilizzi»;
    in ricerca «N risultato su M» (singolare e plurale); il marchio «Portolano» con la maiuscola; le didascalie della
    galleria «Raggi e ombre», «Vetro del menu», «Cornice ad angolo», «Etichetta numerata», «Movimento», «Ingresso in
    sequenza», «Orbite», «Bottone magnetico», «Linea che si disegna», «Contatore di caricamento», «Luce del cursore».
19. **Caricamento, precisazione di DEC-051.7** (decisa dal PM, mandato 8): il contatore segue stato → documento →
    stato aggiornato; l'albero continua a mostrare il suo scheletro, perché attenderlo prima di montare la finestra
    raddoppierebbe la chiamata `tree` e toglierebbe lo scheletro. La schermata compare all'avvio e all'apertura o
    creazione di un documento dal primo avvio; dalla finestra principale resta lo spinner di oggi, perché sostituire
    la finestra chiuderebbe le sessioni aperte.

### DEC-006 – Conflitti fra documenti già risolti dalla SPEC (nessuna domanda)
- `CredentialMode` assente → `Inherit` (SPEC §8.3), non `none` come in `royal-format.md` §5.1.
- Service Keychain `dev.portolano` (SPEC §5.2), non `portolano`.
