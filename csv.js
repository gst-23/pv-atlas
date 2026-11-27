/** Parser CSV indipendente: virgola/punto e virgola, BOM, CRLF, doppie virgolette, campi multilinea. */
export const TABLE_ORDER = [
  'impianti','documenti','rapporti','inverter','contatori',
  'stringhe','controlli','anomalie','dati_da_verificare','letture_contatori','rete'
];
export const TABLE_COLUMNS = {
  impianti: ['id','denominazione','indirizzo','citta','provincia','latitudine','longitudine','potenza_kwp_dichiarata','collegamento','numero_moduli_dichiarato','numero_stringhe_dichiarato','costruttore_moduli','modello_moduli','potenza_modulo_wp','voc_stc_v','vmpp_stc_v','isc_stc_a','impp_stc_a','numero_inverter_dichiarato','installatore','tipo_contratto','note'],
  documenti: ['id','file_pdf','pagine','tipo_documento','estrazione'],
  rapporti: ['id','id_documento','id_impianto','data_inizio','data_fine','protocollo','tipologia','esito','esito_certezza','pagina_esito','note'],
  inverter: ['id','id_impianto','numero','costruttore','modello','matricola','firmware','ip_locale','numero_stringhe_atteso','pagina','note'],
  contatori: ['id','id_rapporto','categoria','marca_modello','matricola','codice_cliente','fattore_k','scadenza_taratura','pagina','note'],
  stringhe: ['id','id_rapporto','id_inverter','stringa','moduli','potenza_wp_riportata','potenza_wp_calcolata','mppt','voc_v','vmpp_v','impp_a','posizione','ingresso','pagina','qualita_lettura','note'],
  controlli: ['id','id_rapporto','sezione','verifica','esito','note','pagina'],
  anomalie: ['id','id_rapporto','descrizione','categoria','azione_raccomandata','pagina','certezza'],
  dati_da_verificare: ['id','id_rapporto','pagina','categoria','campo','dettaglio','lettura_ipotizzata','azione'],
  letture_contatori: ['id','id_contatore','periodo','registro','valore','unita','pagina','note'],
  rete: ['id','id_rapporto','componente','indirizzo_ip','pagina','note']
};
const MANDATORY = {
  impianti: ['id','denominazione'],
  documenti: ['id','file_pdf','pagine','tipo_documento'],
  rapporti: ['id','id_documento','id_impianto'],
  inverter: ['id','id_impianto','numero'],
  contatori: ['id','id_rapporto','categoria'],
  stringhe: ['id','id_rapporto','id_inverter','stringa','qualita_lettura'],
  controlli: ['id','id_rapporto','sezione','verifica','esito'],
  anomalie: ['id','id_rapporto','descrizione','categoria'],
  dati_da_verificare: ['id','id_rapporto','categoria','campo','dettaglio'],
  letture_contatori: ['id','id_contatore','periodo','registro','valore'],
  rete: ['id','id_rapporto','componente']
};
const NUMBERS = new Set([
  'latitudine','longitudine','potenza_kwp_dichiarata','numero_moduli_dichiarato',
  'numero_stringhe_dichiarato','potenza_modulo_wp','voc_stc_v','vmpp_stc_v',
  'isc_stc_a','impp_stc_a','numero_inverter_dichiarato','pagine','pagina_esito',
  'numero','numero_stringhe_atteso','pagina','fattore_k','moduli','potenza_wp_riportata',
  'potenza_wp_calcolata','voc_v','vmpp_v','impp_a','valore'
]);
const INT_FIELDS = new Set(['numero_moduli_dichiarato','numero_stringhe_dichiarato','numero_inverter_dichiarato','pagine','pagina_esito','numero','numero_stringhe_atteso','pagina','moduli','potenza_wp_riportata','potenza_wp_calcolata']);
const DATE_FIELDS = new Set(['data_inizio','data_fine']);

export function detectDelimiter(text) {
  const s = text.replace(/^\uFEFF/, '');
  let quote = false, comma = 0, semi = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') {
      if (quote && s[i+1] === '"') i++;
      else quote = !quote;
    } else if (!quote) {
      if (c === '\r' || c === '\n') break;
      if (c === ',') comma++;
      if (c === ';') semi++;
    }
  }
  return semi > comma ? ';' : ',';
}

export function parseCSV(text) {
  const delimiter = detectDelimiter(text);
  const rows = [], row = [];
  let q = false, cell = '', current = row;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (q && text[i+1] === '"') {cell += '"'; i++;}
      else if (!q && cell === '') q = true;
      else if (q) q = false;
      else cell += c;
    } else if (!q && c === delimiter) {current.push(cell); cell = '';}
    else if (!q && (c === '\n' || c === '\r')) {
      current.push(cell); cell='';
      if (current.some(x => x.trim() !== '')) rows.push(current);
      current = [];
      if (c === '\r' && text[i+1] === '\n') i++;
    } else cell += c;
  }
  if (q) throw new Error('CSV non valido: virgolette non chiuse');
  current.push(cell);
  if (current.some(x => x.trim() !== '')) rows.push(current);
  if (!rows.length) throw new Error('CSV vuoto');
  const headers = rows.shift().map(x => x.trim().replace(/^\uFEFF/, ''));
  if (new Set(headers).size !== headers.length) throw new Error('Intestazioni duplicate');
  const errors = [], records=[];
  rows.forEach((values,i) => {
    if (values.length !== headers.length) {
      errors.push(`Riga ${i+2}: ${values.length} colonne, attese ${headers.length}`);
      return;
    }
    records.push(Object.fromEntries(headers.map((h,j) => [h,values[j].trim()])));
  });
  return {headers, records, errors, delimiter};
}

export function parseNumber(raw) {
  let s = raw.trim().replace(/\s/g,'');
  if (s.includes(',') && s.includes('.')) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s=s.replace(/\./g,'').replace(',','.');
    else s=s.replace(/,/g,'');
  } else if (s.includes(',')) s=s.replace(',','.');
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  return Number(s);
}

export function validateCSV(table, source) {
  const errors=[...source.errors], allowed=TABLE_COLUMNS[table];
  if (!allowed) return {rows:[],errors:[`Tabella non supportata: ${table}`]};
  const extra=source.headers.filter(x=>!allowed.includes(x));
  const missing=MANDATORY[table].filter(x=>!source.headers.includes(x));
  if (extra.length) errors.push(`Colonne non riconosciute: ${extra.join(', ')}`);
  if (missing.length) errors.push(`Colonne obbligatorie mancanti: ${missing.join(', ')}`);
  const seen = new Set();
  const out=[];
  source.records.forEach((r,i) => {
    const item={};
    for (const col of source.headers) {
      if (!allowed.includes(col)) continue;
      const raw=r[col] ?? '';
      if (raw === '') {item[col]=null; continue;}
      if (NUMBERS.has(col)) {
        const n=parseNumber(raw);
        if (!Number.isFinite(n) || (INT_FIELDS.has(col) && !Number.isInteger(n))) {
          errors.push(`Riga ${i+2}, ${col}: numero non valido (${raw.slice(0,50)})`);
          continue;
        }
        item[col]=n;
      } else if (DATE_FIELDS.has(col)) {
        const valid = /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(raw))
          && new Date(raw+'T00:00:00Z').toISOString().slice(0,10) === raw;
        if (!valid) errors.push(`Riga ${i+2}, ${col}: data non ISO (YYYY-MM-DD)`);
        item[col]=raw;
      } else item[col]=raw;
    }
    for (const col of MANDATORY[table]) if (item[col] === '' || item[col] == null) {
      errors.push(`Riga ${i+2}: ${col} obbligatorio`);
    }
    if (item.id) {
      if (seen.has(item.id)) errors.push(`Riga ${i+2}: ID duplicato ${item.id}`);
      seen.add(item.id);
    }
    out.push(item);
  });
  return {rows:out,errors:errors.slice(0,80)};
}

export function tableFromFilename(name) {
  const base=name.toLowerCase().replace(/\.csv$/,'').replace(/^pv_/, '');
  // Prefix per esempio '2026-11-26__stringhe.csv'
  return TABLE_ORDER.find(t => base===t || base.endsWith(`__${t}`)) || null;
}
