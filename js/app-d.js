/* Version D – helt nyt design: «Sætningen».
   Forsiden er én sætning, man udfylder («Jeg vil se mandaterne i Hørsholm ved Kommunalvalg 2025»), og svaret opdateres under den uden sideskift.
   Visuelt sprog: stemmeseddel (bogstav i boks, søjle), blanket (udfyldte felter), Storskærm til valgcaféen.
   Bygger på version C's datalag og live-simulation (app-c.js). Valgtal pr. kommune er officielle (Danmarks Statistik); afstemningsområder og kandidatnavne er opdigtede. */
(function () {
  'use strict';
  window.VXD = { init };

  function init(S) {
    const H = window.VH;
    const { h, fmtN, fmtP, sgn, href, log, csv, download, D, KOM, byId, ELS, REG } = H;
    const { LIVE, live, isCounted, simClock, hemicycle, allKV, allFV, FV, KV, PREV, PN } = S;
    const $ = (sel, root) => (root || document).querySelector(sel);
    const FOCKEY = 'valg.minKommune';
    const loadFoc = () => { try { const v = localStorage.getItem(FOCKEY); return v && byId[v] ? v : null; } catch (e) { return null; } };
    const saveFoc = v => { try { if (v) localStorage.setItem(FOCKEY, v); else localStorage.removeItem(FOCKEY); } catch (e) { /* ingen lagring */ } };
    const lowerFirst = t => /^Europa/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); /* Europa-Parlamentsvalg bevarer stort E */
    const sk = Object.fromEntries(FV.storkredse.map(x => [x.id, x]));
    const komSorted = KOM.slice().sort((a, b) => a.name.localeCompare(b.name, 'da'));
    const DOTS = Object.keys(D.parties);
    const yr = v => +((String((ELS[v] || {}).date || '').match(/\d{4}/) || [0])[0]);
    /* alle valg i data.js: fem typer (folketingsvalg, kommunalvalg, regionsrådsvalg, Europa-Parlamentsvalg, folkeafstemning), nyeste først */
    const { TYPES, TYPE_ORDER, typeOf, elsOfType, seatsAt, isFA, dayDate } = H;
    const ELNAME = Object.fromEntries(Object.keys(ELS).map(v => [v, ELS[v].name]));
    const HAS_CAND = v => v === 'kv2025' || v === 'fv';
    const typeWord = v => lowerFirst(TYPES[typeOf(v)].name);

    /* ---------- områder og resultater ---------- */
    const isKV = v => !!ELS[v];
    /* runde 14: ved regionsrådsvalget 2025 var der fire regioner – Hovedstaden og Sjælland blev valgt samlet som Region Østdanmark (47 mandater) */
    const OEST = 'region-oestdanmark';
    const regsFor = v => ELS[v] && ELS[v].regions4 ? REG.filter(r => r.id !== 'region-hovedstaden' && r.id !== 'region-sjaelland').concat([{ id: OEST, name: 'Region Østdanmark', short: 'Østdanmark' }]) : REG;
    const regFor = (id, v) => !id ? id : ELS[v] && ELS[v].regions4 ? (id === 'region-hovedstaden' || id === 'region-sjaelland' ? OEST : id) : (id === OEST ? 'region-hovedstaden' : id);
    const levelOf = id => id === 'land' ? 'land' : sk[id] ? 'storkreds' : byId[id] ? 'kommune' : 'region';
    /* har valget mandater i dette område? (fx ingen ved regionsrådsvalg i en kommune) */
    const hasSeatsHere = (valg, id) => (valg === 'fv' && sk[id]) || seatsAt(valg, levelOf(id));
    /* runde 11 (test med P03 1.12 og produktejeren 24.11): folketingsvalg, Europa-Parlamentsvalg og folkeafstemninger
       opgøres i landsdele, storkredse og opstillingskredse – ikke i regioner. Hver kommune ligger i præcis én storkreds,
       så stemmerne pr. storkreds og landsdel kan summeres fra kommunernes officielle tal. */
    const LANDSDELE = [
      { id: 'ld-hovedstaden', name: 'Hovedstaden', sk: ['koebenhavn', 'omegn', 'nordsjaelland', 'bornholm'] },
      { id: 'ld-sjsyd', name: 'Sjælland-Syddanmark', sk: ['sjaelland', 'fyn', 'sydjylland'] },
      { id: 'ld-midtnord', name: 'Midtjylland-Nordjylland', sk: ['oestjylland', 'vestjylland', 'nordjylland'] },
    ];
    const skOfKom = {}; FV.kredse.forEach(k => k.kom.forEach(id => { skOfKom[id] = k.sk; }));
    const ldOfSk = {}; LANDSDELE.forEach(l => l.sk.forEach(s => { ldOfSk[s] = l; }));
    const kredsGeo = v => ['ft', 'ep', 'fa'].includes(typeOf(v));
    const KREDS_SCOPES = ['land', 'alle-ld', 'alle-sk', 'alle-ok', 'alle-kom'];
    const areaSet = (valg, doing) => {
      if (doing === 'hente' && kredsGeo(valg)) return KREDS_SCOPES.filter(x => x !== 'alle-ok' || valg === 'fv');
      const base = ['land'].concat(regsFor(valg).map(r => r.id), komSorted.map(k => k.id));
      if (valg === 'fv' && doing === 'se') return base.concat(FV.storkredse.map(x => x.id));
      return doing === 'hente' ? base.concat(['alle-reg', 'alle-kom']) : base;
    };
    function areaLabel(id) {
      if (id === 'land') return 'hele landet';
      if (id === 'alle-reg') return 'alle regioner';
      if (id === 'alle-kom') return 'alle 98 kommuner';
      if (id === 'alle-ld') return 'de 3 landsdele';
      if (id === 'alle-sk') return 'de 10 storkredse';
      if (id === 'alle-ok') return 'alle 92 opstillingskredse';
      if (sk[id]) return sk[id].name;
      const a = H.getArea(id); return a ? (a.type === 'kommune' ? a.short : a.label) : id;
    }
    const areaName = id => { const t = areaLabel(id); return id === 'land' ? 'Hele landet' : t; };
    const areaIn = id => { if (id === 'land') return 'hele landet'; const a = !sk[id] && H.getArea(id); return a && a.type === 'kommune' ? a.short + ' Kommune' : areaLabel(id); };

    /* ét resultat for et område: { rows, seats, turnout, pending, nCounted, nTotal, type } */
    function resultOf(id, valg) {
      if (valg === 'fv' && sk[id]) {
        const m = {}, v = {};
        if (id === 'land') Object.keys(FV.nationalSeats).forEach(p => { const x = FV.nationalSeats[p]; if (x.kreds + x.tillaeg) m[p] = x.kreds + x.tillaeg; });
        else { const x = sk[id]; Object.keys(x.mandates).forEach(p => { m[p] = (m[p] || 0) + x.mandates[p]; }); Object.keys(x.tillaeg || {}).forEach(p => { m[p] = (m[p] || 0) + x.tillaeg[p]; }); }
        if (id === 'land') Object.assign(v, FV.nationalVotes);
        const tv = Object.values(v).reduce((t, n) => t + n, 0);
        const rows = Object.keys(D.parties).filter(p => m[p] || v[p]).map(p => ({ p, name: PN(p), color: D.parties[p].color, votes: id === 'land' ? v[p] || 0 : null, share: id === 'land' && tv ? (v[p] || 0) / tv * 100 : null, m: m[p] || 0, d: null, ds: null }));
        return { rows, seats: rows.reduce((t, r) => t + r.m, 0), turnout: null, pending: false, type: id === 'land' ? 'land' : 'storkreds', nCounted: 0, nTotal: 0, hasM: true };
      }
      const a = H.getArea(id); let list = a.kommuner;
      const liveOn = valg === 'kv2025' && LIVE.on;
      if (liveOn) list = list.filter(k => isCounted(k.id));
      if (!list.length) return { rows: [], seats: 0, turnout: 0, pending: true, type: a.type, nCounted: 0, nTotal: a.kommuner.length, hasM: true };
      const view = { results: {}, kommuner: list };
      /* mandater ligger dér, hvor valget fordeler dem (region/land ved regionsråds-, folketings- og EP-valg) */
      const get = vv => { const r0 = list.length === 1 && a.type === 'kommune' ? list[0].results[vv] : H.aggregate(list, vv); const sb = ELS[vv].seatsBy; return sb && a.type !== 'kommune' ? Object.assign({}, r0, { mandates: Object.assign({}, sb[id] || {}) }) : r0; };
      view.results[valg] = get(valg); if (ELS[valg].prev) view.results[ELS[valg].prev] = get(ELS[valg].prev);
      const rows = H.partyRows(view, valg).map(r => Object.assign(r, { m: r.m || 0 }));
      const R = view.results[valg];
      return { rows, seats: rows.reduce((t, r) => t + r.m, 0), turnout: R.turnout != null ? R.turnout : (R.electorate ? R.cast / R.electorate * 100 : 0), pending: false, type: a.type, nCounted: list.length, nTotal: a.kommuner.length, R, hasM: hasSeatsHere(valg, id) };
    }
    const fvBig = (() => { const o = {}; FV.kredse.forEach(k => k.kom.forEach(id => { o[id] = o[id] || {}; Object.keys(k.votes).forEach(p => { o[id][p] = (o[id][p] || 0) + k.votes[p]; }); })); const r = {}; Object.keys(o).forEach(id => { r[id] = Object.keys(o[id]).reduce((a, b) => o[id][a] > o[id][b] ? a : b); }); return r; })();
    const sortRows = (rows, mode, key) => rows.slice().sort(mode === 'alpha' ? (a, b) => a.p.localeCompare(b.p, 'da') : (a, b) => (b[key] || 0) - (a[key] || 0) || b.m - a.m || (b.share || 0) - (a.share || 0) || (b.votes || 0) - (a.votes || 0) || a.p.localeCompare(b.p, 'da')); /* runde 14: lige mange mandater → flest stemmer først */

    /* ---------- tilstand ---------- */
    /* seneste valg med rigtige datoer vælges automatisk (i dag Kommunalvalg 2025) */
    const yearOf = k => +((String(ELS[k].date || '').match(/\d{4}/) || [0])[0]);
    const LATEST = Object.keys(ELS).sort((a, b) => yearOf(b) - yearOf(a))[0] || 'kv2025';
    const DEF = { do: 'se', hv: 'mand', omr: 'land', omr2: null, omr3: null, cm: null, valg: LATEST, valg2: null, fmt: 'excel', side: null, sort: 'size', cmp: 'mand', kort: 'parti', lag: 'kom', kand: 'valgte', vis: 'mennesker' };
    const sideOf = st => st.side === 'valgte' && HAS_CAND(st.valg) ? 'valgte' : !hasSeatsHere(st.valg, st.omr) ? 'kort' : (st.side && st.side !== 'valgte' ? st.side : 'kort'); /* runde 13: kortet er altid udgangspunktet – mandatfordelingen er en fane */
    const MAPM = ['parti', 'delt', 'frem', 'sluger'];
    let ST = Object.assign({}, DEF);
    let current = null; // { pick }
    /* de nærmeste kommuner (til forslag, når man vælger «Kommuner side om side») */
    const nearKom = (id, not) => { const me = byId[id] || byId.kobenhavn || KOM[0], d = k => (k.lat - me.lat) ** 2 + ((k.lon - me.lon) * 0.56) ** 2; return KOM.filter(k => k.id !== me.id && !(not || []).includes(k.id)).sort((a, b) => d(a) - d(b)).map(k => k.id); };
    const regOfKom2 = id => (byId[id] ? GEO.regionId(byId[id]) : null);
    function normalize(st, changed, old) {
      if (!['se', 'sammenlign', 'hente'].includes(st.do)) st.do = 'se';
      if (!ELNAME[st.valg]) st.valg = LATEST;
      st.omr = regFor(st.omr, st.valg); st.omr2 = regFor(st.omr2, st.valg); st.omr3 = regFor(st.omr3, st.valg);
      if (!areaSet(st.valg, st.do).includes(st.omr)) st.omr = 'land';
      if (!['mand', 'stem', 'valgte'].includes(st.hv)) st.hv = 'mand';
      if (st.hv === 'valgte' && !HAS_CAND(st.valg)) st.hv = 'mand';
      /* mandater kun hvor valget fordeler dem; folkeafstemning har kun ja og nej; storkredse kun mandater */
      if (isFA(st.valg)) st.hv = 'stem';
      else if (st.hv === 'mand' && !hasSeatsHere(st.valg, st.omr)) st.hv = 'stem';
      else if (st.hv === 'stem' && sk[st.omr]) st.hv = 'mand';
      if (st.do === 'sammenlign') {
        /* runde 10: Sammenlign i trin (som Hent data) – tre måder at sammenligne på (pilottest P01 og spørgeskemaet):
           kom = to kommuner ved samme valg · reg = to regioner ved samme valg (altid to – feedback 17.11) · tid = samme sted ved et tidligere valg af samme type.
           Ugyldige kombinationer (region mod kommune, hele landet mod en kommune, to ens år) kan derfor ikke opstå. */
        const lv = levelOf(st.omr);
        /* runde 10: uden valgt måde åbner Sammenlign på «To kommuner» (det flest vil – spørgeskemaet 29 mod 18, og T2). «Over tid» kun når linket beder om det (samme sted, fx «Sammenlign med 2021»). */
        if (!['kom', 'reg', 'tid'].includes(st.cm)) st.cm = st.omr2 && st.omr2 === st.omr ? 'tid' : lv === 'region' || (st.omr2 && levelOf(st.omr2) === 'region') ? 'reg' : 'kom';
        if (st.cm === 'tid') {
          st.omr2 = st.omr; st.omr3 = null;
          const l = elsOfType(typeOf(st.valg));
          if (l.indexOf(st.valg) === l.length - 1 && l.length > 1) st.valg = l[l.length - 2]; /* det ældste valg har intet tidligere at sammenligne med */
          const older = l.slice(l.indexOf(st.valg) + 1);
          if (!older.includes(st.valg2)) st.valg2 = older[0] || st.valg;
        } else {
          const pool = st.cm === 'kom' ? komSorted.map(k => k.id) : regsFor(st.valg).map(r => r.id);
          const L = [st.omr, st.omr2, st.omr3].filter((x, i, a) => x && pool.includes(x) && a.indexOf(x) === i);
          if (!L.length) L.push(st.cm === 'kom' ? (byId[st.omr2] ? st.omr2 : loadFoc() || 'kobenhavn') : (regFor(regOfKom2(st.omr) || 'region-hovedstaden', st.valg)));
          if (L.length < 2) L.push(st.cm === 'kom' ? nearKom(L[0], L)[0] : ({ 'region-hovedstaden': 'region-sjaelland', 'region-sjaelland': 'region-hovedstaden', 'region-syddanmark': 'region-midtjylland', 'region-midtjylland': 'region-nordjylland', 'region-nordjylland': 'region-midtjylland', [OEST]: 'region-syddanmark' })[L[0]] || pool.find(r => !L.includes(r)));
          st.omr = L[0]; st.omr2 = L[1]; st.omr3 = null; st.valg2 = st.valg;
        }
      }
      if (!['excel', 'csv'].includes(st.fmt)) st.fmt = 'excel';
      if (st.hv === 'valgte') st.side = 'valgte'; /* gamle links: «de valgte» er nu en fane til højre */
      if (st.side && !['kort', 'prikker', 'valgte'].includes(st.side)) st.side = null;
      /* runde 12: kortets datapunkt, lag (kommuner/opstillingskredse) og kandidatlisten (kun valgte/alle opstillede) */
      if (!MAPM.includes(st.kort)) st.kort = 'parti';
      if (st.lag !== 'ok' || st.valg !== 'fv') st.lag = 'kom';
      if (st.kand !== 'alle') st.kand = 'valgte';
      if (!['mennesker', 'areal', 'bobler'].includes(st.vis)) st.vis = 'mennesker';
      return st;
    }
    function fromQuery(q) {
      const st = Object.assign({}, DEF);
      ['do', 'hv', 'omr', 'omr2', 'omr3', 'cm', 'valg', 'valg2', 'fmt', 'side', 'sort', 'cmp', 'kort', 'lag', 'kand', 'vis'].forEach(k => { if (q && q[k]) st[k] = q[k]; });
      return normalize(st);
    }
    function toHash(st) {
      const p = new URLSearchParams();
      p.set('do', st.do); p.set('omr', st.omr); p.set('valg', st.valg);
      if (st.do === 'se' && st.hv !== 'mand') p.set('hv', st.hv);
      if (st.do === 'sammenlign') { p.set('cm', st.cm || 'tid'); if (st.cm === 'tid') p.set('valg2', st.valg2); else { p.set('omr2', st.omr2); if (st.omr3) p.set('omr3', st.omr3); } }
      if (st.do === 'hente' && st.fmt !== 'excel') p.set('fmt', st.fmt);
      if (st.do === 'se') { if (st.kort && st.kort !== 'parti') p.set('kort', st.kort); if (st.lag === 'ok') p.set('lag', 'ok'); if (st.kand === 'alle') p.set('kand', 'alle'); if (st.vis !== 'mennesker') p.set('vis', st.vis); }
      return '#/?' + p.toString();
    }

    /* ---------- små byggeklodser ---------- */
    const TVICON = () => { const sp = h('span', { class: 'tvic', 'aria-hidden': 'true' }); sp.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="12.5" rx="1.5"/><path d="M8 20.5h8M12 16.5v4"/></svg>'; return sp; };
    /* valgfelt i sætningen (v9): knap + eget panel med søgning, grupper og tastaturstyring */
    const fold = t => String(t).toLowerCase().replace(/aa/g, 'å').normalize('NFD').replace(/[̀-ͯ]/g, '');
    const cleanT = t => String(t).replace(/\s*\(eksempel\)$/, '');
    let popOpen = null;
    function closePop(back) {
      if (!popOpen) return; const { pop, bd, btn, onDoc, onWin } = popOpen; popOpen = null;
      document.removeEventListener('mousedown', onDoc, true); window.removeEventListener('resize', onWin); window.removeEventListener('scroll', onWin, true);
      pop.remove(); if (bd) bd.remove(); btn.setAttribute('aria-expanded', 'false'); if (back && btn.isConnected) btn.focus();
    }
    window.addEventListener('hashchange', () => closePop(false));
    function slot(label, groups, val, on, key) {
      let txt = '';
      groups.forEach(g => g.items.forEach(([v, t]) => { if (v === val) txt = t; }));
      const chev = '<svg class="chev" viewBox="0 0 12 8" aria-hidden="true" focusable="false"><path d="M1.5 1.5 6 6l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const btn = h('button', { type: 'button', class: 'slot', 'data-k': key, 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': `${label}: ${cleanT(txt)}. Tryk for at ændre` }, h('span', { class: 'sl-t' }, cleanT(txt)));
      btn.insertAdjacentHTML('beforeend', chev);
      const open = (startAt) => {
        if (popOpen && popOpen.btn === btn) { closePop(true); return; }
        closePop(false);
        const all = groups.reduce((n, g) => n + g.items.length, 0), withSearch = all > 10;
        let grp = groups;
        const foc = loadFoc();
        if ((key === 'omr' || key === 'omr2' || key === 'hk') && foc && foc !== val && groups.some(g => g.items.some(([v]) => v === foc))) grp = [{ label: 'Din kommune', items: [[foc, byId[foc].name]] }].concat(groups);
        const lid = 'sp-' + key, mobile = matchMedia('(max-width:600px)').matches;
        const list = h('ul', { class: 'sp-list', role: 'listbox', id: lid, 'aria-label': label, tabindex: withSearch ? null : '-1' });
        const inp = withSearch ? h('input', { type: 'text', class: 'sp-q', placeholder: 'Skriv for at søge …', 'aria-label': 'Søg i ' + label.toLowerCase(), role: 'combobox', 'aria-controls': lid, 'aria-expanded': 'true', 'aria-autocomplete': 'list', autocomplete: 'off' }) : null;
        const pop = h('div', { class: 'slotpop' + (mobile ? ' sheet' : '') }, mobile ? h('div', { class: 'sp-head' }, h('strong', {}, label), h('button', { type: 'button', class: 'sp-x', 'aria-label': 'Luk', onclick: () => closePop(true) }, '×')) : null, inp, list);
        let opts = [], act = 0;
        const paint = () => {
          const q = inp ? fold(inp.value.trim()) : '';
          list.innerHTML = ''; opts = []; let n = 0;
          grp.forEach((g, gi) => {
            const items = g.items.filter(([, t]) => !q || fold(t).includes(q));
            if (!items.length) return;
            if (g.label) list.append(h('li', { class: 'sp-g', role: 'presentation' }, g.label));
            items.forEach(([v, t]) => { const li = h('li', { role: 'option', id: `${lid}-${n++}`, class: 'sp-o', 'data-v': v, 'aria-selected': String(v === val) }, h('span', {}, t)); li.addEventListener('mousedown', e => e.preventDefault()); li.addEventListener('click', () => choose(v)); li.addEventListener('mousemove', () => setAct(opts.indexOf(li))); list.append(li); opts.push(li); });
          });
          if (!opts.length) list.append(h('li', { class: 'sp-empty', role: 'presentation' }, 'Ingen match – prøv et andet navn'));
          setAct(q ? 0 : Math.max(0, opts.findIndex(o => o.dataset.v === val)));
        };
        const setAct = (i, mid) => { if (!opts.length) return; act = Math.max(0, Math.min(opts.length - 1, i)); opts.forEach((o, j) => o.classList.toggle('act', j === act)); const o = opts[act]; (inp || list).setAttribute('aria-activedescendant', o.id); if (mid) list.scrollTop = Math.max(0, o.offsetTop - list.clientHeight / 2 + o.offsetHeight / 2); else o.scrollIntoView({ block: 'nearest' }); };
        const choose = v => { closePop(false); if (v !== val) on(v); else btn.focus(); };
        const onKey = e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setAct(act + 1); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setAct(act - 1); }
          else if (e.key === 'Home' && !inp) { e.preventDefault(); setAct(0); }
          else if (e.key === 'End' && !inp) { e.preventDefault(); setAct(opts.length - 1); }
          else if (e.key === 'Enter' || (e.key === ' ' && !inp)) { e.preventDefault(); if (opts[act]) choose(opts[act].dataset.v); }
          else if (e.key === 'Escape') { e.preventDefault(); closePop(true); }
          else if (e.key === 'Tab') closePop(false);
        };
        (inp || list).addEventListener('keydown', onKey);
        if (inp) inp.addEventListener('input', paint);
        let bd = null;
        if (mobile) { bd = h('div', { class: 'sp-back' }); bd.addEventListener('click', () => closePop(true)); document.body.append(bd); }
        document.body.append(pop);
        /* runde 14: åbner panelet opad, hægtes det fast i bunden, så det bliver ved feltet, når listen bliver kortere under søgning (før svævede det langt over feltet) */
        const place = () => { if (mobile) return; const r = btn.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight; const x = Math.min(r.left, innerWidth - pw - 12), y = r.bottom + 6; pop.style.left = Math.max(8, x) + 'px';
          if (y + ph > innerHeight - 8 && r.top - ph - 6 > 8) { pop.style.top = 'auto'; pop.style.bottom = (innerHeight - r.top + 6) + 'px'; } else { pop.style.bottom = 'auto'; pop.style.top = y + 'px'; } };
        paint(); place(); if (opts[act]) setAct(act, true);
        const onDoc = e => { if (!pop.contains(e.target) && !btn.contains(e.target)) closePop(false); };
        const onWin = e => { if (e && e.type === 'scroll' && pop.contains(e.target)) return; closePop(false); };
        document.addEventListener('mousedown', onDoc, true); window.addEventListener('resize', onWin); window.addEventListener('scroll', onWin, true);
        popOpen = { pop, bd, btn, onDoc, onWin };
        btn.setAttribute('aria-expanded', 'true');
        if (startAt === 'last') setAct(opts.length - 1);
        (inp || list).focus();
      };
      btn.addEventListener('click', () => open());
      btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); open(); } else if (e.key === 'ArrowUp') { e.preventDefault(); open('last'); } });
      const wrap = [btn];
      if (/\(eksempel\)$/.test(txt)) wrap.push(h('span', { class: 'slot-note' }, 'eksempeldata'));
      return wrap.length > 1 ? h('span', { class: 'slotw' }, wrap) : btn;
    }
    /* valgfeltet: ét felt («Folketingsvalg 2026»), der åbner et panel med typerne til venstre og årene til højre.
       Man peger på en type og klikker på et år – 2 klik i stedet for 4 (feedback 17.11). */
    function valgSlot(label, cur, on, key) {
      const chev = '<svg class="chev" viewBox="0 0 12 8" aria-hidden="true" focusable="false"><path d="M1.5 1.5 6 6l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      const btn = h('button', { type: 'button', class: 'slot', 'data-k': key, 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-label': `${label}: ${ELNAME[cur]}. Tryk for at ændre` }, h('span', { class: 'sl-t' }, ELNAME[cur]));
      btn.insertAdjacentHTML('beforeend', chev);
      const open = () => {
        if (popOpen && popOpen.btn === btn) { closePop(true); return; }
        closePop(false);
        const mobile = matchMedia('(max-width:600px)').matches;
        let tSel = typeOf(cur);
        const tl = h('ul', { class: 'vp-t', role: 'listbox', 'aria-label': 'Type valg', tabindex: '0' });
        const yl = h('ul', { class: 'vp-y', role: 'listbox', 'aria-label': 'År', tabindex: '0' });
        const yLab = v => h('span', {}, h('b', {}, String(yr(v))), h('small', {}, ELS[v].short ? ELS[v].short : dayDate(v).replace(/ \d{4}$/, '')));
        const paintY = () => {
          yl.innerHTML = ''; yl.setAttribute('aria-label', TYPES[tSel].name + ': år');
          elsOfType(tSel).forEach((v, i) => { const li = h('li', { role: 'option', id: `vp-${key}-y${i}`, class: 'sp-o' + (v === cur ? ' cur' : ''), 'data-v': v, 'aria-selected': String(v === cur) }, yLab(v)); li.addEventListener('click', () => choose(v)); yl.append(li); });
        };
        const paintT = () => { [...tl.children].forEach(li => { const on2 = li.dataset.t === tSel; li.classList.toggle('act', on2); li.setAttribute('aria-selected', String(on2)); }); tl.setAttribute('aria-activedescendant', `vp-${key}-t${TYPE_ORDER.indexOf(tSel)}`); paintY(); };
        TYPE_ORDER.forEach((t, i) => { const li = h('li', { role: 'option', id: `vp-${key}-t${i}`, class: 'sp-o', 'data-t': t }, TYPES[t].name, h('span', { class: 'vp-n', 'aria-hidden': 'true' }, String(elsOfType(t).length))); li.addEventListener('mouseenter', () => { if (tSel !== t) { tSel = t; paintT(); } }); li.addEventListener('click', () => { tSel = t; paintT(); yl.focus(); setY(0); }); tl.append(li); });
        let ya = 0;
        const setY = i => { const os = [...yl.children]; if (!os.length) return; ya = Math.max(0, Math.min(os.length - 1, i)); os.forEach((o, j) => o.classList.toggle('act', j === ya)); yl.setAttribute('aria-activedescendant', os[ya].id); };
        const choose = v => { closePop(false); if (v !== cur) on(v); else btn.focus(); };
        tl.addEventListener('keydown', e => { const i = TYPE_ORDER.indexOf(tSel);
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); tSel = TYPE_ORDER[Math.max(0, Math.min(TYPE_ORDER.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; paintT(); }
          else if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); yl.focus(); setY(Math.max(0, elsOfType(tSel).indexOf(cur))); }
          else if (e.key === 'Escape') { e.preventDefault(); closePop(true); } });
        yl.addEventListener('keydown', e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setY(ya + (e.key === 'ArrowDown' ? 1 : -1)); }
          else if (e.key === 'ArrowLeft') { e.preventDefault(); tl.focus(); }
          else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const o = yl.children[ya]; if (o) choose(o.dataset.v); }
          else if (e.key === 'Escape') { e.preventDefault(); closePop(true); }
          else if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); tl.focus(); } });
        tl.addEventListener('keydown', e => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); yl.focus(); setY(Math.max(0, elsOfType(tSel).indexOf(cur))); } });
        const pop = h('div', { class: 'slotpop vpop' + (mobile ? ' sheet' : ''), role: 'dialog', 'aria-label': label },
          mobile ? h('div', { class: 'sp-head' }, h('strong', {}, label), h('button', { type: 'button', class: 'sp-x', 'aria-label': 'Luk', onclick: () => closePop(true) }, '×')) : null,
          h('div', { class: 'vp-cols' }, h('div', {}, h('p', { class: 'vp-h' }, 'Type'), tl), h('div', {}, h('p', { class: 'vp-h' }, 'År'), yl)));
        let bd = null;
        if (mobile) { bd = h('div', { class: 'sp-back' }); bd.addEventListener('click', () => closePop(true)); document.body.append(bd); }
        document.body.append(pop); paintT();
        if (!mobile) { const r = btn.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight; let x = Math.min(r.left, innerWidth - pw - 12), y = r.bottom + 6; if (y + ph > innerHeight - 8 && r.top - ph - 6 > 8) y = r.top - ph - 6; pop.style.left = Math.max(8, x) + 'px'; pop.style.top = y + 'px'; }
        const onDoc = e => { if (!pop.contains(e.target) && !btn.contains(e.target)) closePop(false); };
        const onWin = e => { if (e && e.type === 'scroll' && pop.contains(e.target)) return; closePop(false); };
        document.addEventListener('mousedown', onDoc, true); window.addEventListener('resize', onWin); window.addEventListener('scroll', onWin, true);
        popOpen = { pop, bd, btn, onDoc, onWin };
        btn.setAttribute('aria-expanded', 'true');
        yl.focus(); setY(Math.max(0, elsOfType(tSel).indexOf(cur)));
      };
      btn.addEventListener('click', () => open());
      btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); open(); } });
      return btn;
    }
    const areaGroups = (valg, doing) => [{ items: [['land', 'hele landet']].concat(doing === 'hente' ? [['alle-reg', 'alle regioner'], ['alle-kom', 'alle 98 kommuner']] : []) },
        { label: doing === 'hente' ? 'Kommunerne i en region' : 'Regioner', items: regsFor(valg).map(r => [r.id, r.name]) }]
      .concat(valg === 'fv' && doing === 'se' ? [{ label: 'Storkredse (folketingsvalg)', items: FV.storkredse.map(x => [x.id, x.name]) }] : [], [{ label: 'Kommuner', items: komSorted.map(k => [k.id, k.name]) }]);
    const lumOf = hex => { const n = parseInt(String(hex).replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0); };
    const inkOn = c => { const L = lumOf(c), cw = 1.05 / (L + 0.05), ci = (L + 0.05) / (lumOf('#0F1E3A') + 0.05); return ci > cw ? '#0F1E3A' : '#fff'; };
    const letter = (p, cls) => { const c = (D.parties[p] && D.parties[p].color) || '#0F1E3A'; return h('span', { class: 'box ' + (cls || ''), style: `--pc:${c};--pt:${inkOn(c)}`, 'aria-hidden': 'true' }, D.parties[p] && D.parties[p].answer ? p.charAt(0) : p); };
    /* runde 14: procentpoint altid med én decimal (før stod der fx «+1 pp» ved siden af «+0,3 pp») */
    const sgn1 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('da-DK', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const dlt = (v, unit) => v == null ? '' : unit === 'pp' ? (Math.abs(v) < 0.05 ? '±0' : sgn1(Math.round(v * 10) / 10) + ' pp') : v === 0 ? '±0' : sgn(v);

    /* stemmesedlen: rækker med bogstav i boks, navn, søjle og tal */
    function ballot(rows, metric, sortMode, opts) {
      opts = opts || {};
      const key = metric === 'stem' ? 'share' : 'm';
      const list = sortRows(rows.filter(r => metric === 'stem' ? r.share != null : true), sortMode, key);
      const max = Math.max(1, ...list.map(r => r[key] || 0));
      return h('ol', { class: 'ballot' + (opts.big ? ' big' : ''), 'aria-label': metric === 'stem' ? 'Stemmeandel pr. parti' : 'Mandater pr. parti' }, list.map(r => {
        const val = metric === 'stem' ? fmtP(r.share) : String(r.m);
        const delta = metric === 'stem' ? dlt(r.ds, 'pp') : dlt(r.d);
        const unit = metric === 'stem' ? '' : r.m === 1 ? ' mandat' : ' mandater';
        return h('li', { class: 'row', title: `${r.p} – ${r.name}` },
          letter(r.p),
          h('span', { class: 'mid' }, h('span', { class: 'pn' }, r.name), h('span', { class: 'bar' }, h('i', { style: `width:${Math.max(1.5, (r[key] || 0) / max * 100)}%;background-color:${r.color}` }))),
          h('strong', { class: 'val' }, val, h('span', { class: 'unit' }, unit)),
          h('span', { class: 'dl' + (delta && r.d != null && metric !== 'stem' ? (r.d > 0 ? ' up' : r.d < 0 ? ' dn' : '') : ''), 'aria-label': delta ? 'Ændring ' + delta : null }, delta));
      }));
    }
    /* resultatlisten med mandater OG stemmeandel på hver række – intet at skifte imellem (runde 8) */
    function ballotBoth(rows, sortMode, hasM, hasPrev) {
      const key = hasM ? 'm' : 'share';
      const list = sortRows(rows.filter(r => r.share != null || r.m), sortMode, key);
      const max = Math.max(1e-9, ...list.map(r => r[key] || 0));
      const sb = (t, mode, cls) => h('button', { type: 'button', class: 'sbtn ' + (cls || ''), 'aria-pressed': String(sortMode === mode), title: mode === 'alpha' ? 'Sortér A–Å' : 'Sortér efter størrelse', onclick: () => { ST.sort = mode; drawAnswer(); } }, t, h('span', { class: 'sarr', 'aria-hidden': 'true' }, sortMode === mode ? '▾' : ''));
      const head = h('div', { class: 'bhead' + (hasM ? '' : ' nom'), role: 'group', 'aria-label': 'Sortér partierne' }, h('span', {}), sb('Parti', 'alpha'), hasM ? sb('Mandater', 'size', 'r') : null, hasM ? h('span', { class: 'r' }, 'Stemmer') : sb('Andel', 'size', 'r'), h('span', { class: 'r' }, hasPrev ? 'Ændring' : ''));
      const ol = h('ol', { class: 'ballot both' + (hasM ? '' : ' nom'), 'aria-label': hasM ? 'Mandater og stemmeandel pr. parti' : 'Stemmeandel pr. parti' }, list.map(r => {
        const d = hasM ? dlt(r.d) : dlt(r.ds, 'pp'), dv = hasM ? r.d : r.ds;
        return h('li', { class: 'row', title: `${r.p} – ${r.name}` }, letter(r.p),
          h('span', { class: 'mid' }, h('span', { class: 'pn' }, r.name), h('span', { class: 'bar' }, h('i', { style: `width:${Math.max(1.5, (r[key] || 0) / max * 100)}%;background-color:${r.color}` }))),
          hasM ? h('strong', { class: 'val' }, String(r.m), h('span', { class: 'unit' }, r.m === 1 ? ' mandat' : ' mandater')) : null,
          h('span', { class: 'shr' }, r.share != null ? fmtP(r.share) : '–'),
          h('span', { class: 'dl' + (dv != null && d ? (dv > 0 ? ' up' : dv < 0 ? ' dn' : '') : ''), 'aria-label': d ? 'Ændring ' + d : null }, d));
      }));
      return h('div', { class: 'bboth' }, head, ol);
    }
    /* to områder ved siden af hinanden */
    function compareRows(A, B, metric, sortMode, la, lb) {
      const abs = metric === 'mand' && A.seats === B.seats;
      const ps = {}; A.rows.forEach(r => { ps[r.p] = r; }); B.rows.forEach(r => { if (!ps[r.p]) ps[r.p] = r; });
      const val = (R, p) => { const r = R.rows.find(x => x.p === p); if (!r) return 0; return metric === 'stem' ? r.share || 0 : abs ? r.m : (R.seats ? r.m / R.seats * 100 : 0); };
      const show = v => abs ? String(v) : fmtP(v), diff = v => abs ? dlt(v) : dlt(v, 'pp');
      const all = Object.keys(ps).map(p => ({ p, name: PN(p), color: D.parties[p].color, a: val(A, p), b: val(B, p), m: Math.max(val(A, p), val(B, p)) }));
      const list = sortMode === 'alpha' ? all.sort((x, y) => x.p.localeCompare(y.p, 'da')) : all.sort((x, y) => y.m - x.m);
      const max = Math.max(1, ...list.map(r => r.m));
      return { list, el: h('ol', { class: 'ballot cmp', 'aria-label': 'Sammenligning pr. parti' }, list.map(r => h('li', { class: 'row', tabindex: '0', title: `${la}: ${show(r.a)} · ${lb}: ${show(r.b)}`, 'aria-label': `${r.name}: ${la} ${show(r.a)}, ${lb} ${show(r.b)}, forskel ${diff(r.a - r.b)}` }, letter(r.p),
        h('span', { class: 'mid' }, h('span', { class: 'pn' }, r.name),
          h('span', { class: 'bar a' }, h('i', { style: `width:${Math.max(1, r.a / max * 100)}%;background-color:${r.color}` })),
          h('span', { class: 'bar b' }, h('i', { style: `width:${Math.max(1, r.b / max * 100)}%;background-color:${r.color}` }))),
        h('span', { class: 'val2', 'aria-hidden': 'true' }, h('strong', { class: Math.abs(r.a - r.b) < (abs ? 1 : 0.05) ? '' : r.a > r.b ? 'up' : 'dn' }, diff(r.a - r.b)), h('small', { class: 'peek' }, `${show(r.a)} · ${show(r.b)}`))))), abs };
    }

    /* ---------- svar-tekst («lede») ---------- */
    function ledeSe(id, valg, R) {
      const where = areaIn(id), top = R.rows.slice().sort((a, b) => b.m - a.m || (b.votes || 0) - (a.votes || 0))[0];
      if (R.pending) return `${areaIn(id)} er ikke optalt endnu. Resultatet vises, så snart kommunen er talt op.`;
      if (!top) return `Der er ingen tal for ${where} ved ${lowerFirst(ELNAME[valg])}.`;
      if (isFA(valg)) {
        const ja = (R.rows.find(r => r.p === 'JA') || {}).share || 0, nej = 100 - ja;
        return (id === 'land' ? `${ja > 50 ? 'Ja' : 'Nej'} vandt med ${fmtP(Math.max(ja, nej))} af stemmerne.` : `I ${where} stemte ${fmtP(ja)} ja og ${fmtP(nej)} nej.`) + (R.turnout ? ` Valgdeltagelsen var ${fmtP(R.turnout)}.` : '');
      }
      if (!R.hasM) {
        let t = `${PN(top.p)} fik flest stemmer i ${where} med ${fmtP(top.share)}${top.ds != null && ELS[valg].prev ? `, ${Math.abs(top.ds) < 0.05 ? 'det samme som' : `${Math.abs(top.ds).toFixed(1).replace('.', ',')} procentpoint ${top.ds > 0 ? 'mere' : 'mindre'} end`} ved ${lowerFirst(ELNAME[ELS[valg].prev])}` : ''}.`;
        if (R.turnout) t += ` Valgdeltagelsen var ${fmtP(R.turnout)}.`;
        return t;
      }
      const running = valg === 'kv2025' && LIVE.on && LIVE.n < KOM.length;
      let t = running && R.type !== 'kommune' ? `Optællingen er i gang: ${R.nCounted} af ${R.nTotal} kommuner er optalt. Foreløbigt er ${PN(top.p)} største parti i ${where} med ${fmtN(top.m)} af ${fmtN(R.seats)} mandater.` : `${PN(top.p)} er største parti i ${where} med ${fmtN(top.m)} af ${fmtN(R.seats)} mandater${top.share != null ? ` (${fmtP(top.share)} af stemmerne)` : ''}${!running && top.d != null && ELS[valg].prev ? (top.d === 0 ? ', det samme som ved ' : `, ${fmtN(Math.abs(top.d))} ${Math.abs(top.d) === 1 ? 'mandat' : 'mandater'} ${top.d > 0 ? 'flere' : 'færre'} end ved `) + lowerFirst(ELS[ELS[valg].prev].name) : ''}.`;
      const gain = R.rows.filter(r => r.d != null).sort((a, b) => b.d - a.d)[0];
      if (gain && gain.d > 0 && gain.p !== top.p) t += ` Størst fremgang: ${PN(gain.p)} (${sgn(gain.d)} ${gain.d === 1 ? 'mandat' : 'mandater'} siden ${lowerFirst(ELS[ELS[valg].prev].name)}).`;
      if (R.turnout) t += ` Valgdeltagelsen var ${fmtP(R.turnout)}.`;
      return t;
    }
    /* sammenligning på stemmer, når mindst én side ikke har mandater (eller ved folkeafstemning) */
    function ledeCmpVotes(A, B, pa, pb) {
      const sh = (R, p) => { const r = R.rows.find(x => x.p === p); return r && r.share != null ? r.share : 0; };
      const top = R => R.rows.slice().sort((x, y) => (y.votes || 0) - (x.votes || 0))[0];
      let t;
      if (isFA(ST.valg)) t = `Ja fik ${fmtP(sh(A, 'JA'))} ${pa} og ${fmtP(sh(B, 'JA'))} ${pb}.`;
      else { const tA = top(A), tB = top(B); t = tA.p === tB.p ? `${PN(tA.p)} fik flest stemmer begge steder: ${fmtP(tA.share)} ${pa} og ${fmtP(sh(B, tA.p))} ${pb}.` : `${PN(tA.p)} fik flest stemmer ${pa} (${fmtP(tA.share)}), mens ${PN(tB.p)} fik flest ${pb} (${fmtP(tB.share)}).`; }
      if (A.turnout && B.turnout) t += ` Valgdeltagelsen var ${fmtP(A.turnout)} ${pa} og ${fmtP(B.turnout)} ${pb}.`;
      return t;
    }
    /* pa/pb er hele udtryk som «i Ishøj Kommune» eller «ved kommunalvalg 2021» */
    function ledeCmp(A, B, pa, pb, where) {
      const top = R => R.rows.slice().sort((x, y) => y.m - x.m || (y.votes || 0) - (x.votes || 0))[0];
      const mOf = (R, p) => { const r = R.rows.find(x => x.p === p); return r ? r.m : 0; };
      const shOf = (R, p) => { const r = R.rows.find(x => x.p === p); return r && r.share != null ? r.share : 0; };
      const tA = top(A), tB = top(B), mand = n => n === 1 ? 'mandat' : 'mandater';
      let t;
      if (where) {
        const mb = mOf(B, tA.p), d = tA.m - mb;
        t = tA.p === tB.p ? `${PN(tA.p)} fik flest mandater i ${where} ved begge valg: ${tA.m} ${pa} mod ${mb} ${pb}${d === 0 ? ', altså lige mange.' : `, altså ${Math.abs(d)} ${mand(Math.abs(d))} ${d > 0 ? 'flere' : 'færre'}.`}`
          : `${PN(tA.p)} fik flest mandater ${pa} (${tA.m}), mens ${PN(tB.p)} fik flest ${pb} (${tB.m}).`;
      } else t = tA.p === tB.p ? `${PN(tA.p)} er største parti begge steder: ${fmtN(tA.m)} af ${fmtN(A.seats)} mandater ${pa} og ${fmtN(tB.m)} af ${fmtN(B.seats)} ${pb}.`
        : `${PN(tA.p)} er største parti ${pa} med ${fmtN(tA.m)} af ${fmtN(A.seats)} mandater, og ${PN(tB.p)} er største parti ${pb} med ${fmtN(tB.m)} af ${fmtN(B.seats)}.`;
      const ps = [...new Set(A.rows.concat(B.rows).map(r => r.p))];
      const big = ps.map(p => ({ p, a: shOf(A, p), b: shOf(B, p) })).sort((x, y) => Math.abs(y.a - y.b) - Math.abs(x.a - x.b))[0];
      if (big && Math.abs(big.a - big.b) >= 0.1) t += ` Største forskel i stemmeandel: ${PN(big.p)} (${fmtP(big.a)} ${pa} mod ${fmtP(big.b)} ${pb}).`;
      if (A.turnout && B.turnout) t += ` Valgdeltagelsen var ${fmtP(A.turnout)} ${pa} og ${fmtP(B.turnout)} ${pb}.`;
      return t;
    }

    /* ---------- hent data ---------- */
    function exportRows(id, valg, agg) {
      if (!agg && kredsGeo(valg) && KREDS_SCOPES.includes(id)) return exportKreds(id, valg);
      const out = [];
      const add = (nm, reg, k) => { const m = seatsAt(valg, k.type || 'kommune'); H.partyRows(k, valg).sort((a, b) => b.m - a.m || b.votes - a.votes).forEach(r => out.push([nm, reg, r.p, r.name, r.votes, +r.share.toFixed(2), m ? r.m : '', m && r.d != null ? r.d : '', r.ds == null ? '' : +r.ds.toFixed(2)])); };
      if (id === 'alle-kom') KOM.slice().sort((a, b) => a.name.localeCompare(b.name, 'da')).forEach(k => add(k.name, k.region, k));
      else if (id === 'alle-reg') regsFor(valg).forEach(r => add(r.name, r.name, H.getArea(r.id)));
      else if (!agg && id.startsWith('region-')) H.getArea(id).kommuner.slice().sort((a, b) => a.name.localeCompare(b.name, 'da')).forEach(k => add(k.name, k.region, k));
      else { const a = H.getArea(id); add(areaLabel(id) === 'hele landet' ? 'Hele landet' : a.type === 'kommune' ? a.short : a.label, a.type === 'kommune' ? a.region : '', a); }
      return out;
    }
    const HEAD = ['Område', 'Region', 'Parti', 'Partinavn', 'Stemmer', 'Andel (%)', 'Mandater', 'Ændring i mandater', 'Ændring i andel (procentpoint)'];
    /* runde 11: rækker for valg, der opgøres i kredse. Indeks 0–8 som HEAD (forhåndsvisningen bruger dem),
       9–10 kreds- og tillægsmandater (kun Folketingsvalg 2026), 11 landsdel, 12 storkreds. */
    function exportKreds(id, valg) {
      const out = [], pv = ELS[valg].prev, fv = valg === 'fv';
      const r2 = v => v == null ? '' : +v.toFixed(2);
      /* stemmer for en liste kommuner, også ved forrige valg, så ændringen i andel kan regnes ud */
      const add = (name, parent, ld, skName, list, seats) => {
        const view = { results: { [valg]: Object.assign(H.aggregate(list, valg), { mandates: {} }) } };
        if (pv) view.results[pv] = Object.assign(H.aggregate(list, pv), { mandates: {} });
        H.partyRows(view, valg).map(r => Object.assign(r, { s: seats ? seats[r.p] || { m: 0, kreds: '', tillaeg: '' } : null }))
          .sort((a, b) => (b.s ? b.s.m : 0) - (a.s ? a.s.m : 0) || b.votes - a.votes)
          .forEach(r => out.push([name, parent, r.p, r.name, r.votes, r2(r.share), r.s ? r.s.m : '', r.s && r.s.d != null ? r.s.d : '', r2(r.ds), r.s ? r.s.kreds : '', r.s ? r.s.tillaeg : '', ld, skName]));
      };
      const skSeats = ids => { /* kreds- og tillægsmandater summeret over storkredse (kun Folketingsvalg 2026) */
        if (!fv) return null; const o = {};
        ids.forEach(s => { const x = sk[s]; Object.keys(D.parties).forEach(p => { const k = (x.mandates || {})[p] || 0, t = (x.tillaeg || {})[p] || 0; if (!o[p]) o[p] = { m: 0, kreds: 0, tillaeg: 0 }; o[p].m += k + t; o[p].kreds += k; o[p].tillaeg += t; }); });
        return o;
      };
      const komOf = skIds => KOM.filter(k => skIds.includes(skOfKom[k.id]));
      if (id === 'land') {
        const land = H.getArea('land'), R = land.results[valg], P = pv ? land.results[pv] : null, hasM = seatsAt(valg, 'land');
        const seats = hasM ? Object.fromEntries(Object.keys(D.parties).map(p => {
          const ns = fv ? FV.nationalSeats[p] : null, m = (R.mandates || {})[p] || 0;
          return [p, { m, kreds: ns ? ns.kreds : '', tillaeg: ns ? ns.tillaeg : '', d: P && Object.keys(P.mandates || {}).length ? m - ((P.mandates || {})[p] || 0) : null }];
        })) : null;
        add('Hele landet', '', '', '', KOM, seats);
      } else if (id === 'alle-ld') LANDSDELE.forEach(l => add(l.name, '', l.name, '', komOf(l.sk), skSeats(l.sk)));
      else if (id === 'alle-sk') FV.storkredse.forEach(s => add(s.name, ldOfSk[s.id].name, ldOfSk[s.id].name, s.name, komOf([s.id]), skSeats([s.id])));
      else if (id === 'alle-kom') komSorted.forEach(k => { const s = sk[skOfKom[k.id]]; add(k.name, s.name, ldOfSk[s.id].name, s.name, [k], null); });
      else if (id === 'alle-ok') FV.kredse.forEach(k => { /* de 92 opstillingskredse, kun Folketingsvalg 2026 (stemmer i delte kommuner er et skøn) */
        const s = sk[k.sk], valid = k.valid || Object.values(k.votes).reduce((t, n) => t + n, 0);
        Object.keys(k.votes).filter(p => k.votes[p] > 0).sort((a, b) => k.votes[b] - k.votes[a])
          .forEach(p => out.push([k.name, s.name, p, PN(p), k.votes[p], +(k.votes[p] / valid * 100).toFixed(2), '', '', '', '', '', ldOfSk[s.id].name, s.name]));
      });
      return out;
    }
    /* kolonnerne i filen: [overskrift, indeks i rækken]. Kommunal- og regionsrådsvalg som før; kredsvalg får landsdel og storkreds,
       og mandatkolonnerne kun, hvor der er mandater (Tesler: tomme kolonner er støj for analytikeren). */
    function fileCols(valg, id, rows) {
      if (!kredsGeo(valg) || !KREDS_SCOPES.includes(id)) return HEAD.map((t, i) => [t, i]);
      const c = [['Område', 0]], anyM = rows.some(r => r[6] !== '');
      if (['alle-sk', 'alle-ok', 'alle-kom'].includes(id)) c.push(['Landsdel', 11]);
      if (['alle-ok', 'alle-kom'].includes(id)) c.push(['Storkreds', 12]);
      c.push([isFA(valg) ? 'Svar' : 'Parti', 2], [isFA(valg) ? 'Svar (tekst)' : 'Partinavn', 3], ['Stemmer', 4], ['Andel (%)', 5]);
      if (anyM) c.push(['Mandater', 6]);
      if (anyM && valg === 'fv') c.push(['Heraf kredsmandater', 9], ['Heraf tillægsmandater', 10]);
      if (anyM && rows.some(r => r[7] !== '')) c.push(['Ændring i mandater', 7]);
      if (rows.some(r => r[8] !== '')) c.push(['Ændring i andel (procentpoint)', 8]);
      return c;
    }
    /* runde 11: «Excel» i Hent data giver et rigtigt regneark (.xlsx) i stedet for semikolon-CSV.
       P03 (1.12): analytikeren vil have rå tal med filtre i toppen – farver er ikke vigtige. Derfor: én række pr. parti og område,
       filter og fast overskrift på fanen «Data», ingen partifarver, og en fane «Om filen» med kilde og forklaring. */
    function hentWorkbook(head, rows, title, notes, valgName, desc) {
      /* runde 14: samme fælles regneark som de andre Excel-knapper – Overblik med nøgletal, Data som Excel-tabel og brede tabeller pr. område */
      return XLSX.report({ title, subtitle: 'Endeligt resultat · tal fra Danmarks Statistik',
        info: [['Valg', valgName], ['Indhold', desc]],
        notes: notes.filter(t => !/^Prototype|^Fanen «Data»/.test(t)),
        head, rows }); /* samme kolonner som forhåndsvisningen på siden lover; valget står på Overblik */
    }

    /* ============================ KORTET (v8) ============================
       Bygger på det skematiske kort i geo.js (som A/B også bruger, derfor uændret)
       og lægger valg.dk-farver, zoom, infoboks og animationer ovenpå (Web Animations API). */
    const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const MS = { key: null, vb: null, r: {}, counted: null, sel: null };
    const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const regOfKom = id => (byId[id] ? GEO.regionId(byId[id]) : null);
    function bigOf(k, valg) { const V = k.results[valg].votes; return Object.keys(V).reduce((x, y) => V[y] > V[x] ? y : x); }
    /* ---- runde 12: hvad kortet viser (produktejeren, møde 24.11, 16:34–19:15) ----
       «Største parti» var det eneste datapunkt. Nu vælger man selv: største parti, valgdeltagelse, største fremgang eller stemmesluger.
       Ved folketingsvalg kan kortet vise opstillingskredsene i stedet for kommunerne (17:02–18:30: «det er faktisk opstillingskredse»). */
    const DELT_RAMP = ['#E4EEF5', '#B7D1E6', '#7FA9CF', '#4479B0', '#1D4E89'];
    const okById = Object.fromEntries(FV.kredse.map(k => [k.id, k]));
    const shareOf = (V, valid, p) => V && valid ? (V[p] || 0) / valid * 100 : 0;
    const validOf = R => R ? (R.valid || Object.values(R.votes).reduce((t, n) => t + n, 0)) : 0;
    const topKV = {}; allKV.forEach(x => { if (!topKV[x.kom] || x.votes > topKV[x.kom].votes) topKV[x.kom] = x; });
    const topOK = {}; allFV.forEach(x => { if (!topOK[x.kreds] || x.votes > topOK[x.kreds].votes) topOK[x.kreds] = x; });
    const topFVkom = {}; FV.kredse.forEach(kr => kr.kom.forEach(id => { const t = topOK[kr.id]; if (t && (!topFVkom[id] || t.votes > topFVkom[id].votes)) topFVkom[id] = t; }));
    function mapMetrics(valg, lag) {
      const pv = ELS[valg].prev, fa = isFA(valg), ok = lag === 'ok';
      const L = [['parti', fa ? 'Flest stemmer' : 'Største parti']];
      L.push(['delt', 'Valgdeltagelse']);
      if (pv && !fa && !ok) L.push(['frem', 'Største fremgang']);
      if (HAS_CAND(valg)) L.push(['sluger', 'Stemmesluger']);
      return L;
    }
    function mapMetric(valg, kort, lag) {
      const ok = lag === 'ok', pv = ELS[valg].prev, fa = isFA(valg);
      if (!mapMetrics(valg, lag).some(x => x[0] === kort)) kort = 'parti';
      const unit = ok ? 'opstillingskreds' : 'kommune', units = ok ? 'opstillingskredse' : 'kommuner';
      /* tal for en kommune eller en opstillingskreds */
      const stat = e => ok ? { V: e.votes, valid: e.valid, turnout: e.turnout } : (() => { const R = e.results[valg]; return { V: R.votes, valid: validOf(R), turnout: R.turnout, P: pv ? e.results[pv] : null }; })();
      const big = e => { const V = stat(e).V; return Object.keys(V).reduce((x, y) => V[y] > V[x] ? y : x); };
      const frem = e => { const S0 = stat(e); if (!S0.P) return null; const pvv = validOf(S0.P); let best = null, bv = -1e9; Object.keys(S0.V).forEach(p => { const d = shareOf(S0.V, S0.valid, p) - shareOf(S0.P.votes, pvv, p); if (d > bv) { bv = d; best = p; } }); return best ? { p: best, d: bv } : null; };
      const top = e => ok ? topOK[e.id] : valg === 'kv2025' ? topKV[e.id] : topFVkom[e.id];
      const allT = (ok ? FV.kredse.map(k => k.turnout) : KOM.map(k => k.results[valg].turnout)).slice().sort((x, y) => x - y);
      const edges = [1, 2, 3, 4].map(i => allT[Math.min(allT.length - 1, Math.floor(allT.length * i / 5))]);
      const bin = t => { const i = edges.findIndex(x => t < x); return i < 0 ? 4 : i; };
      const pc = p => (D.parties[p] || {}).color || '#888';
      const M = {
        parti: { title: fa ? `Flest stemmer i ${unit}n` : `Største parti i ${unit}n`, fill: e => pc(big(e)), key: e => big(e),
          tip: e => [h('span', { class: 'tp-p' }, letter(big(e), 'sm'), h('span', {}, PN(big(e)))), h('span', { class: 'tp-m' }, `${fmtP(shareOf(stat(e).V, stat(e).valid, big(e)))} af stemmerne`)] },
        delt: { title: `Valgdeltagelse i ${unit}n`, fill: e => DELT_RAMP[bin(stat(e).turnout)], seq: true,
          tip: e => [h('span', { class: 'tp-m' }, `Valgdeltagelse ${fmtP(stat(e).turnout)}`)] },
        frem: { title: `Parti med størst fremgang siden ${pv ? yr(pv) : ''}`, fill: e => { const f = frem(e); return f ? pc(f.p) : '#C9D3DE'; }, key: e => { const f = frem(e); return f && f.p; },
          tip: e => { const f = frem(e); return f ? [h('span', { class: 'tp-p' }, letter(f.p, 'sm'), h('span', {}, PN(f.p))), h('span', { class: 'tp-m' }, `${sgn(Math.round(f.d * 10) / 10)} procentpoint siden ${yr(pv)}`)] : []; } },
        sluger: { title: `Kandidaten med flest personlige stemmer`, fill: e => { const t = top(e); return t ? pc(t.p) : '#C9D3DE'; }, key: e => { const t = top(e); return t && t.p; },
          tip: e => { const t = top(e); return t ? [h('span', { class: 'tp-p' }, letter(t.p, 'sm'), h('span', {}, t.name)), h('span', { class: 'tp-m' }, `${fmtN(t.votes)} personlige stemmer`)] : []; } },
      }[kort];
      M.id = kort; M.unit = unit; M.units = units; M.ok = ok;
      M.legend = ents => {
        if (M.seq) return [h('span', { class: 'ml-i ml-ramp' }, h('small', {}, fmtP(allT[0], 0)), DELT_RAMP.map(c => h('i', { style: `background:${c}` })), h('small', {}, fmtP(allT[allT.length - 1], 0)))];
        const cnt = {}; ents.forEach(e => { const p = M.key(e); if (p) cnt[p] = (cnt[p] || 0) + 1; });
        return Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x]).slice(0, 5).map(p => h('span', { class: 'ml-i', title: `${PN(p)}: ${cnt[p]} ${cnt[p] === 1 ? unit : units}` }, letter(p, 'sm'), h('b', {}, String(cnt[p]))));
      };
      return M;
    }
    /* opstillingskredsenes placering: en kreds i flere kommuner ligger midt imellem dem; en kommune med flere kredse (fx København) deles i en ring */
    const okPos = (() => {
      const o = {}, multi = {};
      FV.kredse.forEach(kr => { if (kr.kom.length === 1) (multi[kr.kom[0]] = multi[kr.kom[0]] || []).push(kr.id); });
      FV.kredse.forEach(kr => {
        const ks = kr.kom.map(id => byId[id]).filter(Boolean), w = ks.reduce((t, k) => t + k.results.fv.electorate, 0) || 1;
        let x = 0, y = 0; ks.forEach(k => { const [px, py] = GEO.P(k.lat, k.lon), f = k.results.fv.electorate / w; x += px * f; y += py * f; });
        const sib = kr.kom.length === 1 ? multi[kr.kom[0]] : null;
        if (sib && sib.length > 1) {
          /* runde 14: de rigtige kredse ligger omtrent, hvor de hører til (Nord op, Syd ned; Københavns bydele efter kortet) */
          const DIR = { 'nord': [0, -1], 'syd': [0, 1], 'ost': [1, 0], 'vest': [-1, 0], 'osterbro': [.6, -.8], 'sundbyvester': [.15, .95], 'indre-by': [.75, 0], 'sundbyoster': [.75, .7], 'norrebro': [-.1, -.6], 'utterslev': [-.5, -.95], 'bronshoj': [-1, -.45], 'valby': [-.8, .55], 'vesterbro': [-.2, .2], 'falkoner': [0, -1], 'slots': [0, 1], 'ronne': [-1, 0], 'aakirkeby': [.7, .2] };
          const key = Object.keys(DIR).find(d => kr.id === d || kr.id.endsWith('-' + d)), i = sib.indexOf(kr.id), ang = -Math.PI / 2 + i * 2 * Math.PI / sib.length;
          const [dx, dy] = key ? DIR[key] : [Math.cos(ang), Math.sin(ang)], rr = sib.length > 4 ? 5.5 : 4 + sib.length * 1.6; x += dx * rr; y += dy * rr;
        }
        o[kr.id] = [x, y];
      });
      return o;
    })();

    /* ============ runde 13: et mere levende kort – «Efter mennesker» og «Efter areal» ============
       Inspireret af prikkort og flade-kort i datajournalistikken: Fladekortet farver hver kommune (eller opstillingskreds) efter datapunktet,
       men store flader er ikke mange mennesker. Prikkortet viser én prik pr. 1.000 stemmer i partiets farve, så byerne bliver tætte og landet spredt.
       Kommunernes flader er ikke de rigtige grænser: Hver kommune får den del af det skematiske kort, der ligger tættest på dens midtpunkt
       (Voronoi-celler, klippet til landmasserne). */
    const LANDS = GEO.LAND;
    const pip = (x, y, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const boxOf = poly => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; poly.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
    const segD = (px, py, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
    const polyD = (x, y, poly) => Math.min(...poly.map((p, i) => segD(x, y, p, poly[(i + 1) % poly.length])));
    /* halvplan: behold den del af polygonen, der ligger nærmest a (Sutherland–Hodgman) */
    function clipHalf(poly, a, b) {
      const nx = b[0] - a[0], ny = b[1] - a[1], m = (a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]) / -2;
      const f = p => p[0] * nx + p[1] * ny - m, out = [];
      poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q); if (fp <= 0) out.push(p); if ((fp < 0) !== (fq < 0) && fp !== fq) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
      return out;
    }
    const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const hashStr = t => { let x = 2166136261; for (let i = 0; i < t.length; i++) x = Math.imul(x ^ t.charCodeAt(i), 16777619); return x >>> 0; };
    const GEOM = {};
    function liveGeom(key, sites) {
      if (GEOM[key]) return GEOM[key];
      const S = sites.map(s => Object.assign({}, s));
      S.forEach(s => { let li = LANDS.findIndex(L => pip(s.x, s.y, L)); if (li < 0) { let best = 1e9; LANDS.forEach((L, i) => { const dd = polyD(s.x, s.y, L); if (dd < best) { best = dd; li = i; } }); } s.li = li; });
      const onLand = LANDS.map((L, i) => S.filter(s => s.li === i));
      const cells = {};
      S.forEach(s => { cells[s.id] = { id: s.id, x: s.x, y: s.y, parts: [] }; });
      LANDS.forEach((L, i) => {
        const here = onLand[i], bx = boxOf(L);
        if (!here.length) { /* ø uden et midtpunkt: hører til den nærmeste kommune */
          const cx = (bx[0] + bx[2]) / 2, cy = (bx[1] + bx[3]) / 2; let o = S[0], dd = 1e9; S.forEach(s => { const q = Math.hypot(s.x - cx, s.y - cy); if (q < dd) { dd = q; o = s; } });
          cells[o.id].parts.push({ li: i, poly: L, whole: true }); return;
        }
        here.forEach(s => {
          let poly = [[bx[0] - 2, bx[1] - 2], [bx[2] + 2, bx[1] - 2], [bx[2] + 2, bx[3] + 2], [bx[0] - 2, bx[3] + 2]];
          here.forEach(o => { if (o !== s && poly.length) poly = clipHalf(poly, [s.x, s.y], [o.x, o.y]); });
          if (poly.length > 2) cells[s.id].parts.push({ li: i, poly, whole: here.length === 1 });
        });
      });
      /* areal: tæl punkter i et gitter, der ligger på land i hver celle */
      let total = 0;
      Object.values(cells).forEach(c => { c.area = 0; c.parts.forEach(pt => {
        const bb = boxOf(pt.poly), L = LANDS[pt.li]; pt.area = 0;
        for (let x = Math.floor(bb[0]); x <= bb[2]; x += 1) for (let y = Math.floor(bb[1]); y <= bb[3]; y += 1) { const px = x + .5, py = y + .5; if (pip(px, py, L) && (pt.whole || pip(px, py, pt.poly))) pt.area++; }
        if (!pt.area) pt.area = .3; c.area += pt.area; }); total += c.area; });
      const g = { cells, total };
      /* tilfældigt punkt i cellen (på land) – deterministisk pr. kommune */
      g.points = (id, n, salt) => {
        const c = cells[id], r = rng(hashStr(id + '|' + salt)), out = [];
        if (!c || !c.parts.length) return out;
        const parts = c.parts.map(pt => Object.assign({ bb: boxOf(pt.poly) }, pt)), sum = parts.reduce((t, pt) => t + pt.area, 0);
        for (let k = 0; k < n; k++) {
          let u = r() * sum, pt = parts[0]; for (const q of parts) { if (u < q.area) { pt = q; break; } u -= q.area; }
          let x = c.x, y = c.y;
          for (let tries = 0; tries < 40; tries++) { const tx = pt.bb[0] + r() * (pt.bb[2] - pt.bb[0]), ty = pt.bb[1] + r() * (pt.bb[3] - pt.bb[1]); if (pip(tx, ty, LANDS[pt.li]) && (pt.whole || pip(tx, ty, pt.poly))) { x = tx; y = ty; break; } }
          out.push([x, y]);
        }
        return out;
      };
      return (GEOM[key] = g);
    }
    const DOTS_CACHE = {};
    const PER_DOT = 1000, DOT_PASSES = 6;
    /* lagets enheder: kommuner eller opstillingskredse, med midtpunkt, stemmer og region */
    function liveUnits(valg, ok) {
      if (ok) return FV.kredse.map(kr => ({ id: 'ok:' + kr.id, x: okPos[kr.id][0], y: okPos[kr.id][1], ent: kr, V: kr.votes, valid: kr.valid, reg: kr.kom.map(regOfKom), kom: kr.kom }));
      return KOM.map(k => { const [x, y] = GEO.P(k.lat, k.lon), R = k.results[valg]; return { id: k.id, x, y, ent: k, V: R.votes, valid: validOf(R), reg: [regOfKom(k.id)], kom: [k.id] }; });
    }
    function liveLayer(svg, o) {
      const { mx, valg, vis, zoom, counted, sel } = o, NS = 'http://www.w3.org/2000/svg', uid = 'lv' + Math.random().toString(36).slice(2, 7);
      const mk = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]); return e; };
      const units = liveUnits(valg, mx.ok), geom = liveGeom(mx.ok ? 'ok' : 'kom', units.map(u => ({ id: u.id, x: u.x, y: u.y })));
      const foc = o.focus || null, dimU = u => (zoom && !u.reg.includes(zoom)) || (foc && !u.reg.some(r => foc.includes(r))), isPend = u => !mx.ok && counted && !counted(u.ent.id);
      const defs = svg.querySelector('defs');
      LANDS.forEach((L, i) => defs.append(mk('clipPath', { id: uid + 'L' + i }, null)) || null);
      LANDS.forEach((L, i) => { const cp = defs.querySelector('#' + uid + 'L' + i); cp.append(mk('path', { d: 'M' + L.map(p => p.map(v => v.toFixed(1)).join(',')).join('L') + 'Z' })); });
      const pathOf = poly => 'M' + poly.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join('L') + 'Z';
      const layer = mk('g', { class: 'live ' + vis });
      const flat = mk('g', { class: 'flat' }), dotsG = mk('g', { class: 'ldots' }), hit = mk('g', { class: 'lhit' }), outl = mk('g', { class: 'lout' });
      const partEl = (pt, attrs) => { const e = mk('path', Object.assign({ d: pathOf(pt.poly) }, attrs)); if (!pt.whole) e.setAttribute('clip-path', `url(#${uid}L${pt.li})`); return e; };
      const hitEls = {};
      units.forEach(u => {
        const c = geom.cells[u.id]; if (!c) return;
        const pend = isPend(u), fill = pend ? '#5A6C7E' : mx.fill(u.ent), op = dimU(u) ? .28 : 1;
        if (vis === 'areal') c.parts.forEach(pt => flat.append(partEl(pt, { fill, opacity: op, class: 'lcell' })));
        const hg = mk('g', { 'data-id': u.id, class: 'lh' }); c.parts.forEach(pt => hg.append(partEl(pt, { fill: 'transparent' }))); hit.append(hg); hitEls[u.id] = hg;
      });
      /* prikkerne: én pr. 1.000 stemmer, fordelt på partierne efter deres stemmer */
      let nDots = 0;
      const dotsOf = {};
      if (vis === 'mennesker') {
        const frag = document.createDocumentFragment(), buckets = {};
        units.forEach(u => {
          if (isPend(u)) return;
          const ck = (mx.ok ? 'ok' : 'kom') + '|' + valg + '|' + u.id;
          let D0 = DOTS_CACHE[ck];
          if (!D0) {
            const alloc = Object.keys(u.V).map(p => [p, Math.round(u.V[p] / PER_DOT)]).filter(x => x[1] > 0);
            const n = alloc.reduce((t, x) => t + x[1], 0), pts = geom.points(u.id, n, valg), r = rng(hashStr('c' + ck));
            const cols = []; alloc.forEach(([p, m]) => { for (let i = 0; i < m; i++) cols.push(p); });
            for (let i = cols.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cols[i], cols[j]] = [cols[j], cols[i]]; }
            D0 = DOTS_CACHE[ck] = pts.map((p, i) => [p[0], p[1], cols[i]]);
          }
          const single = mx.id === 'parti' ? null : mx.fill(u.ent), op = dimU(u) ? .22 : 1;
          dotsOf[u.id] = D0.length; nDots += D0.length;
          /* runde 14 (kortet laggede): prikkerne tegnes som få stier i stedet for ~3.500 <circle>-elementer.
             Hver prik er et nul-langt linjestykke med runde ender; prikkernes størrelse styres af gruppens stroke-width.
             Prikkerne fordeles på DOT_PASSES lag, så partierne stadig ligger blandet og ikke ét parti dækker resten i byerne. */
          D0.forEach(([x, y, p], i) => { const col = single || (D.parties[p] || {}).color || '#999', key = (i % DOT_PASSES) + '|' + col + '|' + op;
            (buckets[key] || (buckets[key] = [])).push('M' + x.toFixed(2) + ' ' + y.toFixed(2) + 'h.01'); });
        });
        Object.keys(buckets).sort((a, b) => +a.split('|')[0] - +b.split('|')[0]).forEach(key => { const [, col, op] = key.split('|');
          frag.append(mk('path', { d: buckets[key].join(''), stroke: col, 'stroke-opacity': op === '1' ? null : op })); });
        dotsG.setAttribute('stroke-width', '2.6'); dotsG.setAttribute('stroke-linecap', 'round'); dotsG.setAttribute('fill', 'none');
        dotsG.append(frag);
      }
      if (sel && hitEls[sel]) geom.cells[sel].parts.forEach(pt => outl.append(partEl(pt, { fill: 'none', class: 'lsel' })));
      layer.append(flat, dotsG, outl, hit);
      const bub = svg.querySelector('g.bubbles'); bub.before(layer);
      /* indsigt til bokslen: hvem fylder mest – målt i mennesker eller i areal */
      const scope = units.filter(u => !dimU(u) && !isPend(u));
      const vSum = scope.reduce((t, u) => t + u.valid, 0) || 1, aSum = scope.reduce((t, u) => t + (geom.cells[u.id] ? geom.cells[u.id].area : 0), 0) || 1;
      let target = sel && units.find(u => u.id === sel && !isPend(u));
      const bigEnough = scope.filter(u => geom.cells[u.id] && geom.cells[u.id].area / aSum >= .01);
      if (!target && scope.length) target = vis === 'areal' && bigEnough.length ? bigEnough.slice().sort((x, y) => (geom.cells[y.id].area / aSum) / (y.valid / vSum) - (geom.cells[x.id].area / aSum) / (x.valid / vSum))[0] : scope.slice().sort((x, y) => y.valid - x.valid)[0];
      let callout = null;
      if (target) {
        const big = Object.keys(target.V).reduce((x, y) => target.V[y] > target.V[x] ? y : x), aS = geom.cells[target.id].area / aSum * 100, vS = target.valid / vSum * 100;
        const name = target.ent.name + (mx.ok ? ' (opstillingskreds)' : '');
        callout = { x: target.x, y: target.y, id: target.id, body: vis === 'areal'
          ? [h('strong', {}, name), h('span', {}, `fylder ${fmtP(aS)} af ${zoom ? 'regionen' : 'kortet'},`), h('span', {}, `${aS > vS ? 'men har kun' : 'og har'} ${fmtP(vS)} af stemmerne`)]
          : [h('strong', {}, name), h('span', {}, `${fmtN(target.valid)} stemmer · ${fmtN(dotsOf[target.id] || Math.round(target.valid / PER_DOT))} prikker`), h('span', { class: 'co-p' }, h('i', { style: `background:${(D.parties[big] || {}).color}` }), (isFA(valg) ? 'Flest: ' : 'Størst: ') + PN(big))] };
      }
      const hovOn = id => { const e = hitEls[id]; if (!e) return; outl.querySelectorAll('.lhov').forEach(x => x.remove()); geom.cells[id].parts.forEach(pt => outl.append(partEl(pt, { fill: 'none', class: 'lhov' }))); };
      const hovOff = () => outl.querySelectorAll('.lhov').forEach(x => x.remove());
      return { layer, dotsG, hitEls, callout, nDots, hovOn, hovOff };
    }

    function fancyMap(opts, a, b, cmp) {
      const valg = ST.valg;
      const zoom = cmp ? null : (a === OEST ? null : a && a.startsWith('region-') ? a : (a && byId[a] ? regOfKom(a) : null)); /* Østdanmark har ingen egen flade på det skematiske kort */
      const svg = GEO.renderMap(Object.assign({}, opts, zoom ? { region: zoom } : {}));
      svg.classList.add('dmap2');
      svg.querySelectorAll('title').forEach(t => t.remove());
      svg.querySelectorAll('g.reg').forEach(g => { g.setAttribute('fill', '#DCE5E9'); g.setAttribute('stroke', '#9FB1BF'); g.setAttribute('stroke-width', '1'); });
      svg.querySelectorAll('g.reg path[fill]').forEach(p => p.setAttribute('fill', '#DCE5E9'));
      const mx = opts.mx || null;
      /* runde 12: opstillingskredse i stedet for kommuner (kun folketingsvalg) */
      if (mx && mx.ok) {
        const gB = svg.querySelector('g.bubbles'), NS = 'http://www.w3.org/2000/svg', rs = zoom ? GEO.ZOOM_SCALE : 1, kc = rs * 20 / Math.sqrt(460000);
        gB.querySelectorAll('circle.bub').forEach(c => c.remove());
        FV.kredse.slice().sort((x, y) => y.electorate - x.electorate).forEach(kr => {
          const [x, y] = okPos[kr.id], c = document.createElementNS(NS, 'circle'), dim = zoom && !kr.kom.some(id => regOfKom(id) === zoom);
          Object.entries({ cx: x.toFixed(1), cy: y.toFixed(1), r: Math.max(2.3 * rs, Math.sqrt(kr.electorate) * kc).toFixed(1), fill: mx.fill(kr), 'fill-opacity': dim ? '.25' : '.9', class: 'bub ok', 'data-id': 'ok:' + kr.id }).forEach(([k, v]) => c.setAttribute(k, v));
          c.style.cursor = 'pointer'; c.addEventListener('click', e => { e.stopPropagation(); log('map-kreds', kr.id); location.hash = '#/kreds/' + kr.id; });
          gB.append(c);
        });
      }
      const entOf = id => byId[id] || (id && id.startsWith('ok:') ? okById[id.slice(3)] : null);
      const circles = [...svg.querySelectorAll('circle.bub')];
      circles.forEach(c => { if (c.classList.contains('pending')) { c.setAttribute('fill', '#fff'); c.setAttribute('fill-opacity', '1'); c.setAttribute('stroke', '#B6B5B5'); } else { c.setAttribute('stroke', '#fff'); c.setAttribute('stroke-width', '1'); } });
      const byC = Object.fromEntries(circles.map(c => [c.dataset.id, c]));
      /* markering af valgte områder */
      const ringG = document.createElementNS('http://www.w3.org/2000/svg', 'g'); ringG.setAttribute('class', 'rings'); svg.append(ringG);
      const mkC = (attrs) => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); Object.entries(attrs).forEach(([k, v]) => c.setAttribute(k, v)); return c; };
      const marks = [];
      [[a, '#26323F'], [b, '#C33030']].forEach(([id, col]) => {
        if (!id || id === 'land' || id.startsWith('alle')) return;
        if (id.startsWith('region-')) { const g = svg.querySelector(`[data-region="${id}"]`); if (g) { g.setAttribute('stroke', col); g.setAttribute('stroke-width', '2.4'); g.classList.add('on'); } return; }
        const c = byC[id]; if (!c) return;
        c.parentNode.append(c); c.setAttribute('fill-opacity', '1');
        const ring = mkC({ cx: c.getAttribute('cx'), cy: c.getAttribute('cy'), r: (+c.getAttribute('r') + 3).toFixed(1), fill: 'none', stroke: col, 'stroke-width': '2', class: 'selring' });
        ringG.append(ring); marks.push([id, c, ring, col]);
      });
      /* runde 13: prikker eller flader i stedet for bobler */
      let LV = null;
      if (mx && opts.vis && opts.vis !== 'bobler') {
        svg.classList.add('lv');
        circles.forEach(c => c.classList.add('ghost'));
        ringG.style.display = 'none';
        const selL = mx.ok ? null : (a && byId[a] ? a : null);
        LV = liveLayer(svg, { mx, valg, vis: opts.vis, zoom, counted: opts.counted, sel: selL, focus: !cmp && a === OEST ? ['region-hovedstaden', 'region-sjaelland'] : null });
        const lvKey = [valg, opts.vis, mx.id, mx.ok, zoom].join('|'); if (MS.lvKey !== lvKey) { LV.layer.classList.add('intro'); MS.lvKey = lvKey; }
        Object.entries(LV.hitEls).forEach(([id, g]) => { const c = byC[id]; if (!c) return; g.style.cursor = 'pointer';
          g.addEventListener('mouseenter', () => { c.dispatchEvent(new Event('mouseenter')); LV.hovOn(id); });
          g.addEventListener('mouseleave', () => { c.dispatchEvent(new Event('mouseleave')); LV.hovOff(); });
          g.addEventListener('click', e => { e.stopPropagation(); c.dispatchEvent(new MouseEvent('click')); }); });
      }
      /* infoboks ved hover */
      const wrap = h('div', { class: 'mapwrap' }, svg);
      const tip = h('div', { class: 'maptip', hidden: '' });
      wrap.append(tip);
      /* ---- zoom, flyt og kommunenavne (pilottest 16.11: kortet var for udetaljeret, og man kunne ikke finde sin egen kommune) ---- */
      const SVGNS = 'http://www.w3.org/2000/svg', FULL = [0, 0, GEO.W, GEO.H], AR = GEO.H / GEO.W, MINW = GEO.W / 14;
      const ukey = valg + '|' + (cmp ? 'c' : 's');
      const vb0 = svg.getAttribute('viewBox').split(' ').map(Number);
      let cur = vb0.slice();
      const selIds = new Set([a, b].filter(id => id && byId[id]));
      if (MS.user && MS.userKey === ukey) {
        cur = MS.user.slice();
        const first = [...selIds][0], c0 = first && byC[first];
        if (c0) { const x = +c0.getAttribute('cx'), y = +c0.getAttribute('cy'); if (x < cur[0] || x > cur[0] + cur[2] || y < cur[1] || y > cur[1] + cur[3]) cur = [x - cur[2] / 2, y - cur[3] / 2, cur[2], cur[3]]; }
        svg.setAttribute('viewBox', cur.map(n => n.toFixed(2)).join(' '));
      }
      const lblG = document.createElementNS(SVGNS, 'g'); lblG.setAttribute('class', 'klabels'); svg.append(lblG);
      const lbls = circles.map(c => { const k0 = entOf(c.dataset.id); if (!k0) return null; const k = { id: c.dataset.id, name: k0.name }; const t = document.createElementNS(SVGNS, 'text'); t.setAttribute('class', 'klabel'); t.textContent = k.name; lblG.append(t); return { c, k, t, cx: +c.getAttribute('cx'), cy: +c.getAttribute('cy') }; }).filter(Boolean);
      /* runde 14: kortets størrelse i pixel ændrer sig ikke, når man zoomer – derfor gemmes den i stedet for at måle (og tvinge layout) ved hver bevægelse */
      let box = null;
      const scaleNow = () => { if (!box || !box[0]) { const r = svg.getBoundingClientRect(); box = [r.width, r.height]; } return box[0] && box[1] ? Math.min(box[0] / cur[2], box[1] / cur[3]) : 1; };
      const zoomF = () => FULL[2] / cur[2];
      function paintLabels() {
        if (!svg.isConnected) return;
        const sc = scaleNow(), fs = 11.5 / sc, show = zoomF() >= 1.9, placed = [];
        svg.classList.toggle('zoomed', show);
        lbls.slice().sort((x, y) => (selIds.has(y.k.id) - selIds.has(x.k.id)) || (+y.c.getAttribute('r') - +x.c.getAttribute('r'))).forEach(L => {
          const sel = selIds.has(L.k.id), r = +L.c.getAttribute('r');
          const inView = L.cx >= cur[0] && L.cx <= cur[0] + cur[2] && L.cy >= cur[1] && L.cy <= cur[1] + cur[3];
          if (!(sel || (show && inView))) { L.t.setAttribute('display', 'none'); return; }
          const x = L.cx + r + 2.5 / sc, y = L.cy + fs * .36, box = [x - 1 / sc, y - fs, x + L.k.name.length * fs * .56, y + fs * .2];
          if (!sel && placed.some(q => box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1])) { L.t.setAttribute('display', 'none'); return; }
          placed.push(box); L.t.removeAttribute('display');
          L.t.setAttribute('x', x.toFixed(2)); L.t.setAttribute('y', y.toFixed(2)); L.t.setAttribute('font-size', fs.toFixed(2)); L.t.setAttribute('stroke-width', (3.2 / sc).toFixed(2));
          L.t.classList.toggle('sel', sel);
        });
      }
      /* boblerne skrumper, når man zoomer, så tætte områder som København kan skilles ad */
      const baseR = Object.fromEntries(circles.map(c => [c.dataset.id, +c.getAttribute('r') / (zoom ? GEO.ZOOM_SCALE : 1)]));
      function applyR() {
        const k = Math.min(1, Math.pow(zoomF(), -.62)), sc = svg.isConnected ? scaleNow() : 0;
        circles.forEach(c => { let r = baseR[c.dataset.id] * k; if (sc) r = Math.max(r, 3.4 / sc); c.setAttribute('r', r.toFixed(2)); });
        if (LV && LV.dotsG) { const dw = (2 * Math.max(.4, 1.3 * Math.pow(zoomF(), -.6))).toFixed(2); if (LV.dw !== dw) { LV.dw = dw; LV.dotsG.setAttribute('stroke-width', dw); } }
        marks.forEach(([id, c, ring]) => ring.setAttribute('r', (+c.getAttribute('r') + (sc ? 3 / sc : 3 * k)).toFixed(2)));
      }
      /* bokslen med en indsigt og en streg ind til stedet (som i mockuppen 4.12) */
      let co = null, coLine = null;
      if (LV && LV.callout && !MS.noCo) {
        co = h('div', { class: 'mapco', role: 'note' }, ...LV.callout.body, h('button', { type: 'button', class: 'co-x', 'aria-label': 'Skjul boksen', title: 'Skjul', onclick: () => { MS.noCo = true; co.remove(); coLine.remove(); log('map-callout', 'skjul'); } }, '×'));
        coLine = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); coLine.setAttribute('class', 'mapco-ln'); coLine.innerHTML = '<line/><circle r="7"/>';
        wrap.append(coLine, co);
      }
      function placeCo() {
        if (!co || !co.isConnected || !svg.isConnected) return;
        const m = svg.getScreenCTM(); if (!m) return;
        const pt = svg.createSVGPoint(); pt.x = LV.callout.x; pt.y = LV.callout.y; const sp = pt.matrixTransform(m), wr = wrap.getBoundingClientRect(), cr = co.getBoundingClientRect();
        const tx = sp.x - wr.left, ty = sp.y - wr.top, inView = tx > 0 && ty > 0 && tx < wr.width && ty < wr.height;
        coLine.setAttribute('width', wr.width); coLine.setAttribute('height', wr.height); coLine.style.display = inView ? '' : 'none';
        /* bokslen står i det øverste hjørne, der er længst fra stedet, så den ikke dækker det */
        let left = tx > wr.width / 2; co.classList.toggle('left', left); let cr2 = co.getBoundingClientRect();
        if (sp.x > cr2.left - 6 && sp.x < cr2.right + 6 && sp.y > cr2.top - 6 && sp.y < cr2.bottom + 6) { left = !left; co.classList.toggle('left', left); cr2 = co.getBoundingClientRect(); }
        const bx = cr2.left - wr.left, by = cr2.top - wr.top, ex = tx < bx ? bx : bx + cr2.width, ey = ty < by ? by : by + cr2.height;
        const [ln, ci] = coLine.children; ln.setAttribute('x1', ex.toFixed(1)); ln.setAttribute('y1', ey.toFixed(1)); ln.setAttribute('x2', tx.toFixed(1)); ln.setAttribute('y2', ty.toFixed(1)); ci.setAttribute('cx', tx.toFixed(1)); ci.setAttribute('cy', ty.toFixed(1));
      }
      const zin = h('button', { type: 'button', class: 'mz', 'aria-label': 'Zoom ind', title: 'Zoom ind', onclick: () => zoomBy(.6) }, '+');
      const zout = h('button', { type: 'button', class: 'mz', 'aria-label': 'Zoom ud', title: 'Zoom ud', onclick: () => zoomBy(1 / .6) }, '−');
      function setVB(x, y, w) {
        const cxm = x + w / 2, cym = y + w * AR / 2;
        w = Math.max(MINW, Math.min(FULL[2], w)); const hh = w * AR;
        const cx2 = Math.max(0, Math.min(FULL[2], cxm)), cy2 = Math.max(0, Math.min(FULL[3], cym));
        cur = [cx2 - w / 2, cy2 - hh / 2, w, hh];
        if (w >= FULL[2] - .01) cur = FULL.slice();
        MS.user = cur.slice(); MS.userKey = ukey; MS.vb = cur.map(n => n.toFixed(2)).join(' ');
        /* højst én opdatering pr. skærmbillede, selv om hjulet eller musen sender mange hændelser */
        if (!vbRaf) vbRaf = requestAnimationFrame(() => { vbRaf = 0; if (!svg.isConnected) return;
          svg.setAttribute('viewBox', cur.map(n => n.toFixed(2)).join(' '));
          svg.style.touchAction = zoomF() > 1.05 ? 'none' : 'pan-y';
          zin.disabled = cur[2] <= MINW + .01; zout.disabled = cur[2] >= FULL[2] - .01;
          applyR(); paintLabels(); placeCo(); });
      }
      let vbRaf = 0;
      const zoomBy = f => setVB(cur[0] + cur[2] * (1 - f) / 2, cur[1] + cur[3] * (1 - f) / 2, cur[2] * f);
      const toSvg = (cx, cy) => { const m = svg.getScreenCTM(); if (!m) return { x: cur[0] + cur[2] / 2, y: cur[1] + cur[3] / 2 }; const p = svg.createSVGPoint(); p.x = cx; p.y = cy; return p.matrixTransform(m.inverse()); };
      wrap.addEventListener('wheel', e => {
        if (window.innerWidth <= 900 && !e.ctrlKey) return;
        e.preventDefault(); tip.hidden = true;
        const pt = toSvg(e.clientX, e.clientY), f = e.deltaY < 0 ? .8 : 1.25;
        setVB(pt.x - (pt.x - cur[0]) * f, pt.y - (pt.y - cur[1]) * f, cur[2] * f);
      }, { passive: false });
      let drag = null, moved = false;
      svg.addEventListener('pointerdown', e => { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, v: cur.slice(), id: e.pointerId }; moved = false; });
      svg.addEventListener('pointermove', e => {
        if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!moved && Math.hypot(dx, dy) < 5) return;
        if (!moved) { moved = true; try { svg.setPointerCapture(drag.id); } catch (er) { /* ignorer */ } wrap.classList.add('drag'); tip.hidden = true; }
        const sc = scaleNow(); setVB(drag.v[0] - dx / sc, drag.v[1] - dy / sc, drag.v[2]);
      });
      const endDrag = () => { drag = null; wrap.classList.remove('drag'); };
      svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);
      svg.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
      const quick = (t, lab, f, on) => h('button', { type: 'button', class: 'mq', title: lab, 'aria-label': lab, 'aria-pressed': on ? 'true' : 'false', onclick: f }, t);
      const [kx, ky] = GEO.P(55.69, 12.43);
      wrap.append(...[h('div', { class: 'mapzoom', role: 'group', 'aria-label': 'Zoom på kortet' }, zin, zout),
        opts.trail ? null : h('div', { class: 'mapquick', role: 'group', 'aria-label': 'Hurtig zoom' },
          /* knapperne skifter også området, så tallene til venstre altid passer til kortet (bugrapport 17.11) */
          quick('Region Hovedstaden', 'Vis Region Hovedstaden', () => { log('map-zoom', 'kbh'); if (opts.onRegion) opts.onRegion('region-hovedstaden'); else setVB(kx - 38, ky - 38 * AR, 76); }, (cmp ? b : a) === 'region-hovedstaden'),
          quick('Hele Danmark', 'Vis hele landet', () => { log('map-zoom', 'alt'); if (opts.onLand) opts.onLand(); else setVB(0, 0, FULL[2]); }, (cmp ? b : a) === 'land'))].filter(Boolean));
      zin.disabled = cur[2] <= MINW + .01; zout.disabled = cur[2] >= FULL[2] - .01; svg.style.touchAction = zoomF() > 1.05 ? 'none' : 'pan-y';
      applyR();
      requestAnimationFrame(() => { applyR(); paintLabels(); placeCo(); });
      if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (!svg.isConnected) { ro.disconnect(); return; } box = null; applyR(); paintLabels(); placeCo(); }); ro.observe(wrap); }
      circles.forEach(c => {
        const k = entOf(c.dataset.id); if (!k) return;
        const show = () => {
          const pending = c.classList.contains('pending');
          tip.innerHTML = '';
          if (mx) tip.append(...[h('strong', {}, k.name + (mx.ok ? ' (opstillingskreds)' : '')), ...(pending ? [h('span', { class: 'tp-m' }, 'Ikke optalt endnu')] : mx.tip(k)), mx.ok ? h('span', { class: 'tp-m' }, 'Klik for at åbne kredsen') : null].filter(Boolean));
          else {
          const R = k.results[valg], p = bigOf(k, valg);
          tip.append(h('strong', {}, k.name), pending ? h('span', { class: 'tp-m' }, 'Ikke optalt endnu') : h('span', { class: 'tp-p' }, letter(p, 'sm'), h('span', {}, PN(p))),
            !pending && R && isFA(valg) ? h('span', { class: 'tp-m' }, `Ja ${fmtP(R.votes.JA / R.valid * 100)} · nej ${fmtP(R.votes.NEJ / R.valid * 100)}`) : null, !pending && R ? h('span', { class: 'tp-m' }, `Valgdeltagelse ${fmtP(R.turnout)}`) : null);
          }
          const wr = wrap.getBoundingClientRect(), cr = c.getBoundingClientRect();
          tip.hidden = false;
          const tw = tip.offsetWidth, th = tip.offsetHeight;
          let x = cr.left - wr.left + cr.width / 2 - tw / 2, y = cr.top - wr.top - th - 10;
          x = Math.max(4, Math.min(wr.width - tw - 4, x)); if (y < 4) y = cr.bottom - wr.top + 10;
          tip.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
          wrap.classList.add('hov'); c.classList.add('hot');
        };
        const hide = () => { tip.hidden = true; wrap.classList.remove('hov'); c.classList.remove('hot'); };
        c.addEventListener('mouseenter', show); c.addEventListener('mouseleave', hide);
      });
      /* animationer */
      const key = valg + '|' + (cmp ? 'c' : 's');
      const newVB = svg.getAttribute('viewBox'), newR = Object.fromEntries(circles.map(c => [c.dataset.id, +c.getAttribute('r')]));
      const counted = new Set(KOM.filter(k => !opts.counted || opts.counted(k.id)).map(k => k.id));
      if (!RM) {
        if (MS.key !== key) {
          const [vx, vy, vw, vh] = newVB.split(' ').map(Number), mx = vx + vw / 2, my = vy + vh / 2;
          circles.forEach(c => { const dx = +c.getAttribute('cx') - mx, dy = +c.getAttribute('cy') - my, dist = Math.sqrt(dx * dx + dy * dy) / Math.max(vw, vh);
            c.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 560, delay: 80 + dist * 900, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }); });
          svg.querySelectorAll('g.reg').forEach((g, i) => g.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 60, easing: 'ease-out', fill: 'backwards' }));
        } else if (MS.vb && MS.vb !== newVB) {
          const from = MS.vb.split(' ').map(Number), to = newVB.split(' ').map(Number), oldR = MS.r, t0 = performance.now(), D0 = 720;
          svg.setAttribute('viewBox', MS.vb);
          circles.forEach(c => { const r0 = oldR[c.dataset.id]; if (r0) c.setAttribute('r', r0); });
          const step = now => { const t = Math.min(1, (now - t0) / D0), e = easeIO(t);
            svg.setAttribute('viewBox', from.map((v, i) => (v + (to[i] - v) * e).toFixed(2)).join(' '));
            circles.forEach(c => { const r0 = oldR[c.dataset.id], r1 = newR[c.dataset.id]; if (r0 && r1) c.setAttribute('r', (r0 + (r1 - r0) * e).toFixed(2)); });
            marks.forEach(([id, c, ring]) => ring.setAttribute('r', (+c.getAttribute('r') + 3).toFixed(2)));
            if (t < 1 && svg.isConnected) requestAnimationFrame(step); };
          requestAnimationFrame(step);
        }
        if (MS.key === key && MS.counted) counted.forEach(id => { if (!MS.counted.has(id) && byC[id]) {
          const c = byC[id]; c.animate([{ transform: 'scale(.3)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 650, easing: 'ease-out' });
          const rip = mkC({ cx: c.getAttribute('cx'), cy: c.getAttribute('cy'), r: c.getAttribute('r'), fill: 'none', stroke: c.getAttribute('fill'), 'stroke-width': '2', class: 'ripple' });
          ringG.append(rip); rip.animate([{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(3.2)', opacity: 0 }], { duration: 1100, easing: 'ease-out' }).onfinish = () => rip.remove();
        } });
        const selKey = (a || '') + '|' + (b || '');
        if (MS.sel !== selKey) marks.forEach(([id, c, ring, col]) => {
          const ping = mkC({ cx: c.getAttribute('cx'), cy: c.getAttribute('cy'), r: ring.getAttribute('r'), fill: 'none', stroke: col, 'stroke-width': '2', class: 'ripple' });
          ringG.append(ping); ping.animate([{ transform: 'scale(1)', opacity: .8 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 1200, delay: 250, iterations: 2, easing: 'ease-out', fill: 'backwards' }).onfinish = () => ping.remove();
        });
        MS.sel = selKey;
      }
      MS.key = key; MS.vb = newVB; MS.r = newR; MS.counted = counted;
      /* forklaring */
      if (mx) {
        const ents = mx.ok ? FV.kredse : KOM.filter(k => counted.has(k.id));
        const vis = opts.vis || 'bobler', dotParty = vis === 'mennesker' && mx.id === 'parti';
        const note = vis === 'mennesker' ? h('span', { class: 'ml-s' }, h('i', { class: 'ml-dots' }, h('b', { style: 'background:#E4003A' }), h('b', { style: 'background:#2C6FC4' }), h('b', { style: 'background:#E85D9C' })), `1 prik = ${fmtN(PER_DOT)} stemmer${dotParty ? (isFA(valg) ? ', farvet efter svar' : ', farvet efter parti') : ''} · tæt i byerne, spredt på landet`)
          : vis === 'areal' ? h('span', { class: 'ml-s' }, `Hver ${mx.unit} farvet efter datapunktet · store flader er ikke mange mennesker`)
          : h('span', { class: 'ml-s' }, h('i', { class: 'ml-c1' }), h('i', { class: 'ml-c2' }), `størrelse = antal vælgere · klik for at ${mx.ok ? 'åbne kredsen' : 'vælge'}`);
        const legend2 = h('div', { class: 'maplegend' }, opts.control || h('span', { class: 'ml-t' }, mx.title), dotParty ? null : mx.legend(ents), note);
        return h('div', { class: 'mapbox dark v-' + vis }, opts.trail || null, wrap, legend2);
      }
      const cnt = {}; KOM.forEach(k => { if (counted.has(k.id)) { const p = bigOf(k, valg); cnt[p] = (cnt[p] || 0) + 1; } });
      const legend = h('div', { class: 'maplegend' }, h('span', { class: 'ml-t' }, isFA(valg) ? 'Flest stemmer i kommunen' : 'Største parti i kommunen'),
        Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x]).slice(0, 5).map(p => h('span', { class: 'ml-i', title: PN(p) }, letter(p, 'sm'), h('b', {}, String(cnt[p])))),
        h('span', { class: 'ml-s' }, h('i', { class: 'ml-c1' }), h('i', { class: 'ml-c2' }), 'størrelse = antal vælgere · klik for at vælge · rul eller brug + for at zoome'));
      return h('div', { class: 'mapbox' }, wrap, legend);
    }

    /* ============================ FORSIDEN ============================ */
    const H1 = { se: 'Hvordan gik valget?', sammenlign: 'Sammenlign', hente: 'Hent valgtal som fil' };
    function home(q) {
      document.title = 'valg.dk – prototype (version D)';
      ST = fromQuery(q);
      const el = h('div', { class: 'dpage' });
      const sentenceBox = h('div', { class: 'sent-wrap' });
      let hentStage = 0, shownStage = 0;
      const answer = h('section', { class: 'dans', 'aria-labelledby': 'dh-lede' });
      const say = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
      let liveSay = 0;

      function setHash() { try { history.replaceState(null, '', toHash(ST)); } catch (e) { /* ignorer */ } markNav(); }
      function update(changed, patch) {
        const old = Object.assign({}, ST);
        Object.assign(ST, patch); const prev = ST.valg;
        normalize(ST, changed, old);
        /* runde 11: skifter man til en valgtype med andre niveauer (fx fra kommunalvalg til folketingsvalg), og det valgte niveau findes ikke dér, vælges tallene forfra */
        if (ST.do === 'hente') { if (old.do !== 'hente') hentStage = 0; else if (changed === 'valg') hentStage = old.omr !== ST.omr ? 1 : Math.max(hentStage, 1); else if (changed === 'omr' || changed === 'fmt') hentStage = 2; }
        if (ST.omr && byId[ST.omr] && changed === 'omr') saveFoc(ST.omr);
        setHash(); log('sentence', JSON.stringify(ST));
        const autoKey = ST.do === 'sammenlign' && old.do === 'sammenlign' ? (old.valg2 !== ST.valg2 && changed !== 'valg2' ? 'valg2' : old.valg !== ST.valg && changed !== 'valg' ? 'valg' : null) : null;
        drawSentence(changed, autoKey); drawAnswer();
        say.textContent = ST.do === 'sammenlign' ? `Viser ${cmpDesc()}.` : `Viser ${ST.do === 'se' ? 'resultat' : 'dataudtræk'} for ${areaIn(ST.omr)}.` + (autoKey ? ` ${autoKey === 'valg2' ? 'Andet' : 'Første'} valg er skiftet til ${ELNAME[ST[autoKey]]}.` : '');
        if (prev !== ST.valg) log('valgskift', ST.valg);
      }
      current = { pick: id => { if (ST.do === 'sammenlign') cmpPickArea(id); else update('omr', { omr: id }); }, setDo: d => update('do', { do: d }) };

      /* ---- sætningen ---- */
      function drawSentence(focusKey, autoKey) {
        sentenceBox.innerHTML = '';
        /* alle valg, grupperet efter type – feltet får søgning, fordi der er mere end ti */
        /* valget er to felter i sætningen: først typen (5 valg), så året (højst 7) – Hicks lov frem for én liste med 24 valg */
        const yLabel = v => String(yr(v)) + (ELS[v].short ? ' · ' + ELS[v].short : '');
        const valgSlots = (lab, key, cur, set) => [valgSlot(lab, cur, set, key)];
        /* runde 8: overskriften er selve spørgsmålet – «Hvordan gik [Folketingsvalg 2026] i [hele landet]?».
           Se/sammenlign/hent vælges i headeren, og mandater og stemmer står side om side i svaret, så der ikke er felter at klikke sig igennem. */
        const t1 = $('#dh1', el); t1.innerHTML = '';
        const parts = [];
        if (ST.do === 'se') parts.push('Hvordan gik ', ...valgSlots('Valg', 'valg', ST.valg, v => update('valg', { valg: v })), ' i ', slot('Område', areaGroups(ST.valg, 'se'), ST.omr, v => update('omr', { omr: v }), 'omr'));
        /* sammenligningen står fast på to linjer – én for hver side – så den aldrig skifter form */
        /* runde 10: Sammenlign har ingen sætning – overskriften er blot «Sammenlign», og valgene sker i trin under den */
        if (ST.do === 'hente' || ST.do === 'sammenlign') t1.textContent = H1[ST.do];
        else {
          if (ST.do === 'se') parts.push(h('span', { style: 'white-space:nowrap' }, parts.pop(), '?')); /* tegnet følger sidste felt og står aldrig alene på en linje */
          t1.append(h('span', { class: 'hsent' + (ST.do === 'sammenlign' ? ' two' : '') }, parts));
        }
        fitSentence();
        document.title = H1[ST.do] + ' – valg.dk prototype (version D)';
        if (autoKey && !RM) { const a = $(`[data-k="${autoKey}"]`, t1); if (a) a.animate([{ boxShadow: '0 0 0 0 rgba(0,130,62,.75)' }, { boxShadow: '0 0 0 12px rgba(0,130,62,0)' }], { duration: 900, iterations: 2, easing: 'ease-out' }); }
        if (focusKey) { const f = $(`[data-k="${focusKey}"]`, t1); if (f) { f.focus(); if (!RM) f.animate([{ transform: 'scale(1.08)', boxShadow: '0 0 0 0 rgba(220,206,117,.95)' }, { transform: 'scale(1)', boxShadow: '0 0 0 10px rgba(220,206,117,0)' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' }); } }
      }

      /* sætningen står altid på én linje på store skærme: er den for lang, bliver skriften lidt mindre i stedet for at
         springe til to linjer og skubbe alt andet ned (feedback 17.11). På mobil må den gerne bryde. */
      function fitSentence() {
        const t1 = $('#dh1', el), p = t1 && t1.querySelector('.hsent'); if (!p) { if (t1) t1.style.fontSize = ''; return; }
        t1.style.fontSize = ''; p.style.whiteSpace = '';
        if (matchMedia('(max-width:900px)').matches) return;
        p.style.whiteSpace = 'nowrap';
        const avail = t1.clientWidth; if (!avail) return;
        const wide = () => Math.max(...[...p.querySelectorAll(':scope > .hl')].map(x => x.getBoundingClientRect().width), p.getBoundingClientRect().width * (p.classList.contains('two') ? 0 : 1));
        let fs = parseFloat(getComputedStyle(t1).fontSize), guard = 80;
        while (wide() > avail + 1 && fs > 22 && guard--) { fs -= 0.5; t1.style.fontSize = fs + 'px'; }
        if (wide() > avail + 1) p.style.whiteSpace = ''; /* kan den ikke stå på én linje, må den bryde */
      }

      /* ---- svaret ---- */
      const mapHolder = h('div', { class: 'dmap' });
      function paintMap(root) {
        const cmp = ST.do === 'sammenlign';
        const onKom = id => { log('map', id); if (cmp) update('omr2', { omr2: id }); else update('omr', { omr: id }); };
        const opts = { valg: ST.valg, metric: 'party', borders: true, counted: ST.valg === 'kv2025' ? isCounted : null, onSelect: onKom, onRegion: rid => { log('map', rid); if (cmp) update('omr2', { omr2: rid }); else update('omr', { omr: rid }); }, onLand: () => { log('map', 'land'); if (cmp) update('omr2', { omr2: 'land' }); else update('omr', { omr: 'land' }); } };
        if (!cmp) {
          /* runde 12: man vælger selv, hvad kortet viser, og ved folketingsvalg om det er kommuner eller opstillingskredse */
          const mx = mapMetric(ST.valg, ST.kort, ST.lag);
          opts.mx = mx; opts.fillOf = k => mx.ok ? null : mx.fill(k); opts.vis = ST.vis;
          const sel = h('select', { class: 'ml-sel', id: 'mapmetric', 'aria-label': 'Hvad kortet viser' }, mapMetrics(ST.valg, ST.lag).map(([v, t]) => { const o = h('option', { value: v }, v === 'parti' && ST.vis === 'mennesker' ? (isFA(ST.valg) ? 'Ja- og nej-stemmer' : 'Partiernes stemmer') : t); if (v === mx.id) o.selected = true; return o; }));
          sel.addEventListener('change', () => { ST.kort = sel.value; log('map-metric', sel.value); setHash(); drawAnswer(); requestAnimationFrame(() => { const f = $('#mapmetric'); if (f) f.focus(); }); });
          const lagSeg = ST.valg === 'fv' ? h('span', { class: 'ml-lag', role: 'group', 'aria-label': 'Kortets inddeling' }, [['kom', 'Kommuner'], ['ok', 'Opstillingskredse']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(ST.lag === v), onclick: () => { ST.lag = v; if (v === 'ok' && ST.kort === 'frem') ST.kort = 'parti'; log('map-lag', v); setHash(); drawAnswer(); } }, t))) : null;
          opts.control = h('span', { class: 'ml-ctl' }, h('label', { class: 'ml-t', for: 'mapmetric' }, 'Kortet viser'), sel, lagSeg);
          /* runde 12: kortet som indgang – fra hele landet over region og kommune ned til afstemningsstedet (produktejeren 12:25–16:28) */
          const lv = levelOf(ST.omr), regId = lv === 'region' ? ST.omr : lv === 'kommune' ? regFor(regOfKom(ST.omr), ST.valg) : null;
          const step = (t, f, on, lab) => h('button', { type: 'button', class: 'mq', 'aria-current': on ? 'location' : null, 'aria-label': lab || t, onclick: f }, t);
          const sep = () => h('span', { class: 'mq-sep', 'aria-hidden': 'true' }, '›');
          const trail = [step('Danmark', opts.onLand, ST.omr === 'land', 'Vis hele landet')];
          if (lv === 'storkreds') trail.push(sep(), step(sk[ST.omr].name, () => {}, true));
          if (regId) trail.push(sep(), step(H.getArea(regId).short || H.getArea(regId).label, () => opts.onRegion(regId), lv === 'region', 'Vis ' + H.getArea(regId).label));
          if (lv === 'kommune') {
            trail.push(sep(), step(byId[ST.omr].name, () => {}, true));
            const ar = (byId[ST.omr].results[ST.valg] || {}).areas;
            if (ar && ar.length) {
              const as = h('select', { class: 'mq mq-sel', 'aria-label': `Afstemningssteder i ${byId[ST.omr].name}` }, h('option', { value: '' }, `Afstemningssteder (${ar.length})`), ar.map(x => h('option', { value: x.id }, x.name)));
              as.addEventListener('change', () => { if (as.value) { log('map-afst', ST.omr + '/' + as.value); location.hash = href('/resultat/' + ST.omr + '/' + as.value, { valg: ST.valg }); } });
              trail.push(sep(), as);
            }
          } else if (lv === 'region' || ST.omr === 'land') trail.push(sep(), h('span', { class: 'mq-hint' }, mx.ok ? 'Klik på en kreds' : 'Klik på en kommune'));
          /* runde 13: tre måder at se kortet på */
          const visSeg = h('div', { class: 'mapvis', role: 'group', 'aria-label': 'Vis kortet' }, [['mennesker', 'Efter mennesker', 'Mennesker', 'Én prik pr. 1.000 stemmer'], ['areal', 'Efter areal', 'Areal', 'Hver kommune som en flade'], ['bobler', 'Bobler', 'Bobler', 'Én boble pr. kommune, størrelse efter vælgere']].map(([v, t, sh, tt]) => h('button', { type: 'button', title: tt, 'aria-pressed': String(ST.vis === v), onclick: () => { if (ST.vis === v) return; ST.vis = v; log('map-vis', v); setHash(); drawAnswer(); } }, h('span', { class: 'lg' }, t), h('span', { class: 'sh' }, sh))));
          const drillNav = h('nav', { class: 'mapquick mapdrill', 'aria-label': 'Kortets niveau' }, trail);
          opts.trail = h('div', { class: 'maptop' }, visSeg, drillNav);
        }
        root.append(fancyMap(opts, ST.omr, cmp ? ST.omr2 : null, cmp), h('p', { class: 'mapnote' }, cmp ? 'Klik på en kommune for at skifte det andet område.' : 'Klik på en kommune eller region for at se dens resultat.'));
      }
      function seatsOf(R) { const seats = []; R.rows.slice().sort((a, b) => b.m - a.m).forEach(r => { for (let i = 0; i < r.m; i++) seats.push({ p: r.p, title: `${r.p} – ${r.name}` }); }); return seats; }

      function drawAnswer() {
        answer.innerHTML = '';
        const A = ST.do === 'hente' ? { rows: [], pending: false, type: 'hente' } : resultOf(ST.omr, ST.valg);
        const lede = h('p', { class: 'lede', id: 'dh-lede' });
        const setLede = t => { const m = String(t).match(/^(.+?[.!?])(\s+[\s\S]*)?$/); lede.innerHTML = ''; if (m && m[2]) lede.append(h('span', {}, m[1]), h('span', { class: 'more' }, m[2])); else lede.textContent = t; };
        const left = h('div', { class: 'dleft' }), right = h('div', { class: 'dright' });
        const grid = h('div', { class: 'dgrid' }, left, right);
        const sortSeg = (extra) => h('div', { class: 'seg2', role: 'group', 'aria-label': 'Sortér partierne' }, [['size', 'Størst først'], ['alpha', 'A–Å']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(ST.sort === v), onclick: () => { ST.sort = v; drawAnswer(); } }, t)), extra || null);

        if (ST.do === 'se') {
          setLede(ledeSe(ST.omr, ST.valg, A));
          if (A.pending) left.append(h('div', { class: 'empty' }, h('strong', {}, 'Optælles stadig'), h('span', {}, 'Resultatet kommer, så snart kommunen er talt op.')));
          else {
            const pv = ELS[ST.valg].prev;
            const cmpPrev = pv ? h('a', { class: 'dbtn small ghost cmpprev', href: toHash({ do: 'sammenlign', omr: ST.omr, valg: ST.valg, omr2: ST.omr, valg2: pv }), onclick: () => log('sammenlign-forrige', ST.omr) }, `Sammenlign med ${yr(pv)}`) : null;
            /* runde 12: sammenlign med en anden kommune direkte fra resultatet (P03 21:50–22:19: «Kan jeg sammenligne med en anden kommune her?») */
            const lvS = levelOf(ST.omr);
            const cmpOther = lvS === 'kommune' || lvS === 'region' ? h('a', { class: 'dbtn small ghost cmpprev', href: `#/?do=sammenlign&cm=${lvS === 'kommune' ? 'kom' : 'reg'}&omr=${ST.omr}&valg=${ST.valg}`, onclick: () => log('sammenlign-anden', ST.omr) }, h('span', { class: 'lg' }, lvS === 'kommune' ? 'Sammenlign med en anden kommune' : 'Sammenlign med en anden region'), h('span', { class: 'sh' }, lvS === 'kommune' ? 'Anden kommune' : 'Anden region')) : null;
            /* runde 12: tydelig vej til et andet valg (P03 3:56–4:11: «vil se et andet valg end 26 – hvad gør man så?») */
            const skift = h('button', { type: 'button', class: 'linkbtn skiftvalg', onclick: () => { log('skift-valg', ST.valg); const b = $('#dh1 [data-k="valg"]'); if (b) { b.scrollIntoView({ block: 'nearest' }); b.click(); } } }, 'Skift valg');
            const what = isFA(ST.valg) ? 'Resultatet' : A.hasM ? 'Mandater og stemmer' : 'Stemmer';
            const why = isFA(ST.valg) ? (ELS[ST.valg].question || '') : !A.hasM ? `Ved ${typeWord(ST.valg)} fordeles mandaterne ${typeOf(ST.valg) === 'rv' ? 'i regionerne' : 'for hele landet'}, ikke i ${levelOf(ST.omr) === 'kommune' ? 'den enkelte kommune' : 'den enkelte region'} – derfor ser du stemmerne her.` : '';
            /* sortering sker ved at klikke på kolonneoverskrifterne – én række knapper mindre, så listen kan stå uden scroll */
            left.append(h('div', { class: 'bcapline' }, h('p', { class: 'bcap' }, h('strong', {}, `${what} ved ${lowerFirst(ELNAME[ST.valg])}`), pv ? ` · ændring siden ${yr(pv)}` : '', ' · ', skift), h('span', { class: 'cmpbtns' }, cmpPrev, cmpOther)),
              ...(why ? [h('p', { class: 'bcap why' }, why)] : []),
              ballotBoth(A.rows, ST.sort, A.hasM, !!pv));
          }
          {
            const tabs = h('div', { class: 'seg2', role: 'group', 'aria-label': 'Vis til højre' }, [['kort', 'Kort']].concat(A.hasM ? [['prikker', 'Mandatfordeling']] : [], HAS_CAND(ST.valg) ? [['valgte', 'Kandidater']] : []).map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(sideOf(ST) === v), onclick: () => { ST.side = v; drawAnswer(); } }, t)));
            const host = h('div', { class: 'dview' });
            if (sideOf(ST) === 'valgte' && !A.pending) {
              /* runde 12: også dem, der stillede op uden at blive valgt (P03 13:23–13:26) */
              const kSeg = h('div', { class: 'seg2 ksel2', role: 'group', 'aria-label': 'Hvilke kandidater?' }, [['valgte', 'Valgte'], ['alle', 'Alle opstillede']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(ST.kand === v), onclick: () => { ST.kand = v; log('kandidater', v); setHash(); drawAnswer(); } }, t)));
              host.append(h('div', { class: 'kandhead' }, h('p', { class: 'bcap' }, h('strong', {}, `${ST.kand === 'alle' ? 'Alle opstillede' : 'De valgte'} i ${areaIn(ST.omr)}`), ST.kand === 'alle' ? ' · valgte først' : ' · flest personlige stemmer først'), kSeg), electedList(ST.omr, ST.valg, ST.kand === 'alle'));
            }
            else if (sideOf(ST) === 'prikker' && !A.pending) host.append(h('div', { class: 'dots' }, hemicycle(seatsOf(A), { label: 'Mandatfordeling: ' + A.rows.filter(r => r.m).sort((a, b) => b.m - a.m).map(r => `${r.p} ${r.m}`).join(', ') })));
            else paintMap(host);
            right.append(h('div', { class: 'ctl right' }, tabs), host);
          }
        } else if (ST.do === 'sammenlign') {
          drawCompare(); return;
        } else {
          const ids = ST.omr, rows = exportRows(ids, ST.valg), running = ST.valg === 'kv2025' && LIVE.on && LIVE.n < KOM.length;
          const kg = kredsGeo(ST.valg), pw = isFA(ST.valg) ? 'svar' : 'parti';
          const FC = fileCols(ST.valg, ids, rows), fHead = FC.map(x => x[0]), fRows = rows.map(r => FC.map(x => r[x[1]] == null ? '' : r[x[1]]));
          const scope = ids === 'land' ? 'land' : ids === 'alle-reg' ? 'reg' : ids === 'alle-kom' ? 'kom' : ids === 'alle-ld' ? 'ld' : ids === 'alle-sk' ? 'sk' : ids === 'alle-ok' ? 'ok' : ids.startsWith('region-') ? 'regkom' : 'en';
          const nOk = FV.kredse.length;
          const desc = ids === 'land' ? `én række for hvert ${pw} i hele landet` : ids === 'alle-kom' ? `én række for hvert ${pw} i hver af de 98 kommuner` : ids === 'alle-reg' ? `én række for hvert parti i hver af de ${regsFor(ST.valg).length === 4 ? 'fire' : 'fem'} regioner`
            : scope === 'ld' ? `én række for hvert ${pw} i hver af de 3 landsdele` : scope === 'sk' ? `én række for hvert ${pw} i hver af de 10 storkredse` : scope === 'ok' ? `én række for hvert parti i hver af de ${nOk} opstillingskredse`
            : scope === 'regkom' ? `én række for hvert parti i hver af de ${H.getArea(ids).kommuner.length} kommuner i ${areaIn(ids)}` : 'én række for hvert parti i ' + areaIn(ids);
          const stage = hentStage; /* 0: kun valget · 1: + hvilke tal · 2: + format, knap og forhåndsvisning (Kristian: «meget tal på én gang») */
          setLede(stage === 0 ? 'Vælg først, hvilket valg du vil hente tal fra.' : stage === 1 ? `Vælg nu, hvilke tal fra ${lowerFirst(ELNAME[ST.valg])} du vil have.` : `Du får én fil med ${fmtN(rows.length)} rækker: ${desc}.`);
          const refocus = sel => requestAnimationFrame(() => { const f = answer.querySelector(sel); if (f) f.focus(); });
          const opt = (k, t, sub, on, pressed) => sub === '' ? h('button', { type: 'button', 'data-opt': k, 'aria-pressed': String(pressed), onclick: () => { if (!['excel', 'csv'].includes(k)) hentStage = 2; on(); refocus(`[data-opt="${k}"]`); } }, t) : h('button', { type: 'button', class: 'opt', 'data-opt': k, 'aria-pressed': String(pressed), onclick: () => { if (!['excel', 'csv'].includes(k)) hentStage = 2; on(); refocus(`[data-opt="${k}"]`); } }, h('strong', {}, t), h('small', {}, sub));
          const firstReg = regsFor(ST.valg).find(r => r.id === regFor('region-hovedstaden', ST.valg)) || REG[0];
          const fvM = ST.valg === 'fv' ? ', med kreds- og tillægsmandater' : '';
          const TAL = kg ? {
            land: `Ét samlet tal pr. ${pw}${fvM}.`, ld: `Ét tal pr. ${pw} pr. landsdel${fvM}.`, sk: `Ét tal pr. ${pw} pr. storkreds${fvM}.`,
            ok: 'Ét tal pr. parti i hver af de 92 opstillingskredse. Hvor en kommune er delt mellem flere kredse, er stemmerne i prototypen et skøn.',
            kom: `Stemmerne optalt i hver kommune, med storkreds og landsdel. Kommunen er ikke et valgniveau ved ${typeWord(ST.valg)}, så der er ingen mandater.`,
          } : { land: 'Ét samlet tal pr. parti.', reg: 'Ét tal pr. parti pr. region.', kom: 'Ét tal pr. parti pr. kommune – til statistik.', regkom: 'Ét tal pr. parti pr. kommune i regionen.', en: 'Kun tallene for kommunen. Tryk på feltet, og skriv kommunens navn.' };
          /* runde 11: ved kredsvalg vælges landsdele, storkredse og opstillingskredse i stedet for regioner (P03 15:58–17:38, produktejeren 17:02–18:30) */
          const step1 = kg ? h('div', { class: 'seg2 wrap tal', role: 'group', 'aria-label': 'Hvilke tal?' },
            opt('land', 'Hele landet', '', () => update('omr', { omr: 'land' }), stage > 1 && scope === 'land'),
            opt('ld', '3 landsdele', '', () => update('omr', { omr: 'alle-ld' }), stage > 1 && scope === 'ld'),
            opt('sk', '10 storkredse', '', () => update('omr', { omr: 'alle-sk' }), stage > 1 && scope === 'sk'),
            ST.valg === 'fv' ? opt('ok', '92 opstillingskredse', '', () => update('omr', { omr: 'alle-ok' }), stage > 1 && scope === 'ok') : null,
            opt('kom', '98 kommuner', '', () => update('omr', { omr: 'alle-kom' }), stage > 1 && scope === 'kom'))
          : h('div', { class: 'seg2 wrap tal', role: 'group', 'aria-label': 'Hvilke tal?' },
            opt('land', 'Hele landet', '', () => update('omr', { omr: 'land' }), stage > 1 && scope === 'land'),
            opt('reg', regsFor(ST.valg).length + ' regioner', '', () => update('omr', { omr: 'alle-reg' }), stage > 1 && scope === 'reg'),
            opt('kom', '98 kommuner', '', () => update('omr', { omr: 'alle-kom' }), stage > 1 && scope === 'kom'),
            opt('regkom', 'Kommunerne i en region', '', () => update('omr', { omr: scope === 'regkom' ? ids : firstReg.id }), stage > 1 && scope === 'regkom'),
            opt('en', 'Én kommune', '', () => update('omr', { omr: scope === 'en' ? ids : (loadFoc() || 'horsholm') }), stage > 1 && scope === 'en'));
          let sub1 = null;
          if (stage > 1 && (scope === 'regkom' || scope === 'en')) {
            const items = scope === 'regkom' ? regsFor(ST.valg).map(r => [r.id, r.name]) : komSorted.map(k => [k.id, k.name]);
            /* runde 10: kommunen vælges i et felt med søgning (98 kommuner er for mange at scrolle i); regionen er stadig en almindelig liste */
            let sel;
            if (scope === 'en') { sel = slot('Kommune', [{ items }], ids, v => { update('omr', { omr: v }); refocus('#hsel'); }, 'hk'); sel.id = 'hsel'; sel.classList.add('dsel', 'ksel'); }
            else { sel = h('select', { class: 'dsel', id: 'hsel' }, items.map(([v, t]) => { const o = h('option', { value: v }, t); if (v === ids) o.selected = true; return o; })); sel.addEventListener('change', () => { update('omr', { omr: sel.value }); refocus('#hsel'); }); }
            sub1 = h('div', { class: 'subpick' }, h('label', { for: 'hsel' }, scope === 'regkom' ? 'Region' : 'Kommune'), sel);
          }
          const tNow = typeOf(ST.valg);
          const step2 = h('div', { class: 'vsteps' },
            h('div', { class: 'seg2 wrap', role: 'group', 'aria-label': 'Type valg' }, TYPE_ORDER.map(t => h('button', { type: 'button', 'data-opt': 't-' + t, 'aria-pressed': String(tNow === t), onclick: () => { update('valg', { valg: tNow === t ? ST.valg : elsOfType(t)[0] }); refocus(`[data-opt="t-${t}"]`); } }, TYPES[t].name))),
            h('div', { class: 'seg2 wrap', role: 'group', 'aria-label': TYPES[tNow].name + ': hvilket år?' }, elsOfType(tNow).map(v => h('button', { type: 'button', 'data-opt': 'v-' + v, 'aria-pressed': String(stage > 0 && ST.valg === v), 'aria-label': ELNAME[v], onclick: () => { hentStage = Math.max(hentStage, 1); update('valg', { valg: v }); refocus(`[data-opt="v-${v}"]`); } }, String(yr(v))))));
          const step3 = h('div', { class: 'seg2', role: 'group', 'aria-label': 'Hvilket format?' },
            opt('excel', 'Excel', '', () => update('fmt', { fmt: 'excel' }), ST.fmt === 'excel'),
            opt('csv', 'CSV', '', () => update('fmt', { fmt: 'csv' }), ST.fmt === 'csv'));
          const fmtHint = ST.fmt === 'excel' ? 'Regneark (.xlsx) med overblik, filtre og en tabel pr. område. Tal fra Danmarks Statistik.' : 'Til R, Python eller SPSS. Tal fra Danmarks Statistik.';
          const stepEl = (n, t, ...kids) => h('section', { class: 'hstep' }, h('h3', {}, h('span', { class: 'hn', 'aria-hidden': 'true' }, String(n)), t), ...kids);
          const pvName = ELS[ST.valg].prev ? ELNAME[ELS[ST.valg].prev] : null;
          const fileNotes = [`Fanen «Data» har ${desc}. Brug filtrene i første række til at vælge fx ${pw === 'svar' ? 'et svar' : 'et parti'} eller et område.`,
            '«Andel (%)» er andelen af de gyldige stemmer i området.']
            .concat(fHead.includes('Ændring i andel (procentpoint)') && pvName ? [`Ændringerne er målt i forhold til ${pvName}.`] : [])
            .concat(fHead.includes('Heraf kredsmandater') ? ['Kredsmandaterne fordeles i storkredsene. Tillægsmandaterne udjævner, så partiernes mandater passer med stemmerne på landsplan.'] : [])
            .concat(kg && scope === 'kom' ? [`Kommunen er ikke et valgniveau ved ${typeWord(ST.valg)}. Stemmerne opgøres i landsdele, storkredse og opstillingskredse, og kolonnerne Landsdel og Storkreds viser, hvor kommunen hører til.`] : [])
            .concat(scope === 'ok' ? ['Opstillingskredsene er de 92 rigtige. Hvor en kommune er delt mellem flere kredse (fx København, Aarhus og Aalborg), er stemmerne i prototypen et skøn ud fra kommunens officielle tal.'] : [])
            .concat(['Prototype til bachelorprojekt – ikke den officielle Valg.dk.']);
          const btn = h('button', { class: 'dbtn hbtn', type: 'button', disabled: running ? '' : null, onclick: () => {
            if (ST.fmt === 'excel') {
              const fil = `valg-${ids}-${ST.valg}.xlsx`, a = h('a', { href: URL.createObjectURL(hentWorkbook(fHead, fRows, `${ELNAME[ST.valg]}: ${desc}`, fileNotes, ELNAME[ST.valg], desc)), download: fil });
              document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); log('export', fil);
            } else download(`valg-${ids}-${ST.valg}.csv`, csv(fHead, fRows, { sep: ',', dec: '.' }));
            say.textContent = 'Filen er hentet.'; btn.classList.add('done'); btn.querySelector('.bl').textContent = 'Filen er hentet'; log('hent', ids + ' ' + ST.valg);
            /* runde 12: en vej videre, hvis filen ikke åbner (demoen 1.12, 1:49–2:16) */
            if (ST.fmt === 'excel' && !answer.querySelector('.hfail')) btn.parentNode.after(h('p', { class: 'hhint hfail' }, 'Filen hedder ', h('code', {}, `valg-${ids}-${ST.valg}.xlsx`), ' og ligger i din mappe med overførsler. Åbner den ikke? ', h('button', { type: 'button', class: 'linkbtn skiftvalg', onclick: () => update('fmt', { fmt: 'csv' }) }, 'Hent den som CSV i stedet'), '.'));
          } }, h('span', { class: 'bl' }, `Hent ${ST.fmt === 'excel' ? 'Excel-filen' : 'CSV-filen'}`), h('span', { class: 'bs' }, `${fmtN(rows.length)} rækker · ${fHead.length} kolonner`));
          const why1 = kg ? `${TYPES[typeOf(ST.valg)].name} opgøres i landsdele, storkredse og opstillingskredse – ikke i regioner.` : 'Vælg, hvor detaljeret filen skal være.';
          left.append(h('div', { class: 'hent2' }, stepEl(1, 'Hvilket valg?', step2, stage === 0 ? h('p', { class: 'hhint' }, 'Vælg type og derefter år.') : null),
            stage > 0 ? stepEl(2, 'Hvilke tal?', step1, h('div', { class: 'hrow' }, sub1, h('p', { class: 'hhint' }, stage > 1 ? TAL[scope] : why1))) : null,
            stage > 1 ? stepEl(3, 'Hvilket format?', h('div', { class: 'hrow' }, step3, btn, h('span', { class: 'hhint' }, fmtHint))) : null,
            stage > 1 && running ? h('p', { class: 'warn-note' }, 'Optællingen kører (simulation). Hent først filen, når den er afsluttet, så den ikke indeholder halve tal.') : null));
          /* det nye trin glider stille frem, så man ser, hvad der kom til */
          if (stage > shownStage && !RM) { const st = left.querySelectorAll('.hstep, .hgo'); [...st].slice(stage === 1 ? 1 : 2).forEach(x => x.classList.add('reveal')); }
          shownStage = stage;
          if (stage < 2) {
            right.append(h('div', { class: 'preview pv-wait' }, h('p', { class: 'pv-h' }, h('strong', {}, 'Sådan ser filen ud')),
              h('div', { class: 'pv-empty' }, h('span', {}, stage === 0 ? 'Når du har valgt valg og tal, ser du her, hvad filen kommer til at indeholde.' : 'Vælg, hvilke tal du vil have, så ser du filen her.'))));
            answer.append(lede, grid, strip(A)); return;
          }
          /* forhåndsvisning: kun de kolonner, der skal læses, ingen vandret scroll, og et samlet overblik øverst */
          const areas = [...new Set(rows.map(r => r[0]))];
          const sumV = rows.reduce((t, r) => t + r[4], 0), sumM = rows.reduce((t, r) => t + (+r[6] || 0), 0), noM = rows.every(r => r[6] === '');
          const chg = v => v === '' || v == null ? '' : (v > 0 ? '+' : v < 0 ? '−' : '±') + fmtN(Math.abs(v));
          const tot = h('div', { class: 'pv-tot' },
            h('div', {}, h('b', {}, fmtN(rows.length)), h('span', {}, 'rækker i filen')),
            h('div', {}, h('b', {}, fmtN(areas.length)), h('span', {}, areas.length === 1 ? 'område' : 'områder')),
            h('div', {}, h('b', {}, fmtN(sumV)), h('span', {}, 'stemmer i alt')),
            noM ? h('div', {}, h('b', {}, '–'), h('span', {}, 'ingen mandater her')) : h('div', {}, h('b', {}, fmtN(sumM)), h('span', {}, 'mandater i alt')));
          let table, cap;
          if (areas.length === 1) {
            cap = `Alle ${fmtN(rows.length)} partier i ${rows[0] ? rows[0][0] : ''}`;
            table = h('table', { class: 'pv pv2 one' },
              h('thead', {}, h('tr', {}, ['Parti', 'Stemmer', 'Andel', 'Mandater', 'Ændring'].map((t, i) => h('th', { scope: 'col', class: i ? 'num' : '' }, t)))),
              h('tbody', {}, rows.map(r => h('tr', {}, h('td', { class: 'pv-p' }, letter(r[2], 'sm'), h('span', {}, r[3])), h('td', { class: 'num' }, fmtN(r[4])), h('td', { class: 'num' }, fmtP(r[5], 1)), h('td', { class: 'num' }, h('b', {}, r[6] === '' ? '–' : String(r[6]))), h('td', { class: 'num pv-d' + (r[7] > 0 ? ' up' : r[7] < 0 ? ' dn' : '') }, chg(r[7]))))),
              h('tfoot', {}, h('tr', {}, h('th', { scope: 'row' }, 'I alt'), h('td', { class: 'num' }, fmtN(sumV)), h('td', { class: 'num' }, '100 %'), h('td', { class: 'num' }, h('b', {}, noM ? '–' : String(sumM))), h('td', {}, ''))));
          } else {
            const perAll = areas.map(a => { const l = rows.filter(r => r[0] === a), b = l.slice().sort((x, y) => (+y[6] || 0) - (+x[6] || 0) || y[4] - x[4])[0]; return { a, n: l.length, v: l.reduce((t, r) => t + r[4], 0), m: l.reduce((t, r) => t + (+r[6] || 0), 0), big: b }; });
            const per = perAll, rest = 0;
            cap = `Overblik over de ${fmtN(areas.length)} områder – filen har én række pr. parti i hvert område`;
            table = h('table', { class: 'pv pv2' },
              h('thead', {}, h('tr', {}, ['Område', 'Største parti', 'Stemmer', 'Mandater'].map((t, i) => h('th', { scope: 'col', class: i > 1 ? 'num' : '' }, t)))),
              h('tbody', {}, per.map(x => h('tr', {}, h('td', {}, x.a), h('td', { class: 'pv-p' }, x.big ? letter(x.big[2], 'sm') : null, h('span', {}, x.big ? (noM ? fmtP(x.big[5]) : `${x.big[6]} af ${x.m}`) : '')), h('td', { class: 'num' }, fmtN(x.v)), h('td', { class: 'num' }, h('b', {}, noM ? '–' : String(x.m))))), rest > 0 ? h('tr', { class: 'pv-more' }, h('td', { colspan: '4' }, `… og ${fmtN(rest)} ${rest === 1 ? 'område' : 'områder'} mere i filen`)) : null),
              h('tfoot', {}, h('tr', {}, h('th', { scope: 'row' }, 'I alt'), h('td', {}, ''), h('td', { class: 'num' }, fmtN(sumV)), h('td', { class: 'num' }, h('b', {}, noM ? '–' : String(sumM))))));
          }
          right.append(h('div', { class: 'preview' }, h('p', { class: 'pv-h' }, h('strong', {}, 'Sådan ser filen ud'), ' · ' + cap),
            tot,
            h('div', { class: 'pv-box', tabindex: '0', role: 'region', 'aria-label': 'Forhåndsvisning af filen – kan scrolles' }, table),
            h('p', { class: 'pv-n' }, `Filen har ${fHead.length} kolonner: ${fHead.join(', ')}.` + (fHead.some(t => /^Ændring/.test(t)) ? ' Ændring er målt i forhold til forrige valg af samme type.' : ''))));
        }
        answer.append(lede, grid, strip(A));
        requestAnimationFrame(fitBallot);
      }
      /* ---- Sammenlign (runde 10): trin til venstre, svar til højre ----
         Bygger på pilottesten med P01: «for mange ting på én gang» → ét spørgsmål ad gangen som i Hent data,
         «hvilket år er jeg i?» → valget står som mærke øverst i svaret, og Ishøj mod Ishøj → «Udvikling over tid». */
      const CKEY = ['#0F1E3A', '#9AA3AF', '#C9A227'];
      let cmpOpen = false; /* mobil: trinene er foldet sammen bag «Ret» */
      function cmpCols() {
        return ST.cm === 'tid' ? [{ id: ST.omr, valg: ST.valg, label: String(yr(ST.valg)) }, { id: ST.omr, valg: ST.valg2, label: String(yr(ST.valg2)) }]
          : [ST.omr, ST.omr2, ST.omr3].filter(Boolean).map(id => ({ id, valg: ST.valg, label: areaName(id) }));
      }
      /* runde 10 (efter T2): «Hent sammenligningen (Excel)» giver et rigtigt regneark i stedet for CSV.
         Fane 1 «Sammenligning» er bygget til at læse: titel, de to områder side om side, forskel, i alt, fakta om valget og en kort læsevejledning.
         Fane 2 «Data» har de samme tal i lang form (én række pr. parti og område) til filtre og pivottabeller. */
      function cmpWorkbook() {
        const cols = cmpCols(), tid = ST.cm === 'tid', R = cols.map(c => resultOf(c.id, c.valg));
        const hasM = R.every(r => r.hasM !== false) && R.some(r => r.seats > 0), hasV = R.every(r => r.rows.every(x => x.votes != null));
        const [A, B] = cols, nA = A.label, nB = B.label;
        const title = tid ? `${ELNAME[ST.valg].replace(/ \d{4}$/, '')} i ${areaIn(ST.omr)}: ${nA} mod ${nB}` : `${ELNAME[ST.valg]}: ${nA} og ${nB}`;
        const by = R.map(r => Object.fromEntries(r.rows.map(x => [x.p, x])));
        const ps = [...new Set(R.flatMap(r => r.rows.map(x => x.p)))].sort((p, q) => {
          const k = (i, x, f) => (by[i][x] || {})[f] || 0; /* efter første kolonne (fx Hørsholm eller det nyeste år), så rækkefølgen er til at følge */
          return k(0, q, 'm') - k(0, p, 'm') || k(0, q, 'votes') - k(0, p, 'votes') || k(1, q, 'm') - k(1, p, 'm') || k(1, q, 'votes') - k(1, p, 'votes') || p.localeCompare(q, 'da'); });
        const per = hasM && hasV ? ['m', 'votes', 'share'] : hasM ? ['m'] : ['votes', 'share'];
        const LBL = { m: 'Mandater', votes: 'Stemmer', share: 'Andel af stemmerne (%)' }, STY = { m: 'seat', votes: 'int', share: 'pct' }, TOT = { m: 'tSeat', votes: 'tInt', share: 'tPct' };
        const dif = (hasM ? [['m', 'Mandater', 'dint']] : []).concat(hasV ? [['share', 'Andel (procentpoint)', 'dpct']] : []);
        const W = 2 + per.length * 2 + dif.length, C = XLSX.col;
        const rows = [], merges = [], blank = () => rows.push([]);
        const line = (v, s) => { rows.push([{ v, s }]); merges.push(`A${rows.length}:${C(W - 1)}${rows.length}`); };
        line(title, 'title');
        line(tid ? `Samme sted ved to valg: ${nA} til venstre, ${nB} til højre, og hvor meget det har ændret sig.` : `De to ${A.id.startsWith('region-') ? 'regioner' : 'kommuner'} side om side ved samme valg, og forskellen mellem dem.`, 'text');
        line(`Endeligt resultat. Kilde: Danmarks Statistik. Hentet fra Valg.dk (prototype) ${new Date().toLocaleDateString('da-DK')}.`, 'note');
        blank();
        const g = [{ v: '', s: 'group' }, { v: '', s: 'group' }]; let ci = 2;
        [nA, nB].forEach(n => { g.push({ v: n, s: 'group' }); for (let i = 1; i < per.length; i++) g.push({ v: '', s: 'group' }); merges.push(`${C(ci)}${rows.length + 1}:${C(ci + per.length - 1)}${rows.length + 1}`); ci += per.length; });
        if (dif.length) { g.push({ v: tid ? `Ændring (${nA} − ${nB})` : `Forskel (${nA} − ${nB})`, s: 'group' }); for (let i = 1; i < dif.length; i++) g.push({ v: '', s: 'group' }); if (dif.length > 1) merges.push(`${C(ci)}${rows.length + 1}:${C(ci + dif.length - 1)}${rows.length + 1}`); }
        rows.push(g);
        const fa = isFA(ST.valg);
        rows.push([{ v: fa ? 'Svar' : 'Parti', s: 'head' }, { v: fa ? '' : 'Partinavn', s: 'headl' }].concat(per.map(k => ({ v: LBL[k], s: 'head' })), per.map(k => ({ v: LBL[k], s: 'head' })), dif.map(d => ({ v: d[1], s: 'head' }))));
        const headRow = rows.length;
        ps.forEach(p => {
          const a = by[0][p], b = by[1][p], val = (x, k) => x ? (k === 'share' ? +x.share.toFixed(4) : x[k]) : (k === 'm' ? 0 : '');
          rows.push([{ v: p, fill: D.parties[p].color }, PN(p)].concat(per.map(k => ({ v: val(a, k), s: STY[k] })), per.map(k => ({ v: val(b, k), s: STY[k] })),
            dif.map(([k, , s]) => ({ v: k === 'm' ? ((a || {}).m || 0) - ((b || {}).m || 0) : +(((a || {}).share || 0) - ((b || {}).share || 0)).toFixed(1), s }))));
        });
        const sum = (r, k) => k === 'm' ? r.seats : k === 'votes' ? r.rows.reduce((t, x) => t + (x.votes || 0), 0) : 100;
        rows.push([{ v: 'I alt', s: 'tText' }, { v: '', s: 'tBlank' }].concat(per.map(k => ({ v: sum(R[0], k), s: TOT[k] })), per.map(k => ({ v: sum(R[1], k), s: TOT[k] })), dif.map(([k]) => k === 'm' ? { v: R[0].seats - R[1].seats, s: 'tDint' } : { v: '', s: 'tBlank' })));
        /* fakta om valget – kun hvor tallene findes (ikke for storkredse) */
        if (R.every(r => r.R && r.R.electorate)) {
          blank(); rows.push([{ v: 'Om valget', s: 'section' }]);
          const at = k => 2 + per.indexOf(k), fA = at(per.includes('votes') ? 'votes' : per[0]), fB = fA + per.length;
          [['Stemmeberettigede', r => r.R.electorate, 'int'], ['Afgivne stemmer', r => r.R.cast, 'int'], ['Gyldige stemmer', r => r.R.valid, 'int'], ['Valgdeltagelse (%)', r => +(r.R.cast / r.R.electorate * 100).toFixed(1), 'pct']].forEach(([t, f, s]) => {
            const row = [{ v: t, s: 'text' }]; row[fA] = { v: f(R[0]), s }; row[fB] = { v: f(R[1]), s }; rows.push(row); merges.push(`A${rows.length}:B${rows.length}`);
          });
        }
        blank(); rows.push([{ v: 'Sådan læser du arket', s: 'section' }]);
        const notes = [fa ? `Svarene står efter flest stemmer i ${nA}.` : `Partierne står efter flest ${hasM ? 'mandater' : 'stemmer'} i ${nA}. Bogstavet i første kolonne er partiets listebogstav.`]
          .concat(hasV ? ['«Andel af stemmerne» er partiets andel af de gyldige stemmer.'] : [])
          .concat(dif.length ? [tid ? `«Ændring» er ${nA} minus ${nB}. Et plustal betyder, at partiet gik frem.` : `«Forskel» er ${nA} minus ${nB}. Et plustal betyder, at partiet står stærkere i ${nA}.`] : [])
          .concat(ps.includes('L') ? ['«Øvrige lister» er lokallister og andre lister lagt sammen.'] : [])
          .concat(hasV && !fa ? ['En tom celle betyder, at partiet ikke stillede op dér.'] : [])
          .concat(['Fanen «Data» har de samme tal i lang form (én række pr. parti og område), klar til filtre og pivottabeller.']);
        notes.forEach(t => line(t, 'note'));
        const w1 = [8, 30].concat(Array(per.length * 2).fill(0).map((_, i) => per[i % per.length] === 'share' ? 13 : 11), dif.map(() => dif.length === 1 ? 26 : 15));
        const sheet1 = { name: 'Sammenligning', widths: w1, rows, merges, freeze: headRow, grid: false, tabSelected: true, heights: { 0: 24, [headRow - 2]: dif.length && (tid ? 'Ændring' : 'Forskel').length + nA.length + nB.length + 6 > dif.length * 15 ? 32 : 20, [headRow - 1]: 32 } };
        /* fane 2: lang form */
        const dHead = ['Valg'].concat(HEAD), dRows = cols.flatMap(c => exportRows(c.id, c.valg, true).map(r => [ELNAME[c.valg]].concat(r)));
        const sheet2 = XLSX.table('Data', dHead, dRows, null, { tname: 'Valgdata' }); /* runde 14: Excel-tabel med filtre og striber */
        return XLSX.blob([sheet1, sheet2]);
      }
      function cmpDesc() {
        const c = cmpCols();
        return ST.cm === 'tid' ? `${areaIn(ST.omr)} ved ${lowerFirst(ELNAME[ST.valg])} mod ${yr(ST.valg2)}` : `${c.map(x => x.label).join(', ').replace(/, ([^,]*)$/, ' og $1')} ved ${lowerFirst(ELNAME[ST.valg])}`;
      }
      /* søgning: passer området til måden, man sammenligner på, kommer det med; ellers skiftes måde */
      function cmpPickArea(id) {
        const lv = levelOf(id), cm = ST.cm;
        if (cm === 'tid') return update('omr', { omr: id });
        if ((cm === 'kom' && lv === 'kommune') || (cm === 'reg' && lv === 'region')) {
          const L = [ST.omr, ST.omr2, ST.omr3].filter(Boolean); if (L.includes(id)) return;
          L[1] = id; /* altid to: den nye erstatter den anden */
          return update('omr2', { omr: L[0], omr2: L[1] });
        }
        update('cm', { cm: lv === 'kommune' ? 'kom' : lv === 'region' ? 'reg' : 'tid', omr: id, omr2: null, omr3: null });
      }
      function drawCompare() {
        const cols = cmpCols(), R = cols.map(c => resultOf(c.id, c.valg));
        const sortSeg = () => h('div', { class: 'seg2', role: 'group', 'aria-label': 'Sortér partierne' }, [['size', 'Størst først'], ['alpha', 'A–Å']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(ST.sort === v), onclick: () => { ST.sort = v; drawAnswer(); } }, t)));
        const refocus = sel => requestAnimationFrame(() => { const f = answer.querySelector(sel); if (f) f.focus(); });
        const stepEl = (n, t, ...kids) => h('section', { class: 'hstep' }, h('h3', {}, h('span', { class: 'hn', 'aria-hidden': 'true' }, String(n)), t), ...kids);
        const tNow = typeOf(ST.valg);
        /* trin 1: valget (samme knapper som i Hent data) */
        const s1 = h('div', { class: 'vsteps' },
          h('div', { class: 'seg2 wrap', role: 'group', 'aria-label': 'Type valg' }, TYPE_ORDER.map(t => h('button', { type: 'button', 'data-opt': 'ct-' + t, 'aria-pressed': String(tNow === t), onclick: () => { update('valg', { valg: tNow === t ? ST.valg : elsOfType(t)[0] }); refocus(`[data-opt="ct-${t}"]`); } }, TYPES[t].name))),
          h('div', { class: 'seg2 wrap', role: 'group', 'aria-label': TYPES[tNow].name + ': hvilket år?' }, elsOfType(tNow).map(v => h('button', { type: 'button', 'data-opt': 'cv-' + v, 'aria-pressed': String(ST.valg === v), 'aria-label': ELNAME[v], onclick: () => { update('valg', { valg: v }); refocus(`[data-opt="cv-${v}"]`); } }, String(yr(v))))));
        /* trin 2: hvad vil du sammenligne? */
        const MODES = [['kom', 'To kommuner', 'Side om side ved samme valg', 'M4 20V9l5-4 5 4v11M14 20V12h6v8M2 20h20'], ['reg', 'To regioner', 'Side om side ved samme valg', 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14'], ['tid', 'Udvikling over tid', 'Samme sted ved et tidligere valg', 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2']];
        const s2 = h('div', { class: 'copts', role: 'group', 'aria-label': 'Hvad vil du sammenligne?' }, MODES.map(([k, t, sub, ic]) => {
          const b = h('button', { type: 'button', class: 'copt', 'data-opt': 'cm-' + k, 'aria-pressed': String(ST.cm === k), onclick: () => { if (ST.cm !== k) { update('cm', { cm: k }); } refocus(`[data-opt="cm-${k}"]`); } }, h('span', { class: 'ci', 'aria-hidden': 'true' }), h('span', { class: 'ct' }, h('b', {}, t), h('small', {}, sub)), h('span', { class: 'cs', 'aria-hidden': 'true' }, { kom: 'To kommuner', reg: 'To regioner', tid: 'Over tid' }[k]));
          b.querySelector('.ci').innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ic}"/></svg>`;
          return b;
        }));
        /* trin 3: hvilke områder – eller hvor og mod hvilket valg */
        let s3, s3t;
        if (ST.cm === 'tid') {
          s3t = 'Hvor, og mod hvilket valg?';
          const where = slot('Område', areaGroups(ST.valg, 'sammenlign'), ST.omr, v => { update('omr', { omr: v }); refocus('[data-k="cwhere"]'); }, 'cwhere'); where.classList.add('cchip'); { const t = where.querySelector('.sl-t'); if (t) t.textContent = areaName(ST.omr); }
          const older = elsOfType(tNow).filter(v => yr(v) < yr(ST.valg));
          /* runde 10: «mod hvilket år» er et felt ved siden af stedet (samme form som «To kommuner»), så panelet ikke skal scrolle */
          const mod = slot('Mod hvilket tidligere valg', [{ items: older.map(v => [v, String(yr(v))]) }], ST.valg2, v => { update('valg2', { valg2: v }); refocus('[data-k="cvalg2"]'); }, 'cvalg2'); mod.classList.add('cchip');
          s3 = h('div', { class: 'cpick' }, h('div', { class: 'crow' }, where, h('span', { class: 'cmod' }, 'mod'), mod),
            h('p', { class: 'hhint' }, `Kun tidligere ${typeWord(ST.valg)}${isFA(ST.valg) ? 'er' : ''}.`));
        } else {
          const kom = ST.cm === 'kom', L = [ST.omr, ST.omr2, ST.omr3].filter(Boolean);
          s3t = kom ? 'Hvilke to kommuner?' : 'Hvilke to regioner?';
          const pool = kom ? komSorted.map(k => [k.id, k.name]) : regsFor(ST.valg).map(r => [r.id, r.name]);
          const setAt = (i, v) => { const M = L.slice(); const j = M.indexOf(v); if (j >= 0) M[j] = M[i]; M[i] = v; update('omr2', { omr: M[0], omr2: M[1] }); };
          const chips = L.map((id, i) => {
            const b = slot(`${kom ? 'Kommune' : 'Region'} ${i + 1}`, [{ items: pool }], id, v => { setAt(i, v); refocus(`[data-k="ca${i}"]`); }, 'ca' + i); b.classList.add('cchip'); b.insertAdjacentHTML('afterbegin', `<span class="ck" style="background:${CKEY[i]}" aria-hidden="true"></span>`);
            const x = L.length > 2 ? h('button', { type: 'button', class: 'cx', 'aria-label': 'Fjern ' + areaName(id), onclick: () => { const M = L.filter(y => y !== id); update('omr3', { omr: M[0], omr2: M[1], omr3: null }); refocus('[data-k="cadd"]'); } }, '×') : null;
            return h('span', { class: 'cchipw' }, b, x);
          });
          let add = null;
          if (L.length < 2) {
            add = slot(kom ? 'Tilføj kommune' : 'Tilføj region', [{ items: pool.filter(([v]) => !L.includes(v)) }], '', v => update('omr3', { omr3: v }), 'cadd'); add.classList.add('cadd');
            const t = add.querySelector('.sl-t'); if (t) t.textContent = kom ? '+ Tilføj kommune' : '+ Tilføj region'; add.setAttribute('aria-label', (kom ? 'Tilføj en kommune' : 'Tilføj en region') + ' (højst tre)');
          }
          s3 = h('div', { class: 'cpick' }, h('div', { class: 'crow' }, chips, add), h('p', { class: 'hhint' }, kom ? 'Tryk på en kommune for at skifte den. Skriv for at søge.' : 'Tryk på en region for at skifte den.'));
        }
        const steps = h('div', { class: 'hent2 csteps', id: 'csteps' }, stepEl(1, 'Hvilket valg?', s1), stepEl(2, 'Hvad vil du sammenligne?', s2), stepEl(3, s3t, s3));
        /* mobil: et resumé med «Ret» i stedet for alle trin */
        const sumBtn = h('button', { type: 'button', class: 'csum', 'aria-expanded': String(cmpOpen), 'aria-controls': 'csteps', onclick: () => { cmpOpen = !cmpOpen; drawAnswer(); refocus('.csum'); } },
          h('span', {}, h('b', {}, ST.cm === 'tid' ? `${areaName(ST.omr)} · ${yr(ST.valg)} mod ${yr(ST.valg2)}` : cols.map(c => c.label).join(', ').replace(/, ([^,]*)$/, ' og $1')), h('small', {}, `${ELNAME[ST.valg]} · ${MODES.find(m => m[0] === ST.cm)[1].toLowerCase()}`)), h('span', { class: 'csr' }, cmpOpen ? 'Luk' : 'Ret'));
        const left = h('div', { class: 'dleft cleft' + (cmpOpen ? ' open' : '') }, sumBtn, steps);
        /* svaret */
        const right = h('div', { class: 'dright cres' });
        const lede = h('p', { class: 'lede', id: 'dh-lede' });
        const ctx = h('p', { class: 'cctx' }, h('span', { class: 'cyr' }, ST.cm === 'tid' ? `${ELNAME[ST.valg]} mod ${yr(ST.valg2)}` : ELNAME[ST.valg]),
          h('span', { class: 'cdate' }, ST.cm === 'tid' ? `Valgdage ${ELS[ST.valg].date} og ${ELS[ST.valg2].date}` : `Valgdag ${dayDate(ST.valg).toLowerCase()}`));
        right.append(ctx, lede);
        if (R.some(r => r.pending)) {
          lede.textContent = 'Et af områderne er ikke optalt endnu. Sammenligningen vises, når alle er talt op.';
          right.append(h('div', { class: 'empty' }, h('strong', {}, 'Optælles stadig'), h('span', {}, 'Vælg et område, der er optalt, eller afslut simulationen.')));
        } else {
          const allM = R.every(r => r.hasM) && !isFA(ST.valg), metric = allM ? ST.cmp : 'stem', key = metric === 'mand' ? 'm' : 'share';
          const val = (r, p) => { const x = r.rows.find(y => y.p === p); return x ? (key === 'm' ? x.m : x.share || 0) : 0; };
          const ps = [...new Set(R.flatMap(r => r.rows.filter(x => (x.m || x.share)).map(x => x.p)))];
          const list = ST.sort === 'alpha' ? ps.sort((a, b) => a.localeCompare(b, 'da')) : ps.sort((a, b) => Math.max(...R.map(r => val(r, b))) - Math.max(...R.map(r => val(r, a))) || val(R[0], b) - val(R[0], a));
          const mx = Math.max(1e-9, ...R.flatMap(r => list.map(p => val(r, p))));
          const show = v => key === 'm' ? String(v) : fmtP(v);
          const two = cols.length === 2, dname = ST.cm === 'tid' ? 'Ændring' : 'Forskel';
          const dfmt = d => key === 'm' ? (d === 0 ? '±0' : sgn(d)) : (Math.abs(d) < 0.05 ? '±0' : sgn1(Math.round(d * 10) / 10) + ' pp');
          /* sætningen øverst */
          const top = r => r.rows.slice().sort((a, b) => (allM ? b.m - a.m : 0) || (b.share || 0) - (a.share || 0))[0];
          const pn = p => PN(p);
          if (ST.cm === 'tid') {
            const t0 = top(R[0]), old = R[1].rows.find(x => x.p === t0.p);
            const d = allM ? t0.m - (old ? old.m : 0) : null;
            const first = allM ? `${pn(t0.p)} fik ${t0.m} af ${R[0].seats} mandater i ${areaIn(ST.omr)} – ${d === 0 ? 'samme antal som' : Math.abs(d) + (Math.abs(d) === 1 ? ' mandat' : ' mandater') + (d > 0 ? ' flere end' : ' færre end')} i ${yr(ST.valg2)}.`
              : `${pn(t0.p)} fik ${fmtP(t0.share)} af stemmerne i ${areaIn(ST.omr)} mod ${fmtP(old ? old.share : 0)} i ${yr(ST.valg2)}.`;
            const tA = R[0].turnout, tB = R[1].turnout;
            const sec = tA && tB ? ` Valgdeltagelsen ${tA > tB + 0.05 ? 'steg' : tA < tB - 0.05 ? 'faldt' : 'var den samme:'} fra ${fmtP(tB)} til ${fmtP(tA)}.` : '';
            lede.append(h('span', {}, first), h('span', { class: 'more' }, sec));
          } else {
            const tops = R.map(top), same = tops.every(t => t.p === tops[0].p), and = a => a.join(', ').replace(/, ([^,]*)$/, ' og $1');
            const num = (t, r) => allM ? `${t.m} af ${r.seats}` : fmtP(t.share);
            lede.append(h('span', {}, same
              ? `${pn(tops[0].p)} er størst begge steder: ${and(R.map((r, i) => `${num(tops[i], r)} i ${cols[i].label}`))}.`
              : and(R.map((r, i) => allM ? `${pn(tops[i].p)} er størst i ${cols[i].label} (${num(tops[i], r)})` : `${pn(tops[i].p)} fik flest stemmer i ${cols[i].label} (${num(tops[i], r)})`)) + '.'));
          }
          /* et lille kort pr. kolonne */
          const heads = h('div', { class: 'cheads', style: `grid-template-columns:repeat(${cols.length},minmax(0,1fr))` }, cols.map((c, i) => h('div', { class: 'chead' }, h('span', { class: 'ck', style: `background:${CKEY[i]}`, 'aria-hidden': 'true' }),
            h('span', {}, h('b', {}, c.label), h('small', {}, [ST.cm === 'tid' ? null : null, R[i].hasM && !isFA(ST.valg) ? `${R[i].seats} mandater` : null, R[i].turnout ? `${fmtP(R[i].turnout)} stemte` : null].filter(Boolean).join(' · '))))));
          const mseg = allM ? h('div', { class: 'seg2', role: 'group', 'aria-label': 'Vis' }, [['mand', 'Mandater'], ['stem', 'Stemmeandel']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(ST.cmp === v), onclick: () => { ST.cmp = v; drawAnswer(); } }, t))) : h('p', { class: 'bcap' }, isFA(ST.valg) ? 'Andel af stemmerne' : `Stemmeandel · mandaterne fordeles ${typeOf(ST.valg) === 'rv' ? 'i regionerne' : 'for hele landet'}`);
          const ctl = h('div', { class: 'ctl' }, mseg, sortSeg());
          const table = h('table', { class: 'ctab' + (two ? ' two' : '') }, h('caption', { class: 'sr-only' }, `${metric === 'mand' ? 'Mandater' : 'Stemmeandel'} pr. parti: ${cmpDesc()}`),
            h('thead', {}, h('tr', {}, h('th', { scope: 'col', class: 'cbx' }, h('span', { class: 'sr-only' }, 'Bogstav')), h('th', { scope: 'col', class: 'cp' }, 'Parti'), cols.map(c => h('th', { scope: 'col', class: 'cv' }, c.label)), two ? h('th', { scope: 'col', class: 'cd' }, dname) : null)),
            h('tbody', {}, list.map(p => { const vs = R.map(r => val(r, p)), d = two ? vs[0] - vs[1] : 0, col = D.parties[p].color;
              return h('tr', {}, h('td', { class: 'cbx' }, letter(p, 'sm')), h('th', { scope: 'row', class: 'cp' }, pn(p)),
                vs.map((v, i) => h('td', { class: 'cv' }, h('span', { class: 'cbar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.max(v ? 2 : 0, v / mx * 100)}%;background-color:${col};opacity:${i ? 0.5 : 1}` })), h('span', { class: 'cn' }, show(v)))),
                two ? h('td', { class: 'cd ' + (Math.abs(d) < (key === 'm' ? 0.5 : 0.05) ? '' : d > 0 ? 'up' : 'dn') }, dfmt(d)) : null); })));
          right.append(heads, ctl, h('div', { class: 'cwrap' }, table));
        }
        const grid = h('div', { class: 'dgrid cmpgrid' }, left, right);
        answer.append(grid, strip(R[0]));
        requestAnimationFrame(() => requestAnimationFrame(fitBallot));
      }

      /* forsiden må ikke scrolle (feedback 17.11): passer listen ikke, bliver rækkerne tættere – først uden søjler, så mindre skrift */
      function fitBallot() {
        /* runde 10: knækker status-linjen under svaret (knapperne ryger ned på en ny linje), bruges knappernes korte tekster */
        answer.querySelectorAll('.bcapline').forEach(b => { b.classList.remove('short'); const c = b.querySelector('.cmpbtns'), t = b.firstElementChild; if (c && t && (c.offsetTop > t.offsetTop + 4 || b.scrollWidth > b.clientWidth + 1)) b.classList.add('short'); });
        answer.querySelectorAll('.dstrip').forEach(s => { s.classList.remove('short', 'shorter'); const a = s.querySelector('.acts'), t = s.firstElementChild, wraps = () => a && t && a !== t && a.offsetTop > t.offsetTop + 4; if (wraps()) s.classList.add('short'); if (wraps()) s.classList.add('shorter'); });
        /* Sammenlign: passer tabellen ikke, bliver rækkerne tættere – først lavere rækker, så mindre skrift (kun desktop) */
        answer.querySelectorAll('.cwrap').forEach(w => { w.classList.remove('tight', 'tighter'); if (matchMedia('(max-width:900px)').matches) return; if (w.scrollHeight > w.clientHeight + 1) w.classList.add('tight'); if (w.scrollHeight > w.clientHeight + 1) w.classList.add('tighter'); });
        answer.querySelectorAll('.ballot.both, .ballot.cmp').forEach(ol => {
          ol.classList.remove('tight', 'tighter');
          if (matchMedia('(max-width:900px)').matches) return;
          if (ol.scrollHeight > ol.clientHeight + 1) ol.classList.add('tight');
          if (ol.scrollHeight > ol.clientHeight + 1) ol.classList.add('tighter');
        });
      }

      /* ---- status og handlinger under svaret ---- */
      function strip(A) {
        const total = KOM.length, running = ST.valg === 'kv2025' && LIVE.on, done = running && LIVE.n >= total;
        const status = h('div', { class: 'status' });
        if (running && !done) {
          status.append(h('span', { class: 'tag live' }, h('i', { class: 'pulse' }), LIVE.paused ? 'Pause' : 'Live (simulation)'), h('span', { class: 'st-t' }, h('strong', {}, `${LIVE.n} af ${total} kommuner`), ` optalt · kl. ${simClock()}`), h('span', { class: 'track', 'aria-hidden': 'true' }, h('i', { style: `width:${LIVE.n / total * 100}%` })));
          const q = Math.floor(LIVE.n / total * 4); if (q > liveSay) { liveSay = q; say.textContent = `${LIVE.n} af ${total} kommuner er optalt.`; }
        } else {
          status.append(h('span', { class: 'tag final' }, done ? 'Simulation slut' : 'Endeligt resultat'),
            h('span', { class: 'st-t' }, ST.do === 'sammenlign' ? '' : `Valgdag ${dayDate(ST.valg).toLowerCase()} · `, h('span', { class: 'src' }, 'Kilde: Danmarks Statistik')));
        }
        const acts = h('div', { class: 'acts' });
        const mk = (t, f, cls) => h('button', { class: 'dbtn small ' + (cls || ''), type: 'button', onclick: f }, t);
        if (ST.valg === 'kv2025' && ST.do !== 'hente') {
          if (!running) acts.append(mk(h('span', {}, h('span', { class: 'lg' }, 'Se valgaftens optælling (simulation)'), h('span', { class: 'sh' }, 'Valgaften (simulation)')), () => { liveSay = 0; live.start(); }, 'ghost'));
          else { if (!done) acts.append(mk(LIVE.paused ? 'Fortsæt' : 'Pause', live.pause, 'ghost'), mk('Spring til slut', live.skip, 'ghost opt')); acts.append(mk('Afslut', live.stop, 'ghost')); }
        }
        if (ST.do === 'sammenlign' && !A.pending) {
          const cols = cmpCols();
          if (cols.every(c => !resultOf(c.id, c.valg).pending)) acts.append(h('button', { class: 'dbtn small', type: 'button', onclick: () => {
            const nm = cols.map(c => ST.cm === 'tid' ? c.valg : c.id).join('-'), fil = `sammenligning-${ST.cm === 'tid' ? ST.omr + '-' : ''}${nm}${ST.cm === 'tid' ? '' : '-' + ST.valg}.xlsx`;
            const a = h('a', { href: URL.createObjectURL(cmpWorkbook()), download: fil }); document.body.append(a); a.click(); a.remove(); log('export', fil); say.textContent = 'Filen med sammenligningen er hentet.'; log('hent', 'sammenligning ' + cmpDesc());
          } }, h('span', {}, h('span', { class: 'lg' }, 'Hent sammenligningen (Excel)'), h('span', { class: 'sh' }, 'Hent (Excel)'))));
        }
        /* runde 12: storskærmen ved kommunens resultat (P03 31:18–31:19: «Jeg skulle lige finde storskærmsknappen») */
        if (ST.do === 'se' && ST.valg === 'kv2025' && byId[ST.omr]) acts.append(h('a', { class: 'dbtn small ghost tvbtn', href: '#/storskaerm?omr=' + ST.omr, onclick: () => log('storskaerm-fra-resultat', ST.omr) }, TVICON(), h('span', { class: 'lg' }, 'Vis på storskærm'), h('span', { class: 'sh' }, 'Storskærm')));
        if (ST.do === 'se' && !A.pending) {
          const to = sk[ST.omr] ? '#/storkreds/' + ST.omr : H.resultHref(ST.omr, ST.valg);
          const nm = ST.omr === 'land' ? 'hele landet' : areaLabel(ST.omr);
          acts.append(h('a', { class: 'dbtn small', href: to }, h('span', { class: 'lg' }, 'Hele resultatet for ' + nm), h('span', { class: 'sh' }, 'Hele resultatet')));
        }
        return h('div', { class: 'dstrip' }, status, acts);
      }

      /* ---- valgte ---- */
      function electedList(id, valg, all) {
        let pool;
        const komOK = new Set(valg === 'fv' && byId[id] ? FV.kredse.filter(k => k.kom.includes(id)).map(k => k.id) : []);
        const regOK = valg === 'fv' && levelOf(id) === 'region' ? new Set(FV.kredse.filter(k => k.kom.some(c => regOfKom(c) === id)).map(k => k.id)) : null;
        if (valg === 'fv') pool = allFV.filter(x => (all || x.elected) && (id === 'land' || x.sk === id || komOK.has(x.kreds) || (regOK && regOK.has(x.kreds))));
        else { const a = H.getArea(id), ids = new Set(a.kommuner.map(k => k.id)); pool = allKV.filter(x => (all || x.elected) && ids.has(x.kom) && (valg !== 'kv2025' || isCounted(x.kom))); }
        pool = pool.sort((a, b) => (all ? b.elected - a.elected : 0) || b.votes - a.votes);
        if (!HAS_CAND(valg)) return h('div', { class: 'empty' }, h('strong', {}, `Ingen kandidatdata for ${ELNAME[valg]}`), h('span', {}, 'Kandidaterne i prototypen hører kun til Kommunalvalg 2025 og Folketingsvalg 2026.'));
        if (!pool.length) return h('div', { class: 'empty' }, h('strong', {}, 'Ingen valgt endnu'), h('span', {}, 'Optællingen er lige begyndt.'));
        const shown = pool.slice(0, all ? 120 : 40);
        return h('div', { class: 'elected' }, h('ol', { class: 'ballot ev' + (all ? ' all' : '') }, shown.map(x => h('li', { class: 'row' + (x.elected ? '' : ' notel') }, letter(x.p),
          h('span', { class: 'mid' }, h('a', { class: 'pn', href: x.href }, x.name), h('span', { class: 'sub' }, (all ? (x.elected ? 'Valgt · ' : 'Ikke valgt · ') : '') + (x.t === 'kv' ? `${x.komName} Kommune · ${PN(x.p)}` : `${x.kredsName} · ${PN(x.p)}`))),
          h('strong', { class: 'val' }, fmtN(x.votes), h('span', { class: 'unit' }, ' stemmer'))))), pool.length > shown.length ? h('p', { class: 'mapnote' }, `Viser de ${shown.length} med flest stemmer af ${fmtN(pool.length)}. Se alle under «Kandidater og kredse».`) : null);
      }

      /* ---- sammensætning ---- */
      const finder = S.searchBox({ placeholder: 'Kommune, kandidat eller parti', id: 'dq', onKommune: id => { finder.inp.value = ''; current.pick(id); } });
      finder.form.classList.add('dfind');
      /* på mobil er headerens faner skjult – her står de i stedet som en fast fanerække */
      const mtabs = h('nav', { class: 'mtabs', 'aria-label': 'Vælg visning' }, [['se', 'Resultater'], ['sammenlign', 'Sammenlign'], ['hente', 'Hent data']].map(([k, t]) => h('a', { href: '#/?do=' + k, 'data-d': k, 'aria-current': ST.do === k ? 'page' : null, onclick: e => { e.preventDefault(); update('do', { do: k }); mtabs.querySelectorAll('a').forEach(a => { if (a.dataset.d === ST.do) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); markNav(); } }, t)));
      el.append(mtabs);
      el.append(h('div', { class: 'dtop' }, h('div', { class: 'dtitle' }, h('h1', { id: 'dh1' }, 'Hvordan gik valget?'), h('div', { class: 'dfind-wrap' }, h('label', { class: 'or', for: 'dq' }, 'eller søg'), finder.form)),
      ), answer, say);
      let fitT = null; window.addEventListener('resize', () => { if (!el.isConnected) return; clearTimeout(fitT); fitT = setTimeout(() => { fitSentence(); fitBallot(); }, 80); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (el.isConnected) { fitSentence(); fitBallot(); } });
      drawSentence(); drawAnswer(); setHash();
      const sub = () => { if (!el.isConnected) { LIVE.subs.delete(sub); return; } drawAnswer(); };
      LIVE.subs.add(sub);
      return el;
    }

    /* ============================ STORSKÆRM ============================ */
    function tvPage(q) {
      document.title = 'Storskærm – valg.dk prototype';
      const wantFoc = (q && q.omr && byId[q.omr]) ? q.omr : (loadFoc() || 'horsholm');
      let kom = byId[wantFoc] ? wantFoc : KOM[0].id;
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      /* runde 11: storskærmen er til valgcaféen i én kommune – derfor kommer kommunen og «Valgt i …» først (produktejeren 19:48–21:30: «hvem bliver valgt ind?»),
         og landsbilledet hedder «alle 98 byråd», så det samlede antal byrådsmandater ikke forveksles med kommunens (P03 30:45–30:52). */
      const SCENES = [
        { id: 'kom', t: () => areaIn(kom), draw: root => { const R = resultOf(kom, 'kv2025'); if (R.pending) root.append(h('p', { class: 'tv-wait' }, areaIn(kom) + ' er ikke optalt endnu …')); else root.append(h('p', { class: 'tv-lede' }, ledeSe(kom, 'kv2025', R)), h('div', { class: 'tv-ballot' }, ballot(R.rows.filter(r => r.m).sort((a, b) => b.m - a.m).slice(0, 8), 'mand', 'size', { big: true }))); } },
        /* runde 12: partibobler med navnene på de valgte i stedet for en liste (produktejeren 21:40–23:41).
           Boblens areal følger partiets mandater, og størrelsen regnes ud fra skærmen, så det virker fra Fanø (15 mandater) til København (55). */
        { id: 'valgte', t: () => 'Valgt i ' + areaIn(kom), draw: root => {
          if (!isCounted(kom)) { root.append(h('p', { class: 'tv-wait' }, areaIn(kom) + ' er ikke optalt endnu …'), h('p', { class: 'tv-lede' }, `Navnene på de valgte vises her, så snart kommunen er optalt (${LIVE.n} af ${KOM.length} kommuner er optalt).`)); return; }
          const R = resultOf(kom, 'kv2025');
          const parties = R.rows.filter(r => r.m > 0).sort((a, b) => b.m - a.m || b.votes - a.votes);
          const names = p => allKV.filter(x => x.elected && x.kom === kom && x.p === p).sort((a, b) => b.votes - a.votes);
          const nSeats = parties.reduce((t, r) => t + r.m, 0);
          const box = h('div', { class: 'tv-bub', role: 'list', 'aria-label': `${nSeats} byrådsmedlemmer fordelt på partier` });
          const bubs = parties.map(r => { const L = names(r.p), c = D.parties[r.p].color, ink = inkOn(c);
            const el = h('div', { class: 'bub', role: 'listitem', style: `--pc:${c};--pt:${ink}`, 'aria-label': `${r.name}: ${r.m} ${r.m === 1 ? 'mandat' : 'mandater'} – ${L.map(x => x.name).join(', ')}` },
              h('div', { class: 'bub-h' }, h('b', {}, D.parties[r.p].answer ? r.p.charAt(0) : r.p), h('span', {}, String(r.m))),
              h('ol', { class: 'bub-n' }, L.map(x => h('li', {}, x.name))));
            return { el, m: r.m, L }; });
          box.append(...bubs.map(b => b.el));
          root.append(h('p', { class: 'tv-lede tv-lede-s' }, h('strong', {}, String(nSeats)), ' byrådsmedlemmer · boblens størrelse viser partiets mandater'), box);
          const layout = () => {
            if (!box.isConnected) return;
            const W = box.clientWidth, Hh = box.clientHeight - 10; if (!W || Hh <= 0) return; /* runde 14: lidt luft, så kanten på nederste række ikke skæres af */
            const gap = 14, dmin = Math.min(178, Hh * .34, (W - 14) * .48), dia = (k, m) => Math.max(dmin, k * Math.sqrt(m)), fits = k => { let x = 0, rowH = 0, y = 0; for (const b of bubs) { const d = dia(k, b.m); if (d > Hh || d > W) return false; if (x && x + d > W) { y += rowH + gap; x = 0; rowH = 0; } x += d + gap; rowH = Math.max(rowH, d); } return y + rowH <= Hh; };
            let lo = 10, hi = 2000; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
            let cap = 30; /* runde 14: en mindre boble får aldrig større skrift end en større boble (før stod «Rune Vium» med kæmpeskrift ved siden af små navne) */
            bubs.forEach(b => {
              const d = dia(lo, b.m), longest = Math.max(4, ...b.L.map(x => x.name.length));
              /* én eller to kolonner – det, der giver den største skrift */
              const f1 = Math.min(d * .72 / (longest * .56), d * .8 / (b.m * 1.18 + 1.9));
              const f2 = Math.min(d * .37 / (longest * .56), d * .74 / (Math.ceil(b.m / 2) * 1.18 + 1.9));
              const two = b.m > 3 && f2 > f1 * 1.1, f = Math.max(11, Math.min(cap, two ? f2 : f1)); cap = f;
              Object.assign(b.el.style, { width: d + 'px', height: d + 'px', fontSize: f.toFixed(1) + 'px' });
              b.el.classList.toggle('two', two);
            });
          };
          requestAnimationFrame(layout);
          if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (!box.isConnected) { ro.disconnect(); return; } layout(); }); ro.observe(box); }
        } },
        { id: 'kort', t: 'Største parti i hver kommune', draw: root => { const svg = GEO.renderMap({ valg: 'kv2025', metric: 'party', counted: isCounted, onSelect: () => {}, onRegion: () => {} }); root.append(h('div', { class: 'tv-map' }, svg), h('div', { class: 'tv-legend' }, legendKey())); } },
        { id: 'mand', t: 'Mandater i alle 98 byråd', draw: root => { const R = resultOf('land', 'kv2025'); root.append(sceneHead(R, 'byrådsmandater i alle 98 kommuner'), h('div', { class: 'tv-ballot' }, ballot(R.rows.filter(r => r.m).sort((a, b) => b.m - a.m).slice(0, 8), 'mand', 'size', { big: true }))); } },
      ];
      function legendKey() { const cnt = {}; KOM.forEach(k => { if (isCounted(k.id)) { const p = H.biggest(k, 'kv2025'); cnt[p] = (cnt[p] || 0) + 1; } }); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 6).map(p => h('span', { class: 'lg-i' }, letter(p, 'sm'), h('b', {}, String(cnt[p])), h('small', {}, cnt[p] === 1 ? 'kommune' : 'kommuner'))); }
      function sceneHead(R, unit) { return h('p', { class: 'tv-lede' }, h('strong', {}, fmtN(R.seats)), ' ' + unit + (LIVE.on && LIVE.n < KOM.length ? ' fordelt indtil nu' : ' fordelt')); }
      let idx = 0, paused = reduce, t0 = Date.now(); const DUR = 12000;
      const stage = h('div', { class: 'tv-stage', 'aria-live': 'off' }), title = h('h1', { class: 'tv-title' }), dots = h('div', { class: 'tv-dots', role: 'group', 'aria-label': 'Vælg billede' });
      const stat = h('span', { class: 'tv-stat' }), clock = h('span', { class: 'tv-clock' }), bar = h('i', {});
      function draw() {
        const sc = SCENES[idx]; title.textContent = typeof sc.t === 'function' ? sc.t() : sc.t; stage.innerHTML = ''; stage.className = 'tv-stage sc-' + sc.id; sc.draw(stage);
        dots.innerHTML = ''; SCENES.forEach((s, i) => dots.append(h('button', { type: 'button', 'aria-pressed': String(i === idx), 'aria-label': typeof s.t === 'function' ? s.t() : s.t, onclick: () => go(i) })));
        stat.textContent = LIVE.on ? (LIVE.n >= KOM.length ? 'Simulation slut' : `LIVE (simulation) · ${LIVE.n}/${KOM.length} kommuner`) : 'Endeligt resultat · Danmarks Statistik';
        clock.textContent = LIVE.on ? 'kl. ' + simClock() : '';
      }
      const go = i => { idx = (i + SCENES.length) % SCENES.length; t0 = Date.now(); draw(); };
      const ppBtn = h('button', { class: 'dbtn small ghost', type: 'button', onclick: () => { paused = !paused; t0 = Date.now(); ppBtn.textContent = paused ? 'Fortsæt visning' : 'Sæt visningen på pause'; } }, paused ? 'Fortsæt visning' : 'Sæt visningen på pause');
      const liveBtn = h('button', { class: 'dbtn small ghost', type: 'button', onclick: () => { if (!LIVE.on) live.start(); else live.stop(); } }, 'Start/stop optælling (simulation)');
      const fsBtn = h('button', { class: 'dbtn small ghost', type: 'button', onclick: () => { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen(); } }, 'Fuld skærm');
      const komSel = h('select', { id: 'tvkom', class: 'tv-sel' }, komSorted.map(k => { const o = h('option', { value: k.id }, k.name); if (k.id === kom) o.selected = true; return o; }));
      komSel.addEventListener('change', () => { kom = komSel.value; saveFoc(kom); log('tv-kommune', kom); draw(); });
      const root = h('div', { class: 'tvpage' },
        h('div', { class: 'tv-top' }, h('span', { class: 'tv-brand' }, 'valg.dk ', h('small', {}, 'prototype')), stat, clock, h('span', { class: 'tv-pick' }, h('label', { for: 'tvkom' }, 'Kommune'), komSel), h('a', { class: 'dbtn small ghost', href: '#/' }, 'Luk storskærm')),
        h('div', { class: 'tv-main' }, title, stage), h('div', { class: 'tv-bot' }, dots, h('span', { class: 'tv-prog', 'aria-hidden': 'true' }, bar), ppBtn, liveBtn, fsBtn,
          h('span', { class: 'tv-keys' }, 'Piletaster skifter billede · mellemrum pauser · Esc lukker')));
      const sub = () => { if (!root.isConnected) { LIVE.subs.delete(sub); return; } draw(); };
      LIVE.subs.add(sub);
      const timer = setInterval(() => { if (!root.isConnected) { clearInterval(timer); document.removeEventListener('keydown', key); return; } if (paused) { bar.style.width = '0'; return; } const p = (Date.now() - t0) / DUR; bar.style.width = Math.min(100, p * 100) + '%'; if (p >= 1) go(idx + 1); }, 200);
      function key(e) { if (!root.isConnected || /SELECT|INPUT/.test(document.activeElement.tagName)) return; if (e.key === 'ArrowRight') go(idx + 1); else if (e.key === 'ArrowLeft') go(idx - 1); else if (e.key === ' ' && !/BUTTON|A/.test(document.activeElement.tagName)) { e.preventDefault(); ppBtn.click(); } else if (e.key === 'Escape' && !document.fullscreenElement) location.hash = '#/'; }
      document.addEventListener('keydown', key);
      draw();
      return root;
    }

    /* ============================ HEADER OG NAVIGATION ============================ */
    /* menuen i D: ordnet efter formål (rapportens F4), samme rækkefølge som hovedmenuen */
    window.VXD.drawer = () => {
      /* runde 14: menuen med ikoner, tydelig markering af hvor man er, og «Om valg.dk» som små links nederst */
      const IC = {
        se: 'M3 20V10M9 20V4M15 20v-8M21 20V8', sammenlign: 'M7 7h13m0 0-4-4m4 4-4 4M17 17H4m0 0 4-4m-4 4 4 4', hente: 'M12 4v11m0 0-4-4m4 4 4-4M5 20h14',
        kredse: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.5 20a5.5 5.5 0 0 1 11 0m-.5-1a5.5 5.5 0 0 1 8.5-.5',
        valgte: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21a7 7 0 0 1 14 0m1-10 2 2 4-4', tv: 'M3.5 4.5h17a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1ZM8 20.5h8M12 16.5v4',
        metode: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2.5-11.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01' };
      const svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
      const hsh = location.hash || '#/', q = new URLSearchParams(hsh.split('?')[1] || ''), route = (hsh.replace(/^#\/?/, '').split(/[/?]/)[0]) || '';
      const here = k => k === 'valgte' ? route === 'valgt' || (route === '' && q.get('side') === 'valgte')
        : k === 'kredse' ? ['kredse', 'storkreds', 'kreds', 'kandidat'].includes(route) : k === 'tv' ? route === 'storskaerm' : k === 'metode' ? route === 'metode'
        : route === '' && (q.get('do') || 'se') === k && q.get('side') !== 'valgte';
      const item = (k, hr, t, d) => {
        const a = h('a', { href: hr, class: 'mn-i' + (here(k) ? ' on' : ''), 'aria-current': here(k) ? 'page' : null },
          h('span', { class: 'mn-ic' }), h('span', { class: 'mn-t' }, h('strong', {}, t), d ? h('small', {}, d) : null), h('span', { class: 'mn-go', 'aria-hidden': 'true' }, '›'));
        a.querySelector('.mn-ic').innerHTML = svg(IC[k]); return a;
      };
      const grp = (t, cls, ...links) => h('section', { class: 'mn-g ' + (cls || ''), 'aria-label': t || 'Hovedmenu' }, t ? h('h3', { class: 'mn-h' }, t) : null, h('div', { class: 'mn-l' }, links));
      return [S.closeBtn(), h('h2', { class: 'layer-h mn-title' }, 'Menu'),
        grp(null, 'mn-main',
          item('se', '#/?do=se', 'Resultater', 'Mandater og stemmer for landet, en region eller din kommune'),
          item('sammenlign', '#/?do=sammenlign', 'Sammenlign', 'To områder side om side – eller samme sted over tid'),
          item('hente', '#/?do=hente', 'Hent data', 'Valgtal som Excel- eller CSV-fil i tre trin'),
          item('kredse', href('/kredse', { valg: 'fv' }), 'Kandidater og kredse', 'Hvem stillede op, og hvem blev valgt')),
        grp('Genveje', 'mn-more',
          item('valgte', `#/?do=se&omr=${encodeURIComponent(route === '' && q.get('omr') && !q.get('omr').startsWith('alle') ? q.get('omr') : 'land')}&valg=${['kv2025', 'fv'].includes(q.get('valg')) ? q.get('valg') : 'kv2025'}&side=valgte`, /* bliver i samme område */ 'Hvem er valgt ind?', 'De valgte med flest personlige stemmer'),
          item('tv', '#/storskaerm', 'Storskærm', 'Til valgcaféen og projektoren'),
          item('metode', '#/metode', 'Hvordan fordeles mandaterne?', 'Reglerne forklaret uden fagsprog')),
        h('section', { class: 'mn-g mn-about', 'aria-label': 'Om valg.dk' }, h('h3', { class: 'mn-h' }, 'Om valg.dk'),
          h('ul', { class: 'mn-small' }, [['#/om-valg', 'Om valg.dk'], ['#/tilgaengelighed', 'Tilgængelighed'], ['#/privatliv', 'Privatlivspolitik'], ['#/sitemap', 'Sitemap'], ['#/driftstatus', 'Driftstatus']].map(([hr, t]) => h('li', {}, h('a', { href: hr }, t)))))];
    };
    const bn = $('.proto-banner'); if (bn) bn.innerHTML = '<span class="lg">Prototype til bachelorprojekt – ikke den officielle Valg.dk. Valgtallene er Danmarks Statistiks; afstemningsområder og kandidatnavne er opdigtede.</span><span class="sh">Prototype – ikke officiel · tal fra DST</span>';
    const hdrIn = $('.site-header .in');
    const navD = h('nav', { class: 'nav-d', 'aria-label': 'Hovedmenu' },
      [['#/?do=se', 'Resultater', 'se', 'M3 20V10M9 20V4M15 20v-8M21 20V8'], ['#/?do=sammenlign', 'Sammenlign', 'sammenlign', 'M7 7h13m0 0-4-4m4 4-4 4M17 17H4m0 0 4-4m-4 4 4 4'], ['#/?do=hente', 'Hent data', 'hente', 'M12 4v11m0 0-4-4m4 4 4-4M5 20h14'], ['#/kredse', 'Kandidater og kredse', 'kredse', 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.5 20a5.5 5.5 0 0 1 11 0m-.5-1a5.5 5.5 0 0 1 8.5-3.5']].map(([hr, t, k, ic]) => {
        const a = h('a', { href: hr, 'data-d': k }, t);
        a.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ic}"/></svg>`);
        /* står man allerede på forsiden, skifter fanen kun tilstand – område og valg bevares */
        if (k !== 'kredse') a.addEventListener('click', e => { const raw = location.hash.replace(/^#/, '') || '/'; if (current && current.setDo && (raw === '/' || raw.startsWith('/?')) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); current.setDo(k); markNav(); } });
        return a;
      }));
    hdrIn.insertBefore(navD, $('.hdr-tools', hdrIn));
    $('.hdr-tools', hdrIn).prepend(h('a', { class: 'hdr-btn tvlink', href: '#/storskaerm', title: 'Vis resultatet på storskærm – til valgcaféen og projektoren' }, TVICON(), 'Storskærm'));
    function markNav() {
      const raw = location.hash.replace(/^#/, '') || '/', path = raw.split('?')[0], seg = path.split('/').filter(Boolean)[0] || '';
      let on = '';
      if (seg === '') on = ST.do; else if (['resultat', 'valg', 'parti', 'find'].includes(seg)) on = 'se'; else if (seg === 'sammenlign') on = 'sammenlign'; else if (seg === 'data') on = 'hente'; else if (['kredse', 'storkreds', 'kreds', 'kandidat'].includes(seg)) on = 'kredse';
      navD.querySelectorAll('a').forEach(a => { if (a.dataset.d === on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    }

    Object.assign(window.VX, {
      home,
      afterRender: () => {
        S.baseAfterRender();
        const raw = location.hash.replace(/^#/, '') || '/', isHome = raw === '/' || raw.startsWith('/?');
        document.body.classList.toggle('tv', raw.startsWith('/storskaerm'));
        if (!isHome) document.body.classList.remove('dfree');
        if (raw.startsWith('/storskaerm')) document.body.classList.remove('fit');
        S.setKommuneHook(isHome && current ? current.pick : null);
        markNav();
        document.querySelectorAll('.crumbs a, nav[aria-label="Brødkrumme"] a, .crumb a').forEach(a => { if (a.textContent.trim() === 'Find resultat') a.textContent = 'Resultater'; });
        document.querySelectorAll('.kpis .stat .val').forEach(v => v.classList.toggle('long', v.textContent.trim().length > 12));
      },
    });
    /* én funktion ét sted: de ældre sider for find, sammenlign og hent data peger på forsidens tilstande */
    window.VX.routes = Object.assign({}, window.VX.routes, {
      storskaerm: (parts, q) => tvPage(q),
      find: (parts, q) => home(Object.assign({}, q, { do: 'se' })),
      sammenlign: (parts, q) => home(Object.assign({}, q, { do: 'sammenlign' })),
      data: (parts, q) => home(Object.assign({}, q, { do: 'hente' })),
    });
  }
})();
