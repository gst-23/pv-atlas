// Dati interamente fittizi per visualizzare il layout PRIMA della connessione.
// NON sono inclusi nel seed reale dei clienti.
export const DEMO = {
  impianti: [
    {id:'ESEMPIO-1',denominazione:'Impianto dimostrativo Nord',citta:'Novara',provincia:'NO',potenza_kwp_dichiarata:245.5,collegamento:'BT',numero_moduli_dichiarato:500,costruttore_moduli:'Marca esempio',modello_moduli:'Modulo 491W',numero_inverter_dichiarato:3,indirizzo:'Via Esempio 1',tipo_contratto:'Manutenzione annuale'},
    {id:'ESEMPIO-2',denominazione:'Impianto dimostrativo Centro',citta:'Bergamo',provincia:'BG',potenza_kwp_dichiarata:320,collegamento:'MT',numero_moduli_dichiarato:640,costruttore_moduli:'Marca esempio',modello_moduli:'Modulo 500W',numero_inverter_dichiarato:4,indirizzo:'Via Prova 2',tipo_contratto:'Manutenzione ordinaria'},
    {id:'ESEMPIO-3',denominazione:'Impianto dimostrativo Sud',citta:'Pavia',provincia:'PV',potenza_kwp_dichiarata:96,collegamento:'BT',numero_moduli_dichiarato:200,costruttore_moduli:'Marca esempio',modello_moduli:'Modulo 480W',numero_inverter_dichiarato:2,indirizzo:'Via Test 3',tipo_contratto:'Visita annuale'}
  ],
  documenti:[{id:'D1',file_pdf:'esempio-1.pdf',pagine:8,tipo_documento:'Manutenzione ordinaria'},{id:'D2',file_pdf:'esempio-2.pdf',pagine:6,tipo_documento:'Collaudo'},{id:'D3',file_pdf:'esempio-3.pdf',pagine:4,tipo_documento:'Manutenzione ordinaria'}],
  rapporti:[
    {id:'R1',id_documento:'D1',id_impianto:'ESEMPIO-1',data_inizio:'2026-11-10',tipologia:'Manutenzione ordinaria',esito:'positivo',protocollo:'DEMO-001',note:'Esempio fittizio di intervento ordinario.'},
    {id:'R2',id_documento:'D2',id_impianto:'ESEMPIO-2',data_inizio:'2026-11-07',tipologia:'Verifica e collaudo',esito:'positivo_con_ripristini_al_prossimo_collaudo',protocollo:'DEMO-002',note:'Esempio fittizio: ripristino da pianificare.'},
    {id:'R3',id_documento:'D3',id_impianto:'ESEMPIO-3',data_inizio:'2026-10-24',tipologia:'Manutenzione ordinaria',esito:'positivo',protocollo:'DEMO-003',note:'Controllo ordinario completato.'}
  ],
  inverter:[
    {id:'I1',id_impianto:'ESEMPIO-1',numero:1,modello:'Inverter esempio 100 kW',costruttore:'Esempio',matricola:'DEMO-A001',numero_stringhe_atteso:2},
    {id:'I2',id_impianto:'ESEMPIO-1',numero:2,modello:'Inverter esempio 100 kW',costruttore:'Esempio',matricola:'DEMO-A002',numero_stringhe_atteso:2},
    {id:'I3',id_impianto:'ESEMPIO-2',numero:1,modello:'Inverter esempio 110 kW',costruttore:'Esempio',matricola:'DEMO-B001',numero_stringhe_atteso:3},
    {id:'I4',id_impianto:'ESEMPIO-3',numero:1,modello:'Inverter esempio 50 kW',costruttore:'Esempio',matricola:'DEMO-C001',numero_stringhe_atteso:2}
  ],
  stringhe:[
    {id:'S1',id_rapporto:'R1',id_inverter:'I1',stringa:'1.1',moduli:18,voc_v:728,vmpp_v:638,impp_a:10.8,qualita_lettura:'alta',pagina:5},
    {id:'S2',id_rapporto:'R1',id_inverter:'I1',stringa:'1.2',moduli:18,voc_v:724,vmpp_v:640,impp_a:10.5,qualita_lettura:'alta',pagina:5},
    {id:'S3',id_rapporto:'R1',id_inverter:'I2',stringa:'2.1',moduli:18,voc_v:735,vmpp_v:641,impp_a:10.4,qualita_lettura:'media',pagina:6},
    {id:'S4',id_rapporto:'R2',id_inverter:'I3',stringa:'1.1',moduli:19,voc_v:753,vmpp_v:653,impp_a:11.2,qualita_lettura:'alta',pagina:4},
    {id:'S5',id_rapporto:'R2',id_inverter:'I3',stringa:'1.2',moduli:19,voc_v:749,vmpp_v:645,impp_a:11.1,qualita_lettura:'alta',pagina:4},
    {id:'S6',id_rapporto:'R3',id_inverter:'I4',stringa:'1.1',moduli:16,voc_v:609,vmpp_v:null,impp_a:null,qualita_lettura:'parziale',pagina:3}
  ],
  controlli:[
    {id:'C1',id_rapporto:'R1',sezione:'Sicurezza',verifica:'Accessibilità impianto',esito:'positivo',pagina:2},
    {id:'C2',id_rapporto:'R1',sezione:'Assemblaggio',verifica:'Scaricatori sovratensione',esito:'positivo',pagina:3},
    {id:'C3',id_rapporto:'R2',sezione:'Sicurezza',verifica:'Linea vita',esito:'negativo',pagina:1,note:'Esempio di nota tecnica.'},
    {id:'C4',id_rapporto:'R2',sezione:'Esami a vista',verifica:'Identificazione dei componenti',esito:'positivo',pagina:2},
    {id:'C5',id_rapporto:'R2',sezione:'Sicurezza',verifica:'Verifica sistema fermaneve',esito:'da_verificare',pagina:2},
    {id:'C6',id_rapporto:'R3',sezione:'Prove strumentali',verifica:'Continuità equipotenziali',esito:'positivo',pagina:3}
  ],
  anomalie:[
    {id:'A1',id_rapporto:'R2',categoria:'sicurezza',descrizione:'Esempio: protezione anticaduta da verificare',azione_raccomandata:'Pianificare sopralluogo di verifica',pagina:2,certezza:'alta',stato_lavorazione:'da_valutare'},
    {id:'A2',id_rapporto:'R1',categoria:'manutenzione',descrizione:'Esempio: pulizia moduli consigliata',azione_raccomandata:'Valutare pulizia',pagina:7,certezza:'media',stato_lavorazione:'in_lavorazione'}
  ],
  dati_da_verificare:[
    {id:'Q1',id_rapporto:'R2',categoria:'ambiguo',campo:'Corrente stringa 1.2',pagina:4,dettaglio:'Trascrizione da verificare sull’originale',stato_revisione:'da_verificare',azione:'Confronto con documento originale'},
    {id:'Q2',id_rapporto:'R3',categoria:'mancante',campo:'Tensione Vmppt',pagina:3,dettaglio:'Misura non riportata nel documento',stato_revisione:'in_verifica',azione:'Richiedere dato al manutentore'}
  ],
  contatori:[],letture_contatori:[],rete:[],import_history:[]
};
