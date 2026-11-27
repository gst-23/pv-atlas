# Formato stabile dei CSV per nuovi rapporti PV Atlas

Quando viene consegnato un nuovo PDF di manutenzione/ collaudo, il pacchetto da importare deve contenere solo le tabelle interessate, con le stesse intestazioni dei template `impianti.csv`, `documenti.csv`, `rapporti.csv`, `inverter.csv`, `contatori.csv`, `stringhe.csv`, `controlli.csv`, `anomalie.csv`, `dati_da_verificare.csv`, `letture_contatori.csv` e `rete.csv`.

## Regole fondamentali

- Codici `id` persistenti: l'ID impianto va riutilizzato su un nuovo intervento dello stesso sito. Ogni rapporto ha un nuovo `id` e il relativo `id_documento`. Ogni componente con storia propria conserva il proprio ID fino alla sostituzione.
- Le righe delle tabelle di dettaglio fanno riferimento agli `id_rapporto`, `id_inverter` e `id_contatore` già presenti o presenti nello stesso pacchetto CSV.
- Il campo `id` delle righe di dettaglio deve essere univoco tra tutti i documenti: formato consigliato `CODICERAPPORTO:stringhe:001`, `CODICERAPPORTO:controlli:001`, ecc.
- Le date sono ISO `YYYY-MM-DD`; i valori numerici NON includono unità di misura nelle celle; virgole decimali ammesse, separatore `;` suggerito.
- I valori non leggibili, non presenti o non certi devono rimanere vuoti/null e avere una riga corrispondente in `dati_da_verificare.csv` con categoria corretta.
- Non dedurre/esprimere come dato certo misure e spunte non visibili. Specificare la pagina del PDF da cui proviene ciascuna lettura o esito.
- Distinguere sempre l'esito di una verifica (positivo/negativo/non_indicato/non_applicabile/da_verificare) dal tipo di anomalia.
- Non inserire mai password, token, credenziali di accesso o segreti dei dispositivi in nessun CSV. Gli indirizzi IP locali sono dati tecnici riservati e vanno trattati come tali.
- Per anomalie/dati da verificare, i campi operativi di revisione sono gestiti sul portale e non vanno rigenerati dal PDF.

## Prompt pronto per il prossimo rapporto

> Estrai questo rapporto di manutenzione fotovoltaica nel formato CSV del database **PV Atlas** già preparato. Genera solo i CSV pertinenti, con intestazioni esatte come nei template, codici univoci stabili e chiavi esterne coerenti. Se l'impianto è già censito riutilizza il suo ID. Riporta tutti i controlli, inverter, stringhe e note documentate, con le pagine di provenienza. Lascia vuoti i dati illeggibili o mancanti e segnala separatamente le incertezze nel file `dati_da_verificare.csv`. Non inventare valori, non sovrascrivere gli esiti già consolidati e non includere password/credenziali. Consegna un archivio ZIP con i CSV e un riepilogo delle ambiguità da confermare.

Il portale offre un pulsante **Modello** per scaricare le intestazioni di ogni tabella. La struttura dei file è descritta in `csv.js` e nelle tabelle `pv_` di `supabase/schema.sql`.
