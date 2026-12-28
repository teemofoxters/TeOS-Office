(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TexcelFormulas = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  function colToIdx(col) {
    let n = 0;
    for (let i = 0; i < col.length; i++) n = n * 26 + (col.charCodeAt(i) - 64);
    return n - 1;
  }

  function idxToCol(idx) {
    let n = idx + 1, out = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  function parseRef(ref) {
    const m = String(ref).trim().match(/^\$?([A-Z]+)\$?(\d+)$/i);
    if (!m) return null;
    return { r: Number(m[2]) - 1, c: colToIdx(m[1].toUpperCase()) };
  }

  function expandRange(a, b) {
    const p1 = parseRef(a), p2 = parseRef(b);
    if (!p1 || !p2) return [];
    const rMin = Math.min(p1.r, p2.r), rMax = Math.max(p1.r, p2.r);
    const cMin = Math.min(p1.c, p2.c), cMax = Math.max(p1.c, p2.c);
    const out = [];
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) out.push(`${idxToCol(c)}${r + 1}`);
    }
    return out;
  }

  function tokenize(expr) {
    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '"') {
        let s = ''; i++;
        while (i < expr.length && expr[i] !== '"') s += expr[i++];
        i++;
        tokens.push({ t: 'str', v: s });
        continue;
      }
      if (/\d/.test(ch) || (ch === '.' && /\d/.test(expr[i + 1] || ''))) {
        let n = '';
        while (i < expr.length && /[\d.]/.test(expr[i])) n += expr[i++];
        tokens.push({ t: 'num', v: Number(n) });
        continue;
      }
      if (/[A-Za-z_$]/.test(ch)) {
        let id = '';
        while (i < expr.length && /[A-Za-z0-9_$]/.test(expr[i])) id += expr[i++];
        tokens.push({ t: 'id', v: id.toUpperCase() });
        continue;
      }
      const two = expr.slice(i, i + 2);
      if (['<=', '>=', '<>', '!='].includes(two)) {
        tokens.push({ t: 'op', v: two }); i += 2; continue;
      }
      if ('+-*/^=<>(),:;'.includes(ch)) {
        tokens.push({ t: ch === '(' || ch === ')' || ch === ',' || ch === ';' || ch === ':' ? ch : 'op', v: ch });
        i++; continue;
      }
      throw new Error('#ERR!');
    }
    return tokens;
  }

  function toNum(v) {
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v === '' || v === null || v === undefined) return 0;
    const n = Number(String(v).replace(/,/g, ''));
    return Number.isFinite(n) ? n : NaN;
  }

  function flattenNums(args) {
    const nums = [];
    for (const a of args) {
      if (Array.isArray(a)) {
        for (const x of a) {
          if (x !== '' && x !== null && x !== undefined) {
            const n = Number(x);
            if (Number.isFinite(n)) nums.push(n);
          }
        }
      } else if (a !== '' && a !== null && a !== undefined) {
        const n = Number(a);
        if (Number.isFinite(n)) nums.push(n);
      }
    }
    return nums;
  }

  function callFunc(name, args) {
    const flat = args.flatMap((a) => Array.isArray(a) ? a : [a]);
    switch (name) {
      case 'SUM': return flattenNums(args).reduce((a, b) => a + b, 0);
      case 'AVERAGE':
      case 'AVG': {
        const ns = flattenNums(args);
        return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0;
      }
      case 'MIN': {
        const ns = flattenNums(args);
        return ns.length ? Math.min(...ns) : 0;
      }
      case 'MAX': {
        const ns = flattenNums(args);
        return ns.length ? Math.max(...ns) : 0;
      }
      case 'MEDIAN': {
        const ns = flattenNums(args).sort((a, b) => a - b);
        if (!ns.length) return 0;
        const m = Math.floor(ns.length / 2);
        return ns.length % 2 ? ns[m] : (ns[m - 1] + ns[m]) / 2;
      }
      case 'PRODUCT': {
        const ns = flattenNums(args);
        return ns.length ? ns.reduce((a, b) => a * b, 1) : 0;
      }
      case 'COUNT': return flattenNums(args).length;
      case 'COUNTA': return flat.filter((x) => x !== '' && x !== null && x !== undefined).length;
      case 'IF': return args[0] ? (args[1] ?? '') : (args[2] ?? '');
      case 'ROUND': {
        const n = toNum(args[0]), d = toNum(args[1] || 0);
        const f = Math.pow(10, d);
        return Math.round(n * f) / f;
      }
      case 'ABS': return Math.abs(toNum(args[0]));
      case 'SQRT': {
        const n = toNum(args[0]);
        if (n < 0) throw new Error('#NUM!');
        return Math.sqrt(n);
      }
      case 'POWER': return Math.pow(toNum(args[0]), toNum(args[1]));
      case 'UPPER': return String(args[0] ?? '').toUpperCase();
      case 'LOWER': return String(args[0] ?? '').toLowerCase();
      case 'LEN': return String(args[0] ?? '').length;
      case 'CONCAT': return flat.map((x) => String(x ?? '')).join('');
      default: throw new Error('#NAME?');
    }
  }

  function evalFormula(expr, getCellValue, visited = new Set()) {
    const tokens = tokenize(expr);
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseCmp() {
      let left = parseAdd();
      while (peek() && peek().t === 'op' && ['=', '<>', '!=', '<', '>', '<=', '>='].includes(peek().v)) {
        const op = consume().v;
        const right = parseAdd();
        if (op === '=') left = left == right;
        else if (op === '<>' || op === '!=') left = left != right;
        else if (op === '<') left = toNum(left) < toNum(right);
        else if (op === '>') left = toNum(left) > toNum(right);
        else if (op === '<=') left = toNum(left) <= toNum(right);
        else if (op === '>=') left = toNum(left) >= toNum(right);
      }
      return left;
    }

    function parseAdd() {
      let left = parseMul();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = consume().v;
        const right = parseMul();
        left = op === '+' ? toNum(left) + toNum(right) : toNum(left) - toNum(right);
      }
      return left;
    }

    function parseMul() {
      let left = parsePow();
      while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/')) {
        const op = consume().v;
        const right = parsePow();
        if (op === '/') {
          const d = toNum(right);
          if (d === 0) throw new Error('#DIV/0!');
          left = toNum(left) / d;
        } else {
          left = toNum(left) * toNum(right);
        }
      }
      return left;
    }

    function parsePow() {
      let base = parseUnary();
      if (peek() && peek().t === 'op' && peek().v === '^') {
        consume();
        return Math.pow(toNum(base), toNum(parsePow()));
      }
      return base;
    }

    function parseUnary() {
      if (peek() && peek().t === 'op' && peek().v === '-') { consume(); return -toNum(parseUnary()); }
      if (peek() && peek().t === 'op' && peek().v === '+') { consume(); return toNum(parseUnary()); }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('#ERR!');
      if (tok.t === 'num' || tok.t === 'str') { consume(); return tok.v; }
      if (tok.t === '(') {
        consume();
        const val = parseCmp();
        if (!peek() || peek().t !== ')') throw new Error('#ERR!');
        consume();
        return val;
      }
      if (tok.t === 'id') {
        consume();
        if (peek() && peek().t === '(') {
          consume();
          const args = [];
          if (peek() && peek().t !== ')') {
            while (true) {
              args.push(parseCmp());
              if (peek() && (peek().t === ',' || peek().t === ';')) consume();
              else break;
            }
          }
          if (!peek() || peek().t !== ')') throw new Error('#ERR!');
          consume();
          return callFunc(tok.v, args);
        }
        if (peek() && peek().t === ':') {
          consume();
          const endTok = consume();
          if (!endTok || endTok.t !== 'id') throw new Error('#ERR!');
          return expandRange(tok.v, endTok.v).map((ref) => getCellValue(ref, visited));
        }
        if (tok.v === 'TRUE') return true;
        if (tok.v === 'FALSE') return false;
        return getCellValue(tok.v.replace(/\$/g, ''), visited);
      }
      throw new Error('#ERR!');
    }

    return parseCmp();
  }

  function evaluateSheet(cells = {}) {
    const cache = {};
    function getVal(ref, visited = new Set()) {
      const key = ref.toUpperCase();
      if (Object.prototype.hasOwnProperty.call(cache, key)) return cache[key];
      if (visited.has(key)) throw new Error('#CYCLE!');
      const entry = cells[key];
      const raw = entry && typeof entry === 'object' ? String(entry.raw ?? '') : String(entry ?? '');
      if (!raw.startsWith('=')) {
        const num = Number(raw);
        const val = (raw.trim() !== '' && Number.isFinite(num)) ? num : raw;
        cache[key] = val;
        return val;
      }
      const nextVisited = new Set(visited);
      nextVisited.add(key);
      const out = evalFormula(raw.slice(1), getVal, nextVisited);
      cache[key] = out;
      return out;
    }

    const result = {};
    for (const ref of Object.keys(cells)) {
      const key = ref.toUpperCase();
      try {
        result[key] = getVal(key);
      } catch (e) {
        result[key] = e.message || '#ERR!';
      }
    }
    return result;
  }

  function formatDisplayValue(val, fmt = 'auto') {
    if (val === undefined || val === null || val === '') return '';
    if (typeof val === 'string' && val.startsWith('#')) return val;
    if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
    const num = Number(val);
    if (!Number.isFinite(num) || fmt === 'text') return String(val);
    if (fmt === 'currency') return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (fmt === 'percent') return (num * 100).toFixed(1) + '%';
    if (fmt === 'number') return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(4)));
  }

  return { colToIdx, idxToCol, parseRef, expandRange, evaluateSheet, formatDisplayValue };
});
