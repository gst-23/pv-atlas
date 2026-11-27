import {DEMO} from './demo-data.js';
import {TABLE_ORDER,TABLE_COLUMNS,parseCSV,validateCSV,tableFromFilename} from './csv.js';

const root=document.querySelector('#app');
const state={
  client:null,user:null,role:null,mode:'boot',view:'dashboard',plantId:null,reportId:null,
  plantTab:'panoramica',search:'',issueFilter:'tutte',reviewFilter:'tutte',
  data:{},pendingFiles:[],importing:false,importProgress:0,loadError:null,mobileMenu:false
};
let toastTimeout=null;
const fmt=n => n==null?'—':Number(n).toLocaleString('it-IT',{maximumFractionDigits:2});
const fmt1=n => n==null?'—':Number(n).toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1});
const asDate=s=>s?new Date(`${s}T12:00:00`).toLocaleDateString('it-IT',{day:'2-digit',month:'short',year:'numeric'}):'—';
const txt=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const v=x=>x==null||x===''?'—':txt(x);
const short=x=>String(x||'').length>40?String(x).slice(0,37)+'…':String(x||'');
const table=t=>(state.data[t]||[]);
const lookup=(t,id)=>table(t).find(x=>String(x.id)===String(id));
const plantForReport=r=>lookup('impianti',r?.id_impianto);
const reportOf=id=>lookup('rapporti',id);
const plantForRelated=o=>plantForReport(reportOf(o.id_rapporto));
const latestFor=plantId=>[...table('rapporti')].filter(x=>x.id_impianto===plantId).sort((a,b)=>(b.data_inizio||'').localeCompare(a.data_inizio||''))[0];
const isEditor=()=>state.mode==='demo'||['admin','editor'].includes(state.role);
const filterByPlant=(t,plantId)=>t==='inverter'?table(t).filter(x=>x.id_impianto===plantId):table(t).filter(x=>reportOf(x.id_rapporto)?.id_impianto===plantId);

function icon(name,size=18){
  const p={
    dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/>',
    alert:'<path d="m10.3 3.9-8.2 14.2a2 2 0 0 0 1.7 3h16.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
    check:'<path d="m20 6-11 11-5-5"/>',
    search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
    upload:'<path d="M12 16V2m0 0L6 8m6-6 6 6M3 16v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/>',
    arrow:'<path d="M5 12h14m-7-7 7 7-7 7"/>',
    left:'<path d="M19 12H5m7 7-7-7 7-7"/>',
    bolt:'<path d="m13 2-3 8H4l7 12 2-8h7z"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5m5 5H9"/>',
    menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
    layers:'<path d="m12 2 9 5-9 5-9-5 9-5Zm-9 10 9 5 9-5M3 17l9 5 9-5"/>',
    eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10h.01"/>',
    download:'<path d="M12 3v12m0 0 5-5m-5 5-5-5M4 17v3h16v-3"/>'
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[name]||p.info}</svg>`;
}
function badge(label,cls='neutral'){return `<span class="status ${cls}"><span class="dot"></span>${txt(label)}</span>`;}
const esitoStyle=e=>e==='positivo'?'good':e==='negativo'?'bad':e==='positivo_con_ripristini_al_prossimo_collaudo'?'warn':'neutral';
const esitoLabel=e=>({positivo:'Positivo',negativo:'Negativo',positivo_con_ripristini_al_prossimo_collaudo:'Positivo con ripristini',non_determinato:'Non determinato',non_indicato:'Non indicato',da_verificare:'Da verificare',non_applicabile:'Non applicabile'}[e]||e||'Non indicato');
const issueStatusLabel=e=>({da_valutare:'Da valutare',in_lavorazione:'In lavorazione',risolta:'Risolta'}[e]||e);
const reviewStatusLabel=e=>({da_verificare:'Da verificare',in_verifica:'In verifica',confermato:'Confermato'}[e]||e);

function showToast(message,bad=false){
  document.querySelector('.toast')?.remove();
  const el=document.createElement('div');el.className='toast'+(bad?' bad':'');el.setAttribute('role','status');el.textContent=message;document.body.append(el);
  clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.remove(),5300);
}
function renderLogin({error='',denied=false,email=''}={}) {
  state.mode='login';
  root.className='';
  root.innerHTML=`<div class="login-bg"><section class="login-visual">
    <div class="brand"><span class="brand-wordmark" aria-label="ERRECI">ER<em>RE</em>CI</span><span class="brand-product">PV Atlas<small>Gestione fotovoltaico</small></span></div>
    <div class="login-orbit"></div>
    <div><div class="eyebrow">Il tuo patrimonio fotovoltaico, in ordine</div><h1>Dai rapporti ai dati.<br>In un unico posto.</h1><p>Impianti, ispezioni, misure delle stringhe e non conformità in un archivio consultabile e sicuro.</p></div>
  </section><section class="login-form-pane"><div class="login-card">
    <div class="brand" style="padding:0"><span class="brand-wordmark" aria-label="ERRECI">ER<em>RE</em>CI</span><span class="brand-product">PV Atlas<small>Gestione fotovoltaico</small></span></div>
    <h2>${denied?'Accesso da autorizzare':'Accedi al portale'}</h2>
    <p>${denied?'L’account è autenticato, ma non è ancora autorizzato a consultare PV Atlas. Chiedi all’amministratore di aggiungerlo a pv_portal_members.':'Inserisci email e password del tuo account Supabase. Non è necessario inviare un link via email.'}</p>
    ${error?`<div class="callout mt" role="alert">${txt(error)}</div>`:''}
    ${denied?'':`<form id="login-form" autocomplete="on">
      <div class="field"><label for="login-email">Email di lavoro</label><input id="login-email" name="email" type="email" placeholder="nome@azienda.it" value="${txt(email)}" required autocomplete="username" /></div>
      <div class="field pv-password-field"><label for="login-password">Password</label><input id="login-password" name="password" type="password" placeholder="La tua password" required autocomplete="current-password" /></div>
      <button class="btn btn-primary" type="submit">Accedi ${icon('arrow')}</button>
    </form>`}
    <p class="login-meta">Accesso riservato agli utenti autorizzati. Per impostare la prima password senza email, usa la procedura amministrativa nella guida; non inviare mai la password in chat.</p>
    ${denied?'<button class="link-muted mt" data-action="logout">Esci e prova con un altro indirizzo</button>':''}
  </div></section></div>`;
}
function renderError(message){root.className='';root.innerHTML=`<div class="login-bg" style="display:grid;place-items:center"><div class="login-card"><div class="brand" style="padding:0"><span class="brand-wordmark" aria-label="ERRECI">ER<em>RE</em>CI</span><span class="brand-product">PV Atlas<small>Gestione fotovoltaico</small></span></div><h2>Connessione non riuscita</h2><p>${txt(message)}</p><button class="btn btn-primary mt" data-action="reload">Riprova</button></div></div>`;}
function navButton(view,title,ico,count){return `<button class="nav-item ${state.view===view?'active':''}" data-view="${view}"><span class="ico">${icon(ico)}</span>${title}${count!==undefined?`<span class="nav-count">${count}</span>`:''}</button>`;}
function shellHtml(){
  const openQ=table('dati_da_verificare').filter(x=>(x.stato_revisione||'da_verificare')!=='confermato').length;
  const activeAnom=table('anomalie').filter(x=>(x.stato_lavorazione||'da_valutare')!=='risolta').length;
  const displayUser=state.mode==='demo'?'Anteprima fittizia':(state.user?.email||'Utente');
  const role=state.mode==='demo'?'Demo':({admin:'Amministratore',editor:'Editor',viewer:'Sola lettura'}[state.role]||'Utente');
  return `<div class="shell"><div class="mobile-overlay ${state.mobileMenu?'show':''}" data-action="close-menu"></div>
    <aside class="sidebar ${state.mobileMenu?'open':''}">
      <div class="brand"><span class="brand-wordmark" aria-label="ERRECI">ER<em>RE</em>CI</span><span class="brand-product">PV Atlas<small>Gestione fotovoltaico</small></span></div>
      <div><div class="side-label">Workspace</div><nav class="nav" aria-label="Navigazione">
        ${navButton('dashboard','Panoramica','dashboard')}
        ${navButton('impianti','Impianti','sun',table('impianti').length)}
        ${navButton('rapporti','Interventi','file',table('rapporti').length)}
        ${navButton('anomalie','Anomalie','alert',activeAnom)}
        ${navButton('qualita','Dati da verificare','eye',openQ)}
      </nav></div>
      <div><div class="side-label">Gestione dati</div><nav class="nav">${navButton('importa','Importa CSV','upload')} ${navButton('guida','Come funziona','info')}</nav></div>
      <div class="side-bottom"><div class="profile"><span class="avatar">${txt(displayUser[0]?.toUpperCase()||'U')}</span><div class="profile-meta"><b title="${txt(displayUser)}">${txt(displayUser)}</b><small>${txt(role)}</small></div></div>
        ${state.mode!=='demo'?`<button class="link-muted" data-view="account">${icon('info',14)} Password e account</button><button class="link-muted" data-action="logout">${icon('logout',14)} Esci dal portale</button>`:'<span class="side-footnote">Connetti Supabase per usare dati reali.</span>'}
        <div class="side-footnote">PV Atlas v2.1 · ERRECI</div></div>
    </aside>
    <main class="app-main"><header class="topbar"><div style="display:flex;align-items:center;gap:13px"><button class="menu-btn" data-action="menu" aria-label="Apri menu">${icon('menu')}</button><div class="breadcrumb">Workspace <span>/</span> <strong>${txt({dashboard:'Panoramica',impianti:'Impianti',rapporti:'Interventi',anomalie:'Anomalie',qualita:'Dati da verificare',importa:'Importazione CSV',guida:'Guida',account:'Password e account'}[state.view]||'Impianto')}</strong></div></div><div class="topactions"><span class="chip"><span class="dot"></span>${state.mode==='demo'?'Dati dimostrativi':'Database collegato'}</span>${state.mode==='demo'?'<span class="chip demo-chip">ANTEPRIMA</span>':`<span class="chip">${txt(state.role||'')}</span>`}</div></header>
      ${state.mode==='demo'?'<div class="notice">Modalità anteprima: i nomi e i valori mostrati sono <strong>fittizi</strong>. I sei rapporti reali non sono pubblicati su GitHub: si caricano in Supabase dall’area Importa CSV, dopo la configurazione.</div>':''}
      <section id="route" class="route-appear">${renderPage()}</section>
    </main></div>`;
}
function render(){
  if (!['demo','ready'].includes(state.mode)) return;
  root.className='';root.innerHTML=shellHtml();
  const search=document.querySelector('#search');if(search&&state.search) search.value=state.search;
}
function renderPage(){
  if(state.view==='impianti')return state.plantId?plantDetail():plantList();
  if(state.view==='rapporti')return state.reportId?reportDetail():reportList();
  return ({dashboard:dashboard,anomalie:anomaliesPage,qualita:qualityPage,importa:importPage,guida:guidePage,account:accountPage}[state.view]||dashboard)();
}
function heading(eyebrow,title,subtitle,action=''){
  return `<div class="hero"><div><div class="eyebrow">${txt(eyebrow)}</div><h1>${txt(title)}</h1><p class="subtitle">${txt(subtitle)}</p></div>${action}</div>`;
}
function sumPower(){return table('impianti').reduce((s,i)=>s+(Number(i.potenza_kwp_dichiarata)||0),0);}
function kpi(label,value,hint,ico,feature=false){return `<div class="kpi ${feature?'kpi-feature':''}"><div class="kpi-label"><span>${label}</span><span class="kpi-ico">${icon(ico,17)}</span></div><div class="kpi-value mono">${value}</div><div class="kpi-hint">${hint}</div></div>`;}
function dashboard(){
  const imp=table('impianti'), rep=table('rapporti'), inv=table('inverter');
  const issues=table('anomalie').filter(x=>(x.stato_lavorazione||'da_valutare')!=='risolta').length;
  const reviews=table('dati_da_verificare').filter(x=>(x.stato_revisione||'da_verificare')!=='confermato').length;
  const max=Math.max(1,...imp.map(x=>Number(x.potenza_kwp_dichiarata)||0));
  const top=[...imp].sort((a,b)=>(b.potenza_kwp_dichiarata||0)-(a.potenza_kwp_dichiarata||0)).slice(0,6);
  const recent=[...rep].sort((a,b)=>(b.data_inizio||'').localeCompare(a.data_inizio||'')).slice(0,5);
  return `${heading('Panoramica patrimonio','Tutto sotto controllo.','Una vista unificata sugli impianti fotovoltaici, le verifiche e le informazioni da consolidare.',`<button class="btn btn-primary" data-view="importa">${icon('upload')} Importa rapporti</button>`)}
    <div class="kpis">
      ${kpi('Potenza installata',fmt(sumPower()/1000)+' <span style="font-size:15px">MWp</span>','Potenza dichiarata', 'bolt',true)}
      ${kpi('Impianti',fmt(imp.length),'Siti censiti','sun')}
      ${kpi('Interventi',fmt(rep.length),fmt(inv.length)+' inverter registrati','file')}
      ${kpi('Da approfondire',fmt(issues+reviews),`${fmt(issues)} anomalie · ${fmt(reviews)} dati incerti`,'alert')}
    </div>
    <div class="two-columns mb"><section class="panel"><div class="panel-header"><div><h2>Distribuzione della potenza</h2><p class="muted">Impianti per potenza FV dichiarata</p></div><button class="panel-btn" data-view="impianti">Tutti gli impianti ${icon('arrow',13)}</button></div>
      <div class="chart-rows">${top.length?top.map(x=>`<div class="chart-row"><div class="chart-head"><strong title="${txt(x.denominazione)}">${txt(x.denominazione)}</strong><span class="mono">${fmt(x.potenza_kwp_dichiarata)} kWp</span></div><div class="bar-track"><div class="bar-fill" style="width:${Math.max(3,100*Number(x.potenza_kwp_dichiarata||0)/max)}%"></div></div></div>`).join(''):emptySmall('Nessun impianto disponibile.')}</div>
    </section><section class="panel"><div class="panel-header"><div><h2>Ultimi interventi</h2><p class="muted">Ordinati per data del rapporto</p></div><button class="panel-btn" data-view="rapporti">Apri archivio ${icon('arrow',13)}</button></div>
      <div class="record-list">${recent.length?recent.map(r=>`<div class="record-row"><span class="record-dot">${icon('file',16)}</span><div class="record-row-text"><strong>${txt(plantForReport(r)?.denominazione||r.id_impianto)}</strong><small>${asDate(r.data_inizio)} · ${txt(r.tipologia||'Intervento')}</small></div><button class="small-link" data-report="${txt(r.id)}">Apri</button></div>`).join(''):emptySmall('Nessun intervento disponibile.')}</div>
    </section></div>
    <div class="two-columns two-columns-even"><section class="panel"><div class="panel-header"><div><h2>Elementi da verificare</h2><p class="muted">Letture ambigue, dati mancanti e incongruenze</p></div><button class="panel-btn" data-view="qualita">Esamina ${icon('arrow',13)}</button></div>
      <div class="record-list">${table('dati_da_verificare').slice(0,4).map(x=>`<div class="record-row"><span class="record-dot">${icon('eye',16)}</span><div class="record-row-text"><strong>${txt(x.campo)}</strong><small>${txt(plantForRelated(x)?.denominazione||'')} · pag. ${v(x.pagina)}</small></div>${badge(x.categoria,x.categoria==='illeggibile'?'bad':'warn')}</div>`).join('')||emptySmall('Nessuna segnalazione.')}</div>
    </section><section class="panel"><div class="panel-header"><div><h2>Esiti delle verifiche</h2><p class="muted">Distribuzione dei controlli registrati</p></div><button class="panel-btn" data-view="anomalie">Anomalie ${icon('arrow',13)}</button></div>
    ${controlSummary(table('controlli'))}</section></div>`;
}
function controlSummary(arr){
  if(!arr.length)return emptySmall('Nessun controllo disponibile.');
  const n=arr.length, groups=[['positivo','Positivo','good'],['negativo','Negativo','bad'],['da_verificare','Da verificare','warn'],['non_indicato','Non indicato','neutral'],['non_applicabile','Non applicabile','neutral']];
  return `<div class="chart-rows">${groups.map(([key,label,css])=>{const cnt=arr.filter(x=>x.esito===key).length;return `<div class="chart-row"><div class="chart-head"><strong>${label}</strong><span class="mono">${cnt} / ${n}</span></div><div class="bar-track"><div class="bar-fill ${css==='bad'||css==='warn'?'amber':''}" style="width:${Math.max(cnt?2:0,cnt/n*100)}%"></div></div></div>`;}).join('')}</div>`;
}
function emptySmall(s){return `<p class="muted small">${txt(s)}</p>`;}
function emptyBlock(headingText,detail){return `<div class="empty"><div class="empty-glyph">${icon('layers',26)}</div><h3>${headingText}</h3><p>${detail}</p></div>`;}
function plantList(){
  const f=state.search.toLocaleLowerCase('it');
  const imp=table('impianti').filter(x=>[x.denominazione,x.citta,x.provincia,x.id].join(' ').toLocaleLowerCase('it').includes(f));
  return `${heading('Anagrafica','Impianti fotovoltaici','Apri un impianto per consultare scheda tecnica, inverter, misure e storico delle verifiche.')}
    <div class="toolbar"><label class="searchbox">${icon('search')}<input id="search" value="${txt(state.search)}" placeholder="Cerca per impianto o località" aria-label="Cerca impianti"></label><span class="muted small">${imp.length} impianti trovati</span></div>
    <div class="cards-grid">${imp.map(i=>{
      const r=latestFor(i.id), issues=filterByPlant('anomalie',i.id).length;
      return `<button class="plant-card" data-plant="${txt(i.id)}"><div class="plant-top"><span class="plant-mark">${icon('sun',21)}</span>${badge(i.collegamento||'FV','neutral')}</div><div><h3>${txt(i.denominazione)}</h3><p>${icon('pin',13)} ${txt(i.citta||'Località non indicata')} ${i.provincia?'('+txt(i.provincia)+')':''}</p></div><div class="plant-bottom"><div><div class="plant-power mono">${fmt(i.potenza_kwp_dichiarata)} <span>kWp</span></div><div class="tiny">${fmt(i.numero_moduli_dichiarato)} moduli · ${fmt(i.numero_inverter_dichiarato)} inverter</div></div><div class="text-right"><span class="tiny">${r?asDate(r.data_inizio):'Senza interventi'}</span><div class="tiny" style="margin-top:5px">${issues} anomalie</div></div></div></button>`;
    }).join('')||emptyBlock('Nessun impianto','Controlla i filtri o importa un file impianti.csv.')}</div>`;
}
function plantDetail(){
  const p=lookup('impianti',state.plantId);if(!p)return emptyBlock('Impianto non trovato','Torna all’elenco degli impianti.');
  const inv=filterByPlant('inverter',p.id),reports=table('rapporti').filter(x=>x.id_impianto===p.id).sort((a,b)=>(b.data_inizio||'').localeCompare(a.data_inizio||''));
  const strings=filterByPlant('stringhe',p.id),checks=filterByPlant('controlli',p.id),anoms=filterByPlant('anomalie',p.id),q=filterByPlant('dati_da_verificare',p.id);
  const tabs=[['panoramica','Panoramica'],['stringhe',`Stringhe (${strings.length})`],['controlli',`Controlli (${checks.length})`],['criticita',`Anomalie (${anoms.length})`],['strumenti','Contatori e rete']];
  let content='';
  if(state.plantTab==='panoramica')content=`<div class="two-columns mb"><section class="panel"><div class="panel-header"><h2>Dettagli impianto</h2></div><dl class="info-grid">
    ${infoRow('Denominazione',p.denominazione)}${infoRow('Indirizzo',[p.indirizzo,p.citta,p.provincia].filter(Boolean).join(', '))}${infoRow('Collegamento',p.collegamento)}${infoRow('Moduli',p.numero_moduli_dichiarato)}${infoRow('Produttore moduli',p.costruttore_moduli)}${infoRow('Modello moduli',p.modello_moduli)}${infoRow('Potenza modulo',p.potenza_modulo_wp?fmt(p.potenza_modulo_wp)+' Wp':null)}${infoRow('Installatore',p.installatore)}${infoRow('Tipologia contratto',p.tipo_contratto)}</dl>
  </section><section class="panel"><div class="panel-header"><h2>Inverter</h2><span class="muted small">${inv.length} registrati</span></div><div class="record-list">${inv.map(i=>`<div class="record-row"><span class="record-dot">${icon('bolt',16)}</span><div class="record-row-text"><strong>Inverter ${txt(i.numero)} · ${txt(i.modello||i.costruttore||'Senza modello')}</strong><small>Matricola: ${v(i.matricola)}</small></div><span class="record-row-right mono">${strings.filter(s=>s.id_inverter===i.id).length} stringhe</span></div>`).join('')||emptySmall('Nessun inverter.')}</div></section></div>
  <div class="two-columns two-columns-even"><section class="panel"><div class="panel-header"><h2>Storico interventi</h2></div><div class="record-list">${reports.map(r=>`<div class="record-row"><span class="record-dot">${icon('calendar',16)}</span><div class="record-row-text"><strong>${txt(r.tipologia||'Rapporto')}</strong><small>${asDate(r.data_inizio)} · ${txt(r.protocollo||'Protocollo non indicato')}</small></div><button class="small-link" data-report="${txt(r.id)}">Dettagli</button></div>`).join('')||emptySmall('Nessun rapporto.')}</div></section><section class="panel"><div class="panel-header"><h2>Qualità dei dati</h2></div><div class="summary-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:16px"><div class="summary-item"><label>Da verificare</label><strong class="mono">${q.filter(x=>(x.stato_revisione||'da_verificare')!=='confermato').length}</strong></div><div class="summary-item"><label>Anomalie riportate</label><strong class="mono">${anoms.length}</strong></div></div><p class="muted small">I valori trascritti dai PDF mantengono la pagina di origine. Le incongruenze non vengono corrette automaticamente.</p></section></div>`;
  if(state.plantTab==='stringhe')content=`<div class="panel"><div class="panel-header"><div><h2>Misure stringhe</h2><p class="muted">Tensioni e correnti rilevate nel rapporto. Campi vuoti = non disponibili.</p></div><span class="chip">${strings.length} righe</span></div>${measureTable(strings)}</div>`;
  if(state.plantTab==='controlli')content=`<div class="panel"><div class="panel-header"><h2>Esiti verifiche</h2><span class="chip">${checks.length} controlli</span></div>${controlsTable(checks)}</div>`;
  if(state.plantTab==='criticita')content=`<div class="stack"><div class="panel"><div class="panel-header"><h2>Anomalie segnalate</h2></div><div class="issue-grid">${anoms.map(issueCard).join('')||emptySmall('Nessuna anomalia registrata.')}</div></div><div class="panel"><div class="panel-header"><h2>Dati da verificare</h2></div><div class="issue-grid">${q.map(reviewCard).join('')||emptySmall('Nessun dato da verificare.')}</div></div></div>`;
  if(state.plantTab==='strumenti'){
    const meters=filterByPlant('contatori',p.id);
    const readings=table('letture_contatori').filter(r=>meters.some(m=>m.id===r.id_contatore));
    const net=filterByPlant('rete',p.id);
    content=`<div class="stack"><section class="panel"><div class="panel-header"><h2>Contatori</h2><span class="chip">${meters.length} censiti</span></div>
      ${meters.length?`<div class="data-table-wrapper"><table class="data-table"><thead><tr><th>Categoria</th><th>Marca / modello</th><th>Matricola</th><th>Fattore K</th><th>Taratura</th><th>Pag.</th></tr></thead><tbody>${meters.map(m=>`<tr><td><strong>${txt(m.categoria)}</strong></td><td>${v(m.marca_modello)}</td><td class="mono">${v(m.matricola)}</td><td class="mono">${fmt(m.fattore_k)}</td><td>${v(m.scadenza_taratura)}</td><td class="mono">${v(m.pagina)}</td></tr>`).join('')}</tbody></table></div>`:emptySmall('Nessun contatore nel rapporto.')}
      </section><section class="panel"><div class="panel-header"><h2>Letture contatori</h2><span class="chip">${readings.length} letture</span></div>
      ${readings.length?`<div class="data-table-wrapper"><table class="data-table"><thead><tr><th>Contatore</th><th>Periodo</th><th>Registro</th><th>Valore</th><th>Unità</th><th>Pag.</th></tr></thead><tbody>${readings.map(r=>`<tr><td><strong>${txt(lookup('contatori',r.id_contatore)?.categoria||r.id_contatore)}</strong></td><td>${v(r.periodo)}</td><td class="mono">${v(r.registro)}</td><td class="mono">${fmt(r.valore)}</td><td>${v(r.unita)}</td><td class="mono">${v(r.pagina)}</td></tr>`).join('')}</tbody></table></div>`:emptySmall('Nessuna lettura nel rapporto.')}
      </section><section class="panel"><div class="panel-header"><div><h2>Rete di monitoraggio</h2><p class="muted">Indirizzi IP locali riservati agli utenti autorizzati.</p></div><span class="chip">${net.length} componenti</span></div>
      ${net.length?`<div class="data-table-wrapper"><table class="data-table"><thead><tr><th>Componente</th><th>IP locale</th><th>Note</th><th>Pag.</th></tr></thead><tbody>${net.map(n=>`<tr><td><strong>${txt(n.componente)}</strong></td><td class="mono">${v(n.indirizzo_ip)}</td><td class="wrap">${v(n.note)}</td><td class="mono">${v(n.pagina)}</td></tr>`).join('')}</tbody></table></div>`:emptySmall('Rete non documentata.')}
      </section></div>`;
  }

  return `<div class="detail-heading"><button class="backbtn" data-action="back-plants" aria-label="Torna agli impianti">${icon('left')}</button><div><div class="eyebrow" style="margin:0">Scheda impianto</div><h1 style="font-size:clamp(24px,3.2vw,35px)">${txt(p.denominazione)}</h1></div></div>
    <div class="detail-meta mb"><span class="chip">${icon('pin',13)} ${txt(p.citta||'—')} ${p.provincia?'· '+txt(p.provincia):''}</span><span class="chip">${v(p.collegamento)}</span><span class="chip">${reports.length} rapporti</span></div>
    <div class="summary-grid"><div class="summary-item"><label>Potenza FV dichiarata</label><strong class="mono">${fmt(p.potenza_kwp_dichiarata)} kWp</strong></div><div class="summary-item"><label>Moduli dichiarati</label><strong class="mono">${fmt(p.numero_moduli_dichiarato)}</strong></div><div class="summary-item"><label>Inverter censiti</label><strong class="mono">${inv.length}</strong></div><div class="summary-item"><label>Ultimo rapporto</label><strong style="font-size:14px">${reports.length?asDate(reports[0].data_inizio):'—'}</strong></div></div>
    <div class="toolbar" style="margin-top:24px"><div class="seg-tabs">${tabs.map(([id,label])=>`<button data-planttab="${id}" class="${state.plantTab===id?'active':''}">${label}</button>`).join('')}</div></div>${content}`;
}
function infoRow(label,value){return `<div class="info-row"><dt>${txt(label)}</dt><dd>${v(value)}</dd></div>`;}
function measureTable(strings){
  if(!strings.length)return emptyBlock('Nessuna misura','Carica stringhe.csv con i valori per ciascun inverter.');
  const sorted=[...strings].sort((a,b)=>String(a.id_inverter).localeCompare(String(b.id_inverter),'it',{numeric:true})||String(a.stringa).localeCompare(String(b.stringa),'it',{numeric:true}));
  return `<div class="data-table-wrapper"><table class="data-table"><thead><tr><th>Stringa</th><th>Inverter</th><th>Moduli</th><th>Voc (V)</th><th>Vmpp (V)</th><th>Impp (A)</th><th>Qualità lettura</th><th>PDF</th></tr></thead><tbody>${sorted.map(s=>`<tr><td><strong class="mono">${txt(s.stringa)}</strong></td><td>${txt(lookup('inverter',s.id_inverter)?.numero||s.id_inverter)}</td><td class="mono">${v(s.moduli)}</td><td class="mono">${fmt(s.voc_v)}</td><td class="mono">${fmt(s.vmpp_v)}</td><td class="mono">${fmt(s.impp_a)}</td><td>${badge(s.qualita_lettura||'Non indicata',s.qualita_lettura==='alta'?'good':s.qualita_lettura==='media'?'warn':'neutral')}</td><td class="mono">${v(s.pagina)}</td></tr>`).join('')}</tbody></table></div>`;
}
function controlsTable(checks){
  if(!checks.length)return emptySmall('Nessun controllo.');
  return `<div class="data-table-wrapper"><table class="data-table"><thead><tr><th>Sezione</th><th>Verifica</th><th>Esito</th><th>Note</th><th>PDF</th></tr></thead><tbody>${checks.map(c=>`<tr><td>${txt(c.sezione)}</td><td class="wrap"><strong>${txt(c.verifica)}</strong></td><td>${badge(esitoLabel(c.esito),esitoStyle(c.esito))}</td><td class="wrap">${v(c.note)}</td><td class="mono">${v(c.pagina)}</td></tr>`).join('')}</tbody></table></div>`;
}
function reportList(){
  const rep=[...table('rapporti')].sort((a,b)=>(b.data_inizio||'').localeCompare(a.data_inizio||''));
  return `${heading('Archivio','Interventi e collaudi','Uno storico consultabile per impianto e data. Ogni scheda rimanda alle verifiche e al documento di origine.')}
    <section class="panel"><div class="data-table-wrapper"><table class="data-table"><thead><tr><th>Data</th><th>Impianto</th><th>Tipo intervento</th><th>Protocollo</th><th>Esito</th><th></th></tr></thead><tbody>${rep.map(r=>`<tr><td class="mono">${asDate(r.data_inizio)}</td><td><strong>${txt(plantForReport(r)?.denominazione||r.id_impianto)}</strong></td><td>${v(r.tipologia)}</td><td class="mono">${v(r.protocollo)}</td><td>${badge(esitoLabel(r.esito),esitoStyle(r.esito))}</td><td><button class="small-link" data-report="${txt(r.id)}">Apri ${icon('arrow',13)}</button></td></tr>`).join('')}</tbody></table></div></section>`;
}
function reportDetail(){
  const r=reportOf(state.reportId);if(!r)return emptyBlock('Rapporto non trovato','Torna all’archivio.');
  const d=lookup('documenti',r.id_documento),p=plantForReport(r);
  const controls=table('controlli').filter(x=>x.id_rapporto===r.id),strings=table('stringhe').filter(x=>x.id_rapporto===r.id),issues=table('anomalie').filter(x=>x.id_rapporto===r.id),checks=table('dati_da_verificare').filter(x=>x.id_rapporto===r.id);
  return `<div class="detail-heading"><button class="backbtn" data-action="back-reports">${icon('left')}</button><div><div class="eyebrow">Rapporto tecnico</div><h1 style="font-size:clamp(24px,3.2vw,35px)">${txt(p?.denominazione||r.id_impianto)}</h1></div></div>
    <div class="detail-meta mb"><span class="chip">${icon('calendar',13)} ${asDate(r.data_inizio)}</span><span class="chip">${v(r.protocollo)}</span>${badge(esitoLabel(r.esito),esitoStyle(r.esito))}</div>
    <div class="summary-grid"><div class="summary-item"><label>Verifiche</label><strong class="mono">${controls.length}</strong></div><div class="summary-item"><label>Misure stringhe</label><strong class="mono">${strings.length}</strong></div><div class="summary-item"><label>Anomalie</label><strong class="mono">${issues.length}</strong></div><div class="summary-item"><label>Dati incerti</label><strong class="mono">${checks.length}</strong></div></div>
    <div class="panel mb"><div class="panel-header"><h2>Documento originale</h2></div><dl class="info-grid">${infoRow('Nome file PDF',d?.file_pdf)}${infoRow('Pagine',d?.pagine)}${infoRow('Tipologia',r.tipologia)}${infoRow('Esito',esitoLabel(r.esito))}${infoRow('Note',r.note)}${infoRow('Origine dato',d?.estrazione)}</dl><p class="muted tiny mt">Il portale conserva il nome del PDF, non il documento originale. Pagina di provenienza disponibile nelle tabelle.</p></div>
    <section class="panel mb"><div class="panel-header"><h2>Controlli eseguiti</h2></div>${controlsTable(controls)}</section>
    <section class="panel"><div class="panel-header"><h2>Misure stringhe</h2></div>${measureTable(strings)}</section>`;
}
function issueCard(a){
  const st=a.stato_lavorazione||'da_valutare',p=plantForRelated(a);
  return `<article class="issue"><div class="issue-header"><span class="status ${a.categoria==='sicurezza'?'bad':'neutral'}">${txt(a.categoria)}</span><small>Pag. ${v(a.pagina)} · ${txt(p?.denominazione||a.id_rapporto)}</small></div>
    <h3>${txt(a.descrizione)}</h3>${a.azione_raccomandata?`<p><strong>Indicazione:</strong> ${txt(a.azione_raccomandata)}</p>`:''}${a.nota_operativa?`<p><strong>Nota operativa:</strong> ${txt(a.nota_operativa)}</p>`:''}
    <div class="issue-footer"><small>Stato operativo</small><select class="mini-select" aria-label="Stato anomalia" data-status-kind="anomalie" data-id="${txt(a.id)}" ${!isEditor()||state.mode==='demo'?'disabled':''}>
      ${[['da_valutare','Da valutare'],['in_lavorazione','In lavorazione'],['risolta','Risolta']].map(([val,label])=>`<option value="${val}" ${st===val?'selected':''}>${label}</option>`).join('')}</select>
      ${isEditor()&&state.mode!=='demo'?`<button class="small-link" data-note-anomalia="${txt(a.id)}">Aggiungi nota</button>`:''}</div></article>`;
}
function reviewCard(x){
  const st=x.stato_revisione||'da_verificare',p=plantForRelated(x);
  return `<article class="issue"><div class="issue-header"><span class="status ${x.categoria==='illeggibile'?'bad':'warn'}">${txt(x.categoria)}</span><small>Pag. ${v(x.pagina)} · ${txt(p?.denominazione||x.id_rapporto)}</small></div><h3>${txt(x.campo)}</h3><p>${txt(x.dettaglio)}</p>${x.lettura_ipotizzata?`<p><strong>Lettura ipotizzata:</strong> ${txt(x.lettura_ipotizzata)}</p>`:''}${x.valore_confermato?`<p><strong>Valore confermato:</strong> ${txt(x.valore_confermato)}</p>`:''}
  <div class="issue-footer"><small>Stato revisione</small><select class="mini-select" aria-label="Stato dato" data-status-kind="dati_da_verificare" data-id="${txt(x.id)}" ${!isEditor()||state.mode==='demo'?'disabled':''}>
    ${[['da_verificare','Da verificare'],['in_verifica','In verifica'],['confermato','Confermato']].map(([val,label])=>`<option value="${val}" ${st===val?'selected':''}>${label}</option>`).join('')}</select>
    ${isEditor()&&state.mode!=='demo'?`<button class="small-link" data-confirm-value="${txt(x.id)}">${x.valore_confermato?'Modifica conferma':'Conferma valore'}</button>`:''}</div></article>`;
}
function anomaliesPage(){
  let all=table('anomalie');
  if(state.issueFilter!=='tutte')all=all.filter(x=>(x.stato_lavorazione||'da_valutare')===state.issueFilter);
  const count=table('anomalie').filter(x=>(x.stato_lavorazione||'da_valutare')!=='risolta').length;
  return `${heading('Manutenzione & sicurezza','Anomalie rilevate','Indicazioni estratte dai rapporti: non sono automaticamente diagnosi o ordini di lavoro.')}
    <div class="toolbar"><div class="seg-tabs">${[['tutte','Tutte'],['da_valutare','Da valutare'],['in_lavorazione','In corso'],['risolta','Risolte']].map(([key,label])=>`<button class="${state.issueFilter===key?'active':''}" data-issue-filter="${key}">${label}</button>`).join('')}</div><span class="muted small">${count} elementi non risolti</span></div>
    <div class="issue-grid">${all.map(issueCard).join('')||emptyBlock('Nessuna anomalia','Nessun elemento corrisponde al filtro selezionato.')}</div>`;
}
function qualityPage(){
  let all=table('dati_da_verificare');
  if(state.reviewFilter!=='tutte')all=all.filter(x=>x.categoria===state.reviewFilter);
  return `${heading('Qualità del dato','Valori da verificare','Ogni trascrizione dubbia rimane separata dalla misura originale; la conferma non riscrive il dato sorgente.')}
    <div class="toolbar"><div class="seg-tabs">${[['tutte','Tutti'],['illeggibile','Illeggibili'],['ambiguo','Ambigui'],['mancante','Mancanti'],['incongruente','Incongruenti']].map(([key,label])=>`<button class="${state.reviewFilter===key?'active':''}" data-review-filter="${key}">${label}</button>`).join('')}</div><span class="muted small">${all.length} elementi</span></div>
    <div class="issue-grid">${all.map(reviewCard).join('')||emptyBlock('Nessuna verifica aperta','Non risultano voci per il filtro selezionato.')}</div>`;
}
function importPage(){
  const demo=state.mode==='demo',files=state.pendingFiles;
  const total=files.reduce((s,x)=>s+x.rows.length,0),valid=files.length>0&&files.every(x=>!x.errors.length);
  return `${heading('Gestione dati','Importazione CSV','Carica uno o più file CSV per aggiornare gli impianti e le verifiche. I record vengono riconosciuti dal loro ID univoco.')}
    ${demo?'<div class="callout mb">Sei nella modalità dimostrativa. Qui puoi verificare il formato dei CSV, ma per importarli davvero devi configurare Supabase e accedere come editor.</div>':''}
    <div class="two-columns"><section class="panel"><div class="panel-header"><div><h2>Carica i file</h2><p class="muted">CSV UTF-8, uno per tabella (anche più file insieme).</p></div></div>
      <div class="import-drop" id="dropzone" role="button" tabindex="0" aria-label="Seleziona file CSV"><div>${icon('upload',35)}</div><h3>Trascina qui i CSV</h3><p>oppure clicca per selezionare più file. Sono supportati separatori “,” e “;”, virgolette e decimali italiani.</p><span class="btn btn-ghost btn-sm">Seleziona CSV</span></div>
      <input type="file" multiple accept=".csv,text/csv" id="csv-files" class="screen-reader" />
      ${files.length?`<div class="import-list">${files.map(x=>`<div class="file-item ${x.errors.length?'error':''}"><div><strong>${txt(x.name)}</strong><small>${txt(x.table||'Tipo non riconosciuto')} · ${x.rows.length} righe${x.errors.length?' · '+x.errors.length+' errori':''}</small>${x.errors.length?`<small class="danger">${txt(x.errors.slice(0,4).join(' · '))}</small>`:''}</div>${badge(x.errors.length?'Errore':'Pronto',x.errors.length?'bad':'good')}</div>`).join('')}</div><p class="muted small">${total} record letti da ${files.length} file.</p>
       ${state.importing?`<div class="progress"><div class="progress-fill" style="width:${state.importProgress}%"></div></div><p class="muted small mt">Caricamento in corso: ${state.importProgress}%</p>`:''}
       <button class="btn btn-primary full mt" data-action="import" ${!valid||demo||!isEditor()||state.importing?'disabled':''}>${icon('upload')} Conferma importazione (${total} record)</button>`:''}
      <p class="muted tiny mt">Le tabelle vengono caricate nell’ordine delle dipendenze. L’importazione è ripetibile: a parità di ID aggiorna i dati esistenti, senza creare copie. Eventuali errori di rete possono interrompere il caricamento: riesegui gli stessi CSV per completarlo.</p>
    </section><section class="stack"><section class="panel"><div class="panel-header"><h2>Formato richiesto</h2></div><p class="muted small">Usa i nomi di file qui sotto. Ogni CSV deve avere l’intestazione prevista. I file non presenti non vengono modificati.</p>
      <div class="record-list mt">${TABLE_ORDER.map(t=>`<div class="record-row"><div class="record-row-text"><strong class="mono">${t}.csv</strong><small>${TABLE_COLUMNS[t].length} colonne definite</small></div><button class="small-link" data-template="${t}">${icon('download',13)} Modello</button></div>`).join('')}</div></section>
      <section class="panel"><h2 style="margin-bottom:11px">Importazioni recenti</h2>${table('import_history').length?`<div class="record-list">${[...table('import_history')].sort((a,b)=>String(b.imported_at).localeCompare(String(a.imported_at))).slice(0,6).map(x=>`<div class="record-row"><span class="record-dot">${icon('check',15)}</span><div class="record-row-text"><strong>${txt(x.file_name)}</strong><small>${fmt(x.row_count)} righe · ${txt(x.imported_at?.slice(0,10)||'')}</small></div></div>`).join('')}</div>`:emptySmall('Nessuna importazione registrata.')}</section></section></div>`;
}
function accountPage(){
  if(state.mode!=='ready')return '';
  return `${heading('Accesso protetto','Password e account','Modifica la password del tuo utente senza ricorrere alle email di accesso.')}
    <div class="panel pv-account-panel">
      <h2>Modifica password</h2>
      <p class="soft small mt">Utente: <strong>${txt(state.user?.email||'')}</strong>. Usa una password nuova e unica di almeno 12 caratteri. Non verrà salvata nel portale.</p>
      <form id="change-password-form" class="pv-change-password-form" autocomplete="off">
        <div class="field"><label for="current-password">Password attuale</label><input id="current-password" name="current_password" type="password" autocomplete="current-password" required /></div>
        <div class="field"><label for="new-password">Nuova password</label><input id="new-password" name="new_password" type="password" minlength="12" autocomplete="new-password" required /></div>
        <div class="field"><label for="confirm-password">Conferma nuova password</label><input id="confirm-password" name="confirm_password" type="password" minlength="12" autocomplete="new-password" required /></div>
        <button class="btn btn-primary" type="submit">Aggiorna password ${icon('check')}</button>
      </form>
      <p class="small muted mt">Se Supabase richiede una riautenticazione tramite email, non disabilitare la protezione: verifica la configurazione con l'amministratore.</p>
    </div>`;
}
function guidePage(){return `${heading('Configurazione e utilizzo','Come funziona PV Atlas','Un unico archivio per i rapporti di manutenzione, collegato al database Supabase.')}
  <div class="stack"><div class="panel"><h2>1. Configura il database</h2><p class="soft small mt">Esegui <code>supabase/schema.sql</code> nel SQL Editor del progetto Supabase. Le tabelle hanno il prefisso <code>pv_</code> per non interferire con altre applicazioni. La sicurezza RLS richiede un utente autorizzato nella tabella <code>pv_portal_members</code>.</p></div>
  <div class="panel"><h2>2. Connetti il portale</h2><p class="soft small mt">Modifica <code>config.js</code> inserendo Project URL e publishable/anon key. NON inserire service_role o password. Pubblica su GitHub Pages: Settings → Pages → Deploy from a branch → main / (root).</p></div>
  <div class="panel"><h2>3. Importa i rapporti esistenti</h2><p class="soft small mt">Decomprimi lo ZIP di importazione iniziale privato e seleziona gli 11 CSV dall’area Importa. In seguito, per ogni nuovo PDF, puoi preparare CSV con gli stessi nomi di tabella e ID stabili. I dati incerti rimangono segnalati a parte.</p></div>
  <div class="panel"><h2>4. Controlla le trascrizioni</h2><p class="soft small mt">I dati provenienti da scansioni e appunti a mano devono essere verificati contro il PDF. Il portale non considera automaticamente risolta un’anomalia e non sostituisce le verifiche tecniche.</p></div></div>`;}

async function saveStatus(tableName,id,data){
  if(!isEditor()||state.mode!=='ready')return;
  const realTable=`pv_${tableName}`;
  const {error}=await state.client.from(realTable).update({...data,updated_at:new Date().toISOString()}).eq('id',id);
  if(error){showToast(`Modifica non salvata: ${error.message}`,true);await refresh();return;}
  const row=lookup(tableName,id);if(row)Object.assign(row,data);showToast('Modifica salvata');render();
}
function downloadTemplate(tableName){
  const content='\uFEFF'+TABLE_COLUMNS[tableName].join(';')+'\r\n';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));a.download=`${tableName}.csv`;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
async function readFiles(files){
  const result=[];
  for(const f of files){
    let tab=tableFromFilename(f.name),rows=[],errors=[];
    if(f.size>15*1024*1024){errors.push('File troppo grande (massimo 15 MB)');}
    else if(!tab)errors.push('Nome CSV non riconosciuto. Usa ad esempio stringhe.csv.');
    else{
      try{const parsed=parseCSV(await f.text());const out=validateCSV(tab,parsed);rows=out.rows;errors=out.errors;if(!rows.length)errors.push('Nessuna riga dati.');}
      catch(e){errors.push(e.message);}
    }
    result.push({name:f.name,table:tab,rows,errors});
  }
  const duplicate=result.filter(x=>x.table&&result.filter(y=>y.table===x.table).length>1);
  duplicate.forEach(x=>x.errors.push('Sono stati selezionati più CSV per la stessa tabella. Uniscili prima di importarli.'));
  state.pendingFiles=result;state.view='importa';render();
}
async function importFiles(){
  if(state.mode!=='ready'||!isEditor()||state.importing)return;
  if(state.pendingFiles.some(x=>x.errors.length)||!state.pendingFiles.length){showToast('Controlla i file prima di importarli.',true);return;}
  const files=[...state.pendingFiles].sort((a,b)=>TABLE_ORDER.indexOf(a.table)-TABLE_ORDER.indexOf(b.table));
  const total=files.reduce((s,x)=>s+x.rows.length,0);
  let done=0;state.importing=true;state.importProgress=0;render();
  try{
    for(const f of files){
      for(let off=0;off<f.rows.length;off+=200){
        const batch=f.rows.slice(off,off+200);
        const ignoreDuplicates=['anomalie','dati_da_verificare'].includes(f.table);
        const {error}=await state.client.from(`pv_${f.table}`).upsert(batch,{onConflict:'id',ignoreDuplicates});
        if(error)throw new Error(`${f.name} (dalla riga ${off+2}): ${error.message}`);
        done+=batch.length;state.importProgress=Math.round(done/total*100);
        const el=document.querySelector('.progress-fill');if(el)el.style.width=state.importProgress+'%';
      }
      const {error:logErr}=await state.client.from('pv_import_history').insert({file_name:f.name,table_name:f.table,row_count:f.rows.length,imported_by:state.user.id});
      if(logErr)console.warn('Log import non salvato:',logErr.message);
    }
    state.pendingFiles=[];await refresh();state.view='dashboard';showToast(`Importazione completata: ${total} record`);
  }catch(e){showToast('Importazione interrotta: '+e.message,true);console.error('Import error:',e);}
  finally{state.importing=false;state.importProgress=0;render();}
}
async function fetchAll(tableName){
  const result=[];let cursor=0;
  while(true){
    const {data,error}=await state.client.from('pv_'+tableName).select('*').order('id',{ascending:true}).range(cursor,cursor+999);
    if(error)throw new Error(`${tableName}: ${error.message}`);
    result.push(...(data||[]));
    if(!data||data.length<1000)break;
    cursor+=1000;
    if(cursor>200000)throw new Error('Troppe righe. Contattare l’amministratore per una paginazione server-side.');
  }
  return result;
}
async function refresh(){
  const tables=[...TABLE_ORDER,'import_history'];
  const data=await Promise.all(tables.map(t=>fetchAll(t)));
  state.data=Object.fromEntries(tables.map((t,i)=>[t,data[i]]));
}
async function authenticate(){
  if(!state.client)return;
  try{
    const {data:{session},error}=await state.client.auth.getSession();if(error)throw error;
    if(!session?.user){renderLogin();return;}
    const {data:member,error:memberErr}=await state.client.from('pv_portal_members').select('role').eq('user_id',session.user.id).maybeSingle();
    if(memberErr)throw memberErr;
    if(!member){state.user=session.user;renderLogin({denied:true});return;}
    state.user=session.user;state.role=member.role;
    await refresh();state.mode='ready';render();
  }catch(e){renderError(e.message||String(e));}
}
async function loadSupabaseClient(){
  if(window.supabase?.createClient)return;
  await new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    script.async=true;
    script.onload=resolve;script.onerror=()=>reject(new Error('Impossibile caricare la libreria Supabase dal CDN.'));
    document.head.appendChild(script);
  });
}
async function bootstrap(){
  const c=window.PV_ATLAS_CONFIG||{};
  if(!c.supabaseUrl||!c.supabasePublishableKey){state.data=structuredClone(DEMO);state.mode='demo';render();return;}
  try{
    await loadSupabaseClient();
    state.client=window.supabase.createClient(c.supabaseUrl,c.supabasePublishableKey);
    state.client.auth.onAuthStateChange((_event,_session)=>{
      // Supabase: evitare query nella callback di stato; proseguire fuori dalla callback.
      setTimeout(()=>{if(state.mode!=='boot')authenticate();},0);
    });
    await authenticate();
  }catch(e){renderError(e.message||String(e));}
}

// Event delegation: mantiene la logica separata dal rendering HTML.
document.addEventListener('click',async ev=>{
  const el=ev.target.closest('[data-view],[data-action],[data-plant],[data-report],[data-planttab],[data-issue-filter],[data-review-filter],[data-template],[data-note-anomalia],[data-confirm-value]');
  if(!el)return;
  if(el.dataset.view){state.view=el.dataset.view;state.mobileMenu=false;state.search='';state.plantId=null;state.reportId=null;render();window.scrollTo({top:0,behavior:'instant'});return;}
  if(el.dataset.plant){state.view='impianti';state.plantId=el.dataset.plant;state.plantTab='panoramica';render();window.scrollTo(0,0);return;}
  if(el.dataset.report){state.view='rapporti';state.reportId=el.dataset.report;render();window.scrollTo(0,0);return;}
  if(el.dataset.planttab){state.plantTab=el.dataset.planttab;render();return;}
  if(el.dataset.issueFilter){state.issueFilter=el.dataset.issueFilter;render();return;}
  if(el.dataset.reviewFilter){state.reviewFilter=el.dataset.reviewFilter;render();return;}
  if(el.dataset.template){downloadTemplate(el.dataset.template);return;}
  if(el.dataset.noteAnomalia){
    const row=lookup('anomalie',el.dataset.noteAnomalia),input=prompt('Nota operativa (non modifica il PDF originale):',row?.nota_operativa||'');
    if(input!==null)await saveStatus('anomalie',el.dataset.noteAnomalia,{nota_operativa:input});return;
  }
  if(el.dataset.confirmValue){
    const row=lookup('dati_da_verificare',el.dataset.confirmValue),input=prompt('Valore verificato sull’originale (rimane tracciato separatamente):',row?.valore_confermato||'');
    if(input!==null){await saveStatus('dati_da_verificare',el.dataset.confirmValue,{valore_confermato:input,stato_revisione:input.trim()?'confermato':'in_verifica'});}return;
  }
  const action=el.dataset.action;
  if(action==='back-plants'){state.plantId=null;state.view='impianti';render();return;}
  if(action==='back-reports'){state.reportId=null;state.view='rapporti';render();return;}
  if(action==='menu'){state.mobileMenu=true;render();return;}
  if(action==='close-menu'){state.mobileMenu=false;render();return;}
  if(action==='reload'){window.location.reload();return;}
  if(action==='logout'){await state.client?.auth.signOut();state.user=null;state.role=null;renderLogin();return;}
  if(action==='import'){await importFiles();return;}
});
document.addEventListener('input',ev=>{
  if(ev.target.id==='search'){
    state.search=ev.target.value;const pos=ev.target.selectionStart;render();
    const target=document.querySelector('#search');if(target){target.focus();target.setSelectionRange(pos,pos);}
  }
});
document.addEventListener('submit',async ev=>{
  if(ev.target.id==='login-form'){
    ev.preventDefault();
    if(!state.client)return;
    const email=ev.target.elements.email.value.trim();
    const password=ev.target.elements.password.value;
    if(!email||!password)return;
    const submit=ev.target.querySelector('button[type=submit]');
    if(submit.disabled)return;
    submit.disabled=true;
    submit.textContent='Accesso in corso…';
    try{
      const {error}=await state.client.auth.signInWithPassword({email,password});
      if(error)throw error;
      await authenticate();
    }catch(e){
      const message=String(e?.message||'');
      const human=/invalid login credentials|invalid credentials/i.test(message)
        ? 'Email o password non corretti. Verifica le credenziali e riprova.'
        : /email not confirmed/i.test(message)
          ? 'Indirizzo email non ancora confermato nel progetto Supabase.'
          : /rate limit|too many requests/i.test(message)
            ? 'Troppi tentativi di accesso: riprova più tardi.'
            : 'Accesso non riuscito: '+message;
      renderLogin({error:human,email});
    }
    return;
  }
  if(ev.target.id==='change-password-form'){
    ev.preventDefault();
    if(!state.client||state.mode!=='ready')return;
    const current=ev.target.elements.current_password.value;
    const updated=ev.target.elements.new_password.value;
    const confirmed=ev.target.elements.confirm_password.value;
    if(updated.length<12){showToast('La nuova password deve avere almeno 12 caratteri.',true);return;}
    if(updated!==confirmed){showToast('La conferma non coincide con la nuova password.',true);return;}
    if(updated===current){showToast('La nuova password deve essere diversa da quella attuale.',true);return;}
    const submit=ev.target.querySelector('button[type=submit]');
    if(submit.disabled)return;
    submit.disabled=true;
    submit.textContent='Aggiornamento in corso…';
    try{
      // Il metodo autenticato aggiorna la password tramite Supabase Auth.
      const {error}=await state.client.auth.updateUser({password:updated,current_password:current});
      if(error)throw error;
      ev.target.reset();
      showToast('Password aggiornata. Usa la nuova password al prossimo accesso.');
    }catch(e){showToast('Impossibile aggiornare la password: '+String(e?.message||e),true);}
    finally{submit.disabled=false;submit.textContent='Aggiorna password';}
  }
});
document.addEventListener('change',async ev=>{
  if(ev.target.id==='csv-files'){
    await readFiles([...ev.target.files]);ev.target.value='';
  }
  if(ev.target.dataset.statusKind){
    const t=ev.target.dataset.statusKind,id=ev.target.dataset.id;
    const field=t==='anomalie'?'stato_lavorazione':'stato_revisione';
    await saveStatus(t,id,{[field]:ev.target.value});
  }
});
document.addEventListener('dragover',ev=>{
  if(ev.target.closest('#dropzone')){ev.preventDefault();ev.target.closest('#dropzone').classList.add('dragover');}
});
document.addEventListener('dragleave',ev=>{
  if(ev.target.closest('#dropzone'))ev.target.closest('#dropzone').classList.remove('dragover');
});
document.addEventListener('drop',async ev=>{
  const zone=ev.target.closest('#dropzone');if(!zone)return;ev.preventDefault();zone.classList.remove('dragover');
  const files=[...ev.dataTransfer.files].filter(f=>f.name.toLowerCase().endsWith('.csv'));if(files.length)await readFiles(files);
});
document.addEventListener('click',ev=>{
  if(ev.target.closest('#dropzone')&&!ev.target.closest('[data-action]'))document.querySelector('#csv-files')?.click();
});
document.addEventListener('keydown',ev=>{
  if((ev.key==='Enter'||ev.key===' ')&&ev.target.id==='dropzone') {ev.preventDefault();document.querySelector('#csv-files')?.click();}
});
bootstrap();
