# PV Atlas — ERRECI / Trebuchet MS (versione 2)

PV Atlas è un portale statico, mobile-friendly, in italiano, per esplorare rapporti di manutenzione fotovoltaica. Questa è la versione **ERRECI** con sfondo bianco, accenti rosso `#C70C22` (indicativo, regolabile) e font di sistema **Trebuchet MS** con fallback. Visualizza impianti, inverter, misure delle stringhe, interventi, verifiche, anomalie, letture dei contatori, rete di monitoraggio e trascrizioni incerte. È progettato per condividere **uno stesso progetto Supabase** con altre applicazioni, grazie al prefisso `pv_`.

**Stato:** versione 2 pronta come file; migrazione SQL e formati CSV invariati; test del parser e della navigazione superati; verifica live e grafica in browser ancora da completare. Codice e migrazione pronti; la pubblicazione su account esterni richiede l'accesso del proprietario. Il repository NON contiene i rapporti reali né i CSV con i dati dei clienti: sono in uno ZIP privato separato.

## Installazione guidata

### 1. Database Supabase

> Se PV Atlas v1 è già installato: non rieseguire SQL né reimportare CSV per il solo cambiamento grafico. Sostituisci i file del sito, aggiungendo `theme-erreci.css`.

1. Apri un progetto Supabase (anche uno già esistente, se autorizzato a ospitare questi dati aziendali). Non serve necessariamente creare un nuovo progetto.
2. Apri **SQL Editor → New query**, copia il file `supabase/schema.sql` ed eseguilo. Si creano 13 tabelle `pv_` con indici e RLS. Lo script è ri-eseguibile e non modifica le tabelle delle altre applicazioni.
3. Da **Project Settings → API** o **Connect**, recupera la **Project URL** e la **publishable key / legacy anon key**. **Non** usare secret key / `service_role`.

### 2. GitHub Pages

1. Crea un repository GitHub, per esempio `pv-atlas`. Per i dati aziendali preferisci un repository privato dove la configurazione aziendale lo consenta. **GitHub Pages pubblica comunque i file del sito:** non caricare i PDF né i CSV reali nel repository.
2. Carica **il contenuto** della cartella `pv-atlas-portal` nella radice del repository (non includere lo ZIP privato). Il file `index.html` deve trovarsi nella radice.
3. Modifica `config.js` nel repository:

   ```js
   window.PV_ATLAS_CONFIG = {
     supabaseUrl: "https://TUO-PROGETTO.supabase.co",
     supabasePublishableKey: "sb_publishable_..."
   };
   ```

   La publishable/anon key è utilizzabile nel frontend, **solo con RLS attiva**. Non inserire credenziali segrete, password o file PDF nel codice.
4. In **Settings → Pages → Build and deployment**, scegli `Deploy from a branch`, branch `main`, cartella `/ (root)` e salva. L'indirizzo sarà simile a `https://UTENTE.github.io/pv-atlas/`.

### 3. Autenticazione e autorizzazione

1. In Supabase **Authentication → URL Configuration**, aggiungi fra i **Redirect URLs** l'indirizzo esatto del portale, ad esempio `https://UTENTE.github.io/pv-atlas/` (barra finale inclusa). Se il progetto ospita altre app, **non sovrascrivere** senza necessità il Site URL già in uso.
2. Abilita il provider Email in **Authentication → Providers → Email**. L'accesso avviene con magic link/OTP, configurato dal template Supabase.
3. Apri il portale e richiedi il link di accesso. Finché non sei autorizzato, il portale mostrerà «Accesso da autorizzare». È intenzionale.
4. Torna al **SQL Editor**, sostituisci l'indirizzo e autorizza il tuo utente:

   ```sql
   INSERT INTO public.pv_portal_members (user_id,role)
   SELECT id, 'admin'
   FROM auth.users
   WHERE email = 'LA-TUA-EMAIL@AZIENDA.IT'
   ON CONFLICT (user_id) DO UPDATE SET role='admin';
   ```

5. Ricarica il portale. Per altre persone ripeti la stessa query scegliendo `'editor'` (può importare/modificare) o `'viewer'` (sola lettura). **Nessun utente non autorizzato vede i dati**, anche conoscendo l'URL del portale e la publishable key.

   Nota: se Auth non crea automaticamente l'utente al primo magic link, crea/invita l'utente dal pannello Auth di Supabase. Evita di modificare impostazioni Auth globali senza verificare gli effetti sulle app già ospitate nello stesso progetto. Per uso aziendale continuativo valuta SMTP personalizzato e MFA.

### 4. Importazione iniziale: sei impianti

1. Scarica separatamente `pv_atlas_import_iniziale_privato.zip` (contiene dati aziendali, **non committarlo su GitHub**).
2. Estrai i suoi 11 file CSV. Dal portale apri **Importa CSV** e seleziona contemporaneamente tutti gli 11 file.
3. Controlla la convalida e premi **Conferma importazione**. Il portale carica automaticamente nell'ordine corretto: `impianti`, `documenti`, `rapporti`, `inverter`, `contatori`, `stringhe`, `controlli`, `anomalie`, `dati_da_verificare`, `letture_contatori`, `rete`.
4. Dopo l'importazione, vedrai 6 impianti e 235 stringhe, oltre ai rapporti, verifiche e altre informazioni estraibili dai PDF.

### 5. CSV dei nuovi rapporti

Quando hai un nuovo PDF di manutenzione, puoi chiedere un'esportazione nel **formato PV Atlas**. Il pacchetto deve contenere solo i CSV delle tabelle coinvolte, con le stesse intestazioni disponibili dal pulsante **Modello** nella sezione Importa. Quando è un altro sopralluogo dello stesso impianto, **riutilizza l'ID dell'impianto** e crea un **nuovo ID rapporto**. Gli ID di ogni nuova riga (`stringhe`, `controlli`, `anomalie`, ecc.) devono essere univoci e stabili, per consentire reimportazioni senza duplicati. I campi vuoti devono restare vuoti: mai inventare valori illeggibili.

Nomi ammessi: `impianti.csv`, `documenti.csv`, `rapporti.csv`, `inverter.csv`, `contatori.csv`, `stringhe.csv`, `controlli.csv`, `anomalie.csv`, `dati_da_verificare.csv`, `letture_contatori.csv`, `rete.csv`. I CSV possono usare separatori `,` o `;`; date ISO `YYYY-MM-DD` e decimali italiani o internazionali. **Le tabelle `anomalie` e `dati_da_verificare` ignorano i duplicati in fase di reimportazione**, per preservare lo stato operativo e le conferme inserite nel portale.

Il portale controlla righe, colonne, tipi e ID duplicati *nel singolo file*. I vincoli referenziali nel database intercettano riferimenti errati. L'importazione avviene in più richieste: non è una transazione unica per tutto il pacchetto. In caso di errore, correggi e riavvia la stessa importazione (upsert idempotente). Effettua una copia di backup prima di importazioni massicce.

## Dati e sicurezza

- Frontend statico pubblico; **dati privati in Supabase** tramite Auth e RLS.
- Lettori autorizzati: sola lettura. Editor/admin: inserimento e aggiornamento, **nessuna cancellazione** da portale.
- Le annotazioni operative di anomalie e le conferme di lettura sono indipendenti dai campi estratti: mantengono immutata la trascrizione originale.
- Non sono inclusi password, credenziali o URL privati nel repository o nei CSV iniziali. Le impostazioni di IP locale sono nel CSV privato `rete.csv` e vanno valutate secondo le policy aziendali.
- Il file PDF originale non viene caricato su GitHub/Supabase: si conserva solo il nome e la pagina di provenienza. Per allegare PDF occorrerebbe uno storage privato e altre policy.
- Il codice è un MVP: per utilizzo multiutente strutturato aggiungere audit immutabile, processo di revisione con ruoli e backup.

## Sviluppo e anteprima

Aprendo il sito **senza** compilare `config.js`, si attiva automaticamente un'**anteprima con dati fittizi**: nessuna informazione reale è esposta.

Per prova locale, dalla cartella del portale:

```bash
python -m http.server 8080
```

Visita `http://localhost:8080/`. Se testi il login locale, aggiungi l'URL fra i redirect autorizzati di Supabase. Per verificare il parser:

```bash
node tests/test_csv.mjs
```

## Documentazione di riferimento

- [Supabase JS](https://supabase.com/docs/reference/javascript/initializing)
- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase URL di redirect](https://supabase.com/docs/guides/auth/redirect-urls)
- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Tema ERRECI e font

Il file `theme-erreci.css` sovrascrive il tema originale senza cambiare logica, SQL o CSV. `index.html` lo carica **dopo** `style.css`. Per cambiare il rosso, modifica `--accent` in `theme-erreci.css`. Il font usa `"Trebuchet MS", Trebuchet, Arial, sans-serif`; non vengono distribuiti file font. Il wordmark ERRECI è una scritta tipografica, non il file vettoriale ufficiale.
