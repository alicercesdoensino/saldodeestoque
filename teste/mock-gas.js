/* Simulação mínima dos serviços do Apps Script para testar o backend em Node. */
const crypto = require('crypto');

function criarAmbiente() {
  const props = {}, cache = {};
  let relogio = null; // permite "avançar o tempo" nos testes
  const agora = () => (relogio ? new Date(relogio) : new Date());

  class Range {
    constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr, nc }); }
    getValues() {
      const out = [];
      for (let i = 0; i < this.nr; i++) {
        const row = this.sh.data[this.r - 1 + i] || [];
        const line = [];
        for (let j = 0; j < this.nc; j++) { const v = row[this.c - 1 + j]; line.push(v === undefined ? '' : v); }
        out.push(line);
      }
      return out;
    }
    setValues(vals) {
      if (vals.length !== this.nr || vals.some(l => l.length !== this.nc)) throw new Error('setValues: dimensões erradas');
      vals.forEach((l, i) => {
        const idx = this.r - 1 + i;
        this.sh.data[idx] = this.sh.data[idx] || [];
        l.forEach((v, j) => { this.sh.data[idx][this.c - 1 + j] = v; });
      });
      return this;
    }
    setFontWeight() { return this; } setFontColor() { return this; } setBackground() { return this; } setNumberFormat() { return this; }
  }
  class Sheet {
    constructor(nome) { this.nome = nome; this.data = []; this.prot = []; }
    getName() { return this.nome; }
    getLastRow() { for (let i = this.data.length - 1; i >= 0; i--) if (this.data[i] && this.data[i].some(v => v !== '' && v !== undefined)) return i + 1; return 0; }
    getLastColumn() { return this.data.reduce((m, r) => Math.max(m, r ? r.length : 0), 0); }
    getMaxRows() { return 1000; }
    getRange(r, c, nr = 1, nc = 1) { return new Range(this, r, c, nr, nc); }
    setFrozenRows() {}
    getProtections() { return this.prot; }
    protect() { const p = { setDescription() { return p; }, setWarningOnly() { return p; } }; this.prot.push(p); return p; }
  }
  const ss = {
    sheets: [new Sheet('Página1')],
    getId: () => 'PLANILHA-TESTE', getName: () => 'Estoque Alicerces (teste)',
    getSheetByName(n) { return this.sheets.find(s => s.nome === n) || null; },
    insertSheet(n) { const s = new Sheet(n); this.sheets.push(s); return s; },
    deleteSheet(s) { this.sheets = this.sheets.filter(x => x !== s); },
    getSheets() { return this.sheets; },
    setSpreadsheetTimeZone() {}
  };

  function partes(d) {
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    const p = {}; f.formatToParts(d).forEach(x => { p[x.type] = x.value; });
    if (p.hour === '24') p.hour = '00';
    return p;
  }
  const Utilities = {
    formatDate(d, tz, pat) {
      const p = partes(d);
      return pat.replace(/'([^']*)'|yyyy|yy|MM|dd|HH|mm|ss/g, (m, lit) => {
        if (lit !== undefined) return lit;
        return { yyyy: p.year, yy: p.year.slice(2), MM: p.month, dd: p.day, HH: p.hour, mm: p.minute, ss: p.second }[m];
      });
    },
    getUuid: () => crypto.randomUUID(),
    base64Encode: b => Buffer.from(b).toString('base64'),
    computeDigest: (alg, s) => [...crypto.createHash('sha256').update(String(s), 'utf8').digest()],
    DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }
  };
  const triggers = [];
  const ctx = {
    console, JSON, Math, Number, String, Object, Array, Error, Date: class extends Date {
      constructor(...a) { if (a.length) super(...a); else super(agora()); }
      static now() { return agora().getTime(); }
    },
    isFinite,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ss, openById: () => ss, flush() {},
      getUi() { throw new Error('sem UI'); },
      ProtectionType: { SHEET: 'SHEET' }
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
    Utilities,
    Session: { getEffectiveUser: () => ({ getEmail: () => 'ana@alicerces.com.br' }) },
    ScriptApp: { getProjectTriggers: () => triggers, newTrigger: h => { const t = { getHandlerFunction: () => h }; const ch = { timeBased: () => ch, everyHours: () => ch, create: () => { triggers.push(t); return t; } }; return ch; } },
    ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    __ss: ss, __props: props, __cache: cache,
    __avancarHoras(h) { relogio = agora().getTime() + h * 3600e3; }
  };
  return ctx;
}
module.exports = { criarAmbiente };
