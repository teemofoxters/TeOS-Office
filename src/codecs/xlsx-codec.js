const JSZip = require('jszip');

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unesc(s) {
  return String(s || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function colToIdx(col) {
  let n = 0;
  for (let i = 0; i < col.length; i++) {
    n = n * 26 + (col.charCodeAt(i) - 64);
  }
  return n - 1;
}

function idxToCol(idx) {
  let n = idx + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function parseRef(ref) {
  const m = String(ref).match(/^([A-Z]+)(\d+)$/i);
  if (!m) return null;
  return { r: Number(m[2]) - 1, c: colToIdx(m[1].toUpperCase()) };
}

async function exportWorkbookToXlsxBuffer(wb = {}) {
  const zip = new JSZip();
  const sheets = Array.isArray(wb.sheets) && wb.sheets.length ? wb.sheets : [{ name: 'Sheet 1', cells: {} }];

  const sheetOverrides = sheets.map((_, i) =>
    `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
  ).join('\n  ');

  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetOverrides}
</Types>`);

  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`);

  const sheetEntries = sheets.map((s, i) =>
    `<sheet name="${esc(s.name || `Sheet ${i + 1}`)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`
  ).join('\n    ');
  zip.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${sheetEntries}
  </sheets>
</workbook>`);

  const sheetRels = sheets.map((_, i) =>
    `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
  ).join('\n  ');
  zip.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheetRels}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`);

  zip.file('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
  <borders count="1"><border/></borders>
  <cellStyleXfs count="1"><xf/></cellStyleXfs>
  <cellXfs count="1"><xf/></cellXfs>
</styleSheet>`);

  sheets.forEach((sheet, idx) => {
    const cells = sheet.cells || {};
    const rowsMap = new Map();
    for (const [ref, cellData] of Object.entries(cells)) {
      const pos = parseRef(ref);
      if (!pos) continue;
      const raw = cellData && typeof cellData === 'object' ? (cellData.raw ?? '') : String(cellData ?? '');
      if (raw === '' || raw === null || raw === undefined) continue;
      if (!rowsMap.has(pos.r)) rowsMap.set(pos.r, []);
      rowsMap.get(pos.r).push({ ref: ref.toUpperCase(), c: pos.c, raw: String(raw), val: cellData && typeof cellData === 'object' ? cellData.val : undefined });
    }
    const rowIndices = Array.from(rowsMap.keys()).sort((a, b) => a - b);
    const rowsXml = rowIndices.map((rIdx) => {
      const rowCells = rowsMap.get(rIdx).sort((a, b) => a.c - b.c).map((cell) => {
        if (cell.raw.startsWith('=')) {
          const formula = cell.raw.slice(1);
          const vXml = (cell.val !== undefined && cell.val !== '' && Number.isFinite(Number(cell.val)))
            ? `<v>${Number(cell.val)}</v>` : '';
          return `<c r="${cell.ref}"><f>${esc(formula)}</f>${vXml}</c>`;
        }
        const num = Number(cell.raw);
        if (cell.raw.trim() !== '' && Number.isFinite(num) && !/^0\d+/.test(cell.raw.trim())) {
          return `<c r="${cell.ref}"><v>${num}</v></c>`;
        }
        return `<c r="${cell.ref}" t="inlineStr"><is><t>${esc(cell.raw)}</t></is></c>`;
      }).join('');
      return `<row r="${rIdx + 1}">${rowCells}</row>`;
    }).join('\n    ');

    zip.file(`xl/worksheets/sheet${idx + 1}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    ${rowsXml}
  </sheetData>
</worksheet>`);
  });

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

async function importXlsxBufferToWorkbook(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const sharedStrings = [];
  const ssFile = zip.file('xl/sharedStrings.xml');
  if (ssFile) {
    const ssXml = await ssFile.async('string');
    const siRe = /<si>([\s\S]*?)<\/si>/g;
    let sm;
    while ((sm = siRe.exec(ssXml))) {
      const ts = [];
      const tRe = /<t[^>]*>([\s\S]*?)<\/t>/g;
      let tm;
      while ((tm = tRe.exec(sm[1]))) ts.push(unesc(tm[1]));
      sharedStrings.push(ts.join(''));
    }
  }

  const sheetNames = [];
  const wbFile = zip.file('xl/workbook.xml');
  if (wbFile) {
    const wbXml = await wbFile.async('string');
    const shRe = /<sheet[^>]*name=["']([^"']+)["']/g;
    let m;
    while ((m = shRe.exec(wbXml))) sheetNames.push(unesc(m[1]));
  }

  const sheets = [];
  const sheetFiles = Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).sort();
  for (let i = 0; i < sheetFiles.length; i++) {
    const xml = await zip.file(sheetFiles[i]).async('string');
    const cells = {};
    const cRe = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    let cm;
    while ((cm = cRe.exec(xml))) {
      const attrs = cm[1];
      const inner = cm[2];
      const refM = attrs.match(/\br=["']([A-Z]+\d+)["']/i);
      if (!refM) continue;
      const ref = refM[1].toUpperCase();
      const tM = attrs.match(/\bt=["']([^"']+)["']/);
      const cellType = tM ? tM[1] : '';
      const fM = inner.match(/<f[^>]*>([\s\S]*?)<\/f>/);
      if (fM) {
        cells[ref] = { raw: '=' + unesc(fM[1]) };
        continue;
      }
      if (cellType === 'inlineStr') {
        const itM = inner.match(/<t[^>]*>([\s\S]*?)<\/t>/);
        cells[ref] = { raw: itM ? unesc(itM[1]) : '' };
        continue;
      }
      const vM = inner.match(/<v>([\s\S]*?)<\/v>/);
      if (!vM) continue;
      if (cellType === 's') {
        const idx = Number(vM[1]);
        cells[ref] = { raw: sharedStrings[idx] !== undefined ? sharedStrings[idx] : '' };
      } else {
        cells[ref] = { raw: unesc(vM[1]) };
      }
    }
    sheets.push({ name: sheetNames[i] || `Sheet ${i + 1}`, cells, colWidths: {} });
  }
  return {
    sheets: sheets.length ? sheets : [{ name: 'Sheet 1', cells: {}, colWidths: {} }]
  };
}

function exportSheetToCsv(sheet = {}) {
  const cells = sheet.cells || {};
  let maxR = 0, maxC = 0;
  for (const ref of Object.keys(cells)) {
    const pos = parseRef(ref);
    if (!pos) continue;
    if (pos.r > maxR) maxR = pos.r;
    if (pos.c > maxC) maxC = pos.c;
  }
  const lines = [];
  for (let r = 0; r <= maxR; r++) {
    const cols = [];
    for (let c = 0; c <= maxC; c++) {
      const ref = `${idxToCol(c)}${r + 1}`;
      const entry = cells[ref];
      const val = entry && typeof entry === 'object' ? (entry.val !== undefined ? entry.val : entry.raw) : (entry ?? '');
      const s = String(val ?? '');
      cols.push(/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
    }
    lines.push(cols.join(','));
  }
  return lines.join('\n');
}

function importCsvToSheet(csvText, name = 'Sheet 1') {
  const cells = {};
  const lines = String(csvText || '').split(/\r?\n/);
  lines.forEach((line, r) => {
    if (!line.trim()) return;
    const cols = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        cols.push(cur); cur = '';
      } else cur += ch;
    }
    cols.push(cur);
    cols.forEach((val, c) => {
      if (val !== '') cells[`${idxToCol(c)}${r + 1}`] = { raw: val };
    });
  });
  return { name, cells, colWidths: {} };
}

module.exports = {
  exportWorkbookToXlsxBuffer,
  importXlsxBufferToWorkbook,
  exportSheetToCsv,
  importCsvToSheet
};
