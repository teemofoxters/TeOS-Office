const assert = require('assert');
const JSZip = require('jszip');
const { exportHtmlToDocxBuffer, importDocxBufferToHtml } = require('../src/codecs/docx-codec');
const { exportDeckToPptxBuffer } = require('../src/codecs/pptx-codec');
const { exportWorkbookToXlsxBuffer, importXlsxBufferToWorkbook, exportSheetToCsv, importCsvToSheet } = require('../src/codecs/xlsx-codec');
const F = require('../src/texcel/formulas');

(async () => {
  // 1. DOCX roundtrip
  const docxBuf = await exportHtmlToDocxBuffer({
    title: 'Suite Test Doc',
    page: { size: 'A4', orientation: 'landscape', margins: { top: 2, bottom: 2, left: 2, right: 2 } },
    html: '<h1>Hello 366</h1><p><strong>Bold</strong> &amp; <em>Italic</em></p><table><tr><th>A</th></tr><tr><td>B</td></tr></table>'
  });
  assert(docxBuf[0] === 0x50 && docxBuf[1] === 0x4b, 'DOCX must be a zip');
  const docxBack = await importDocxBufferToHtml(docxBuf);
  assert(docxBack.html.includes('Hello 366'), 'DOCX missing heading');
  assert(docxBack.page.orientation === 'landscape', 'DOCX orientation lost');
  console.log(`PASS DOCX (${docxBuf.length} bytes)`);

  // 2. PPTX export
  const pptxBuf = await exportDeckToPptxBuffer({
    title: 'Suite Test Deck',
    aspect: '16:9',
    slides: [
      { bg: '#0f172a', elements: [{ type: 'text', x: 10, y: 20, w: 80, h: 20, color: '#fff', text: 'Slide One Title', fontSize: 40, bold: true }] },
      { bg: '#ffffff', elements: [{ type: 'shape', shape: 'rounded', x: 20, y: 30, w: 50, h: 30, fill: '#D24726', color: '#fff', text: 'Card', fontSize: 20 }] }
    ]
  });
  const pptxZip = await JSZip.loadAsync(pptxBuf);
  assert(pptxZip.file('ppt/presentation.xml'), 'PPTX missing presentation.xml');
  const s1Xml = await pptxZip.file('ppt/slides/slide1.xml').async('string');
  assert(s1Xml.includes('Slide One Title'), 'PPTX slide1 missing title');
  assert(pptxZip.file('ppt/slides/slide2.xml'), 'PPTX missing slide2.xml');
  console.log(`PASS PPTX (${pptxBuf.length} bytes)`);

  // 3. XLSX roundtrip + CSV
  const wb = {
    sheets: [{
      name: 'Budget',
      cells: {
        A1: { raw: 'Item' }, B1: { raw: 'Amount' },
        A2: { raw: 'Rent' }, B2: { raw: '1200', val: 1200 },
        A3: { raw: 'Food' }, B3: { raw: '400', val: 400 },
        A4: { raw: 'Total' }, B4: { raw: '=SUM(B2:B3)', val: 1600 }
      }
    }]
  };
  const xlsxBuf = await exportWorkbookToXlsxBuffer(wb);
  const xlsxBack = await importXlsxBufferToWorkbook(xlsxBuf);
  assert.strictEqual(xlsxBack.sheets[0].name, 'Budget');
  assert.strictEqual(xlsxBack.sheets[0].cells.A2.raw, 'Rent');
  assert.strictEqual(xlsxBack.sheets[0].cells.B4.raw, '=SUM(B2:B3)');
  const csv = exportSheetToCsv(wb.sheets[0]);
  const csvBack = importCsvToSheet(csv, 'Budget');
  assert.strictEqual(csvBack.cells.A2.raw, 'Rent');
  assert.strictEqual(csvBack.cells.B4.raw, '1600');
  console.log(`PASS XLSX & CSV (${xlsxBuf.length} bytes)`);

  // 4. Formula Engine
  const evaluated = F.evaluateSheet({
    A1: { raw: '10' }, A2: { raw: '20' }, A3: { raw: '30' },
    B1: { raw: '=SUM(A1:A3)' },
    B2: { raw: '=AVERAGE(A1:A3)' },
    B3: { raw: '=IF(B1>50,"High","Low")' },
    B4: { raw: '=ROUND(SQRT(10),2)' },
    B5: { raw: '=1/0' },
    C1: { raw: '=C2' },
    C2: { raw: '=C1' }
  });
  assert.strictEqual(evaluated.B1, 60);
  assert.strictEqual(evaluated.B2, 20);
  assert.strictEqual(evaluated.B3, 'High');
  assert.strictEqual(evaluated.B4, 3.16);
  assert.strictEqual(evaluated.B5, '#DIV/0!');
  assert.strictEqual(evaluated.C1, '#CYCLE!');
  console.log('PASS FORMULAS (SUM, AVG, IF, ROUND/SQRT, DIV/0, CYCLE)');

  console.log('ALL SUITE TESTS PASSED');
})().catch((e) => {
  console.error('SUITE TEST FAILED:', e);
  process.exit(1);
});
