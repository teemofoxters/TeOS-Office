const JSZip = require('jszip');

const PAPER_TWIPS = {
  A4: { w: 11906, h: 16838 },
  Letter: { w: 12240, h: 15840 },
  A5: { w: 8391, h: 11906 },
  Legal: { w: 12240, h: 20160 }
};

function cmToTwips(cm) {
  const n = Number(cm);
  if (!Number.isFinite(n) || n < 0) return 1134;
  return Math.round((n / 2.54) * 1440);
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unescapeXml(str) {
  return String(str || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&amp;/g, '&');
}

function normalizeColorHex(value) {
  if (!value) return null;
  const s = String(value).trim();
  const hex6 = s.match(/^#([0-9a-fA-F]{6})$/);
  if (hex6) return hex6[1].toUpperCase();
  const hex3 = s.match(/^#([0-9a-fA-F]{3})$/);
  if (hex3) return hex3[1].split('').map((c) => c + c).join('').toUpperCase();
  const rgb = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) {
    return [rgb[1], rgb[2], rgb[3]]
      .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  return null;
}

function parseStyle(attrStr) {
  const map = {};
  const m = attrStr && attrStr.match(/\bstyle\s*=\s*["']([^"']*)["']/i);
  if (!m) return map;
  for (const part of m[1].split(';')) {
    const idx = part.indexOf(':');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim().toLowerCase();
    const v = part.slice(idx + 1).trim();
    if (k) map[k] = v;
  }
  return map;
}

function mapAlign(val) {
  if (!val) return null;
  const v = String(val).toLowerCase();
  if (v === 'center') return 'center';
  if (v === 'right' || v === 'end') return 'right';
  if (v === 'justify') return 'both';
  if (v === 'left' || v === 'start') return 'left';
  return null;
}

// Lightweight DOM-free HTML tokenizer for Node main process
function parseHtmlToNodes(html) {
  const root = { type: 'element', tag: 'root', attrs: '', children: [] };
  const stack = [root];
  const voidTags = new Set(['br', 'hr', 'img', 'meta', 'link', 'input', 'col', 'source']);
  const tokenRe = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9-]+)\s*>|<([a-zA-Z0-9-]+)([^>]*)>|([^<]+)/g;
  let match;
  while ((match = tokenRe.exec(html || ''))) {
    if (match[0].startsWith('<!--')) continue;
    if (match[1]) {
      const closeTag = match[1].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === closeTag) {
          stack.length = i;
          break;
        }
      }
    } else if (match[2]) {
      const tag = match[2].toLowerCase();
      const attrs = match[3] || '';
      const selfClose = /\/\s*$/.test(attrs) || voidTags.has(tag);
      const node = { type: 'element', tag, attrs, children: [] };
      stack[stack.length - 1].children.push(node);
      if (!selfClose) stack.push(node);
    } else if (match[4]) {
      const txt = unescapeXml(match[4].replace(/&nbsp;/g, ' '));
      stack[stack.length - 1].children.push({ type: 'text', text: txt });
    }
  }
  return root.children;
}

function collectRuns(nodes, fmt = {}) {
  const runs = [];
  for (const node of nodes || []) {
    if (node.type === 'text') {
      if (node.text.length > 0) runs.push({ text: node.text, fmt: { ...fmt } });
      continue;
    }
    if (node.type !== 'element') continue;
    const tag = node.tag;
    if (tag === 'br') {
      runs.push({ br: true, fmt: { ...fmt } });
      continue;
    }
    if (tag === 'script' || tag === 'style' || tag === 'svg') continue;
    const next = { ...fmt };
    const st = parseStyle(node.attrs);
    if (tag === 'b' || tag === 'strong') next.bold = true;
    if (tag === 'i' || tag === 'em') next.italic = true;
    if (tag === 'u') next.underline = true;
    if (tag === 's' || tag === 'strike' || tag === 'del') next.strike = true;
    if (tag === 'sup') next.vert = 'superscript';
    if (tag === 'sub') next.vert = 'subscript';
    if (st['font-weight'] && (st['font-weight'] === 'bold' || Number(st['font-weight']) >= 600)) next.bold = true;
    if (st['font-style'] === 'italic') next.italic = true;
    if (st['text-decoration'] && st['text-decoration'].includes('underline')) next.underline = true;
    if (st['text-decoration'] && st['text-decoration'].includes('line-through')) next.strike = true;
    if (st.color) {
      const hx = normalizeColorHex(st.color);
      if (hx) next.color = hx;
    }
    if (tag === 'font') {
      const cm = node.attrs.match(/\bcolor\s*=\s*["']([^"']+)["']/i);
      if (cm) {
        const hx = normalizeColorHex(cm[1]);
        if (hx) next.color = hx;
      }
      const fm = node.attrs.match(/\bface\s*=\s*["']([^"']+)["']/i);
      if (fm) next.font = fm[1].split(',')[0].replace(/['"]/g, '').trim();
    }
    if (st['font-family']) {
      next.font = st['font-family'].split(',')[0].replace(/['"]/g, '').trim();
    }
    if (st['font-size']) {
      const pt = st['font-size'].match(/([\d.]+)\s*pt/i);
      const px = st['font-size'].match(/([\d.]+)\s*px/i);
      if (pt) next.sizeHalfPt = Math.round(Number(pt[1]) * 2);
      else if (px) next.sizeHalfPt = Math.round(Number(px[1]) * 0.75 * 2);
    }
    if (st['background-color'] && st['background-color'] !== 'transparent') {
      const sh = normalizeColorHex(st['background-color']);
      if (sh && sh !== 'FFFFFF') next.shd = sh;
    }
    runs.push(...collectRuns(node.children, next));
  }
  return runs;
}

function renderRunsXml(runs) {
  let xml = '';
  for (const r of runs) {
    const f = r.fmt || {};
    const rpr = [];
    if (f.font) rpr.push(`<w:rFonts w:ascii="${escapeXml(f.font)}" w:hAnsi="${escapeXml(f.font)}" w:cs="${escapeXml(f.font)}"/>`);
    if (f.bold) rpr.push('<w:b/>');
    if (f.italic) rpr.push('<w:i/>');
    if (f.underline) rpr.push('<w:u w:val="single"/>');
    if (f.strike) rpr.push('<w:strike/>');
    if (f.color) rpr.push(`<w:color w:val="${f.color}"/>`);
    if (f.sizeHalfPt) rpr.push(`<w:sz w:val="${f.sizeHalfPt}"/><w:szCs w:val="${f.sizeHalfPt}"/>`);
    if (f.vert) rpr.push(`<w:vertAlign w:val="${f.vert}"/>`);
    if (f.shd) rpr.push(`<w:shd w:val="clear" w:color="auto" w:fill="${f.shd}"/>`);
    const rprXml = rpr.length ? `<w:rPr>${rpr.join('')}</w:rPr>` : '';
    if (r.br) {
      xml += `<w:r>${rprXml}<w:br/></w:r>`;
    } else {
      xml += `<w:r>${rprXml}<w:t xml:space="preserve">${escapeXml(r.text)}</w:t></w:r>`;
    }
  }
  return xml;
}

function renderParagraphXml(runs, opts = {}) {
  const ppr = [];
  if (opts.style) ppr.push(`<w:pStyle w:val="${escapeXml(opts.style)}"/>`);
  if (opts.listType) {
    const numId = opts.listType === 'ol' ? '2' : '1';
    ppr.push(`<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${numId}"/></w:numPr>`);
  }
  if (opts.align) ppr.push(`<w:jc w:val="${opts.align}"/>`);
  if (opts.spacingAfter !== undefined) {
    ppr.push(`<w:spacing w:after="${opts.spacingAfter}"/>`);
  }
  const pprXml = ppr.length ? `<w:pPr>${ppr.join('')}</w:pPr>` : '';
  return `<w:p>${pprXml}${renderRunsXml(runs)}</w:p>`;
}

function extractAlign(node) {
  const st = parseStyle(node.attrs);
  const am = node.attrs.match(/\balign\s*=\s*["']([^"']+)["']/i);
  return mapAlign(st['text-align'] || (am && am[1]));
}

function collectBlocks(nodes, out = []) {
  const blockTags = new Set(['p', 'div', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'ul', 'ol', 'table', 'section', 'article', 'header', 'footer', 'figure', 'hr']);
  let inlineBuffer = [];

  const flushInline = () => {
    if (!inlineBuffer.length) return;
    const runs = collectRuns(inlineBuffer);
    const hasContent = runs.some((r) => r.br || r.text.trim().length > 0);
    if (hasContent) out.push(renderParagraphXml(runs));
    inlineBuffer = [];
  };

  for (const node of nodes || []) {
    if (node.type === 'text') {
      if (node.text.trim().length > 0 || inlineBuffer.length > 0) inlineBuffer.push(node);
      continue;
    }
    if (node.type !== 'element') continue;
    const tag = node.tag;
    if (tag === 'script' || tag === 'style') continue;
    if (!blockTags.has(tag)) {
      inlineBuffer.push(node);
      continue;
    }
    flushInline();

    if (tag === 'hr') {
      out.push('<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="CBD5E1"/></w:pBdr></w:pPr></w:p>');
    } else if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
      const styleMap = { h1: 'Heading1', h2: 'Heading2', h3: 'Heading3', h4: 'Heading3' };
      out.push(renderParagraphXml(collectRuns(node.children), { style: styleMap[tag], align: extractAlign(node) }));
    } else if (tag === 'blockquote') {
      out.push(renderParagraphXml(collectRuns(node.children), { style: 'Quote', align: extractAlign(node) }));
    } else if (tag === 'ul' || tag === 'ol') {
      for (const li of node.children || []) {
        if (li.type === 'element' && li.tag === 'li') {
          out.push(renderParagraphXml(collectRuns(li.children), { listType: tag, align: extractAlign(li) }));
        }
      }
    } else if (tag === 'table') {
      const rows = [];
      const walkRows = (list) => {
        for (const ch of list || []) {
          if (ch.type !== 'element') continue;
          if (ch.tag === 'tr') rows.push(ch);
          else if (ch.tag === 'thead' || ch.tag === 'tbody' || ch.tag === 'tfoot') walkRows(ch.children);
        }
      };
      walkRows(node.children);
      if (rows.length > 0) {
        let tbl = '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>';
        for (const side of ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']) {
          tbl += `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>`;
        }
        tbl += '</w:tblBorders></w:tblPr>';
        for (const tr of rows) {
          tbl += '<w:tr>';
          for (const cell of tr.children || []) {
            if (cell.type !== 'element' || (cell.tag !== 'td' && cell.tag !== 'th')) continue;
            const isHead = cell.tag === 'th';
            const shdXml = isHead ? '<w:shd w:val="clear" w:color="auto" w:fill="EBF1F8"/>' : '';
            const runs = collectRuns(cell.children, isHead ? { bold: true } : {});
            tbl += `<w:tc><w:tcPr>${shdXml}</w:tcPr>${renderParagraphXml(runs, { align: extractAlign(cell), spacingAfter: 40 })}</w:tc>`;
          }
          tbl += '</w:tr>';
        }
        tbl += '</w:tbl>';
        out.push(tbl);
      }
    } else if (tag === 'section' || tag === 'article' || tag === 'header' || tag === 'footer' || tag === 'figure') {
      collectBlocks(node.children, out);
    } else if (tag === 'p' || tag === 'div') {
      const hasNestedBlocks = (node.children || []).some((c) => c.type === 'element' && blockTags.has(c.tag));
      if (hasNestedBlocks) {
        collectBlocks(node.children, out);
      } else {
        const cls = (node.attrs.match(/\bclass\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
        const runs = collectRuns(node.children);
        const align = extractAlign(node);
        if (cls.includes('terd-page-break')) {
          out.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
        } else {
          out.push(renderParagraphXml(runs, { align }));
        }
      }
    }
  }
  flushInline();
  return out;
}

async function exportHtmlToDocxBuffer(docState = {}) {
  const zip = new JSZip();
  const title = docState.title || 'Untitled';
  const html = docState.html || '';
  const page = docState.page || {};
  const paperKey = PAPER_TWIPS[page.size] ? page.size : 'A4';
  const isLandscape = page.orientation === 'landscape';
  const baseDim = PAPER_TWIPS[paperKey];
  const pgW = isLandscape ? baseDim.h : baseDim.w;
  const pgH = isLandscape ? baseDim.w : baseDim.h;
  const margins = page.margins || { top: 2, bottom: 2, left: 2, right: 2 };
  const mTop = cmToTwips(margins.top);
  const mBottom = cmToTwips(margins.bottom);
  const mLeft = cmToTwips(margins.left);
  const mRight = cmToTwips(margins.right);

  const nodes = parseHtmlToNodes(html);
  const blocks = collectBlocks(nodes, []);
  if (blocks.length === 0) blocks.push('<w:p/>');

  const orientAttr = isLandscape ? ' w:orient="landscape"' : '';
  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${blocks.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="${pgW}" w:h="${pgH}"${orientAttr}/>
      <w:pgMar w:top="${mTop}" w:right="${mRight}" w:bottom="${mBottom}" w:left="${mLeft}" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr>
    <w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="280" w:after="120"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="2B579A"/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="240" w:after="100"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="2E74B5"/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="180" w:after="80"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="1F4D78"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Quote">
    <w:name w:val="Quote"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:ind w:left="720"/><w:pBdr><w:left w:val="single" w:sz="18" w:space="12" w:color="F97316"/></w:pBdr></w:pPr>
    <w:rPr><w:i/><w:color w:val="475569"/></w:rPr>
  </w:style>
</w:styles>`;

  const numberingXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:abstractNum w:abstractNumId="0">
    <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>
  </w:abstractNum>
  <w:abstractNum w:abstractNumId="1">
    <w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>
  </w:abstractNum>
  <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
  <w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>
</w:numbering>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>
</Relationships>`;

  const nowIso = new Date().toISOString();
  const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:dcterms="http://purl.org/dc/terms/"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${escapeXml(title)}</dc:title>
  <dc:creator>Tecrosoft Terd 366</dc:creator>
  <dcterms:created xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:modified>
</cp:coreProperties>`;

  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', rootRelsXml);
  zip.file('word/document.xml', docXml);
  zip.file('word/styles.xml', stylesXml);
  zip.file('word/numbering.xml', numberingXml);
  zip.file('word/_rels/document.xml.rels', docRelsXml);
  zip.file('docProps/core.xml', coreXml);

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

function parseXmlAttr(xml, attrName) {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*["']([^"']*)["']`);
  const m = xml && xml.match(re);
  return m ? m[1] : null;
}

function parseRunToHtml(rXml) {
  const rprMatch = rXml.match(/<w:rPr>([\s\S]*?)<\/w:rPr>/);
  const rpr = rprMatch ? rprMatch[1] : '';
  const hasBr = /<w:br(?:\s[^>]*)?\/>/.test(rXml);
  const texts = [];
  const tRe = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
  let tm;
  while ((tm = tRe.exec(rXml))) texts.push(unescapeXml(tm[1]));
  let content = escapeXml(texts.join(''));
  if (hasBr) content += '<br>';
  if (!content) return '';

  const colorMatch = rpr.match(/<w:color[^>]*w:val=["']([0-9a-fA-F]{6})["']/);
  const szMatch = rpr.match(/<w:sz[^>]*w:val=["'](\d+)["']/);
  const styleParts = [];
  if (colorMatch) styleParts.push(`color:#${colorMatch[1]}`);
  if (szMatch) styleParts.push(`font-size:${(Number(szMatch[1]) / 2).toFixed(1)}pt`);
  if (styleParts.length) content = `<span style="${styleParts.join(';')}">${content}</span>`;
  if (/<w:b(?:\s[^>]*)?\/>/.test(rpr) && !/<w:b[^>]*w:val=["'](0|false)["']/.test(rpr)) content = `<strong>${content}</strong>`;
  if (/<w:i(?:\s[^>]*)?\/>/.test(rpr) && !/<w:i[^>]*w:val=["'](0|false)["']/.test(rpr)) content = `<em>${content}</em>`;
  if (/<w:u\s/.test(rpr) && !/<w:u[^>]*w:val=["']none["']/.test(rpr)) content = `<u>${content}</u>`;
  if (/<w:strike(?:\s[^>]*)?\/>/.test(rpr)) content = `<s>${content}</s>`;
  return content;
}

function parseParagraphToInfo(pXml) {
  const pprMatch = pXml.match(/<w:pPr>([\s\S]*?)<\/w:pPr>/);
  const ppr = pprMatch ? pprMatch[1] : '';
  const styleMatch = ppr.match(/<w:pStyle[^>]*w:val=["']([^"']+)["']/);
  const styleVal = styleMatch ? styleMatch[1] : '';
  const jcMatch = ppr.match(/<w:jc[^>]*w:val=["']([^"']+)["']/);
  const alignRaw = jcMatch ? jcMatch[1] : '';
  const align = alignRaw === 'both' ? 'justify' : (alignRaw || '');
  const numIdMatch = ppr.match(/<w:numId[^>]*w:val=["'](\d+)["']/);
  const numId = numIdMatch ? numIdMatch[1] : null;

  let inner = '';
  const rRe = /<w:r(?:\s[^>]*)?>([\s\S]*?)<\/w:r>/g;
  let rm;
  while ((rm = rRe.exec(pXml))) inner += parseRunToHtml(rm[1]);

  let tag = 'p';
  if (/^Heading1$/i.test(styleVal) || /^heading\s*1$/i.test(styleVal)) tag = 'h1';
  else if (/^Heading2$/i.test(styleVal) || /^heading\s*2$/i.test(styleVal)) tag = 'h2';
  else if (/^Heading3$/i.test(styleVal) || /^heading\s*3$/i.test(styleVal)) tag = 'h3';
  else if (/^Quote$/i.test(styleVal)) tag = 'blockquote';

  const alignStyle = align && align !== 'left' ? ` style="text-align:${align};"` : '';
  return { tag, alignStyle, numId, inner };
}

async function importDocxBufferToHtml(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) throw new Error('Invalid .docx archive: missing word/document.xml');
  const docXml = await docFile.async('string');

  const bodyMatch = docXml.match(/<w:body>([\s\S]*?)<\/w:body>/);
  const bodyXml = bodyMatch ? bodyMatch[1] : docXml;

  // Detect ordered vs unordered numbering definitions
  const orderedNumIds = new Set();
  const numFile = zip.file('word/numbering.xml');
  if (numFile) {
    const numXml = await numFile.async('string');
    const abstractFmt = {};
    const aRe = /<w:abstractNum[^>]*w:abstractNumId=["'](\d+)["'][^>]*>([\s\S]*?)<\/w:abstractNum>/g;
    let am;
    while ((am = aRe.exec(numXml))) {
      const fmt = (am[2].match(/<w:numFmt[^>]*w:val=["']([^"']+)["']/) || [])[1] || 'bullet';
      abstractFmt[am[1]] = fmt;
    }
    const nRe = /<w:num[^>]*w:numId=["'](\d+)["'][^>]*>([\s\S]*?)<\/w:num>/g;
    let nm;
    while ((nm = nRe.exec(numXml))) {
      const aid = (nm[2].match(/<w:abstractNumId[^>]*w:val=["'](\d+)["']/) || [])[1];
      if (aid && ['decimal', 'lowerLetter', 'upperLetter', 'lowerRoman', 'upperRoman'].includes(abstractFmt[aid])) {
        orderedNumIds.add(nm[1]);
      }
    }
  }

  // Parse page setup
  const page = { size: 'A4', orientation: 'portrait', margins: { top: 2, bottom: 2, left: 2, right: 2 } };
  const pgSzMatch = bodyXml.match(/<w:pgSz([^>]*)\/>/);
  if (pgSzMatch) {
    const orient = parseXmlAttr(pgSzMatch[1], 'w:orient');
    const w = Number(parseXmlAttr(pgSzMatch[1], 'w:w') || 11906);
    const h = Number(parseXmlAttr(pgSzMatch[1], 'w:h') || 16838);
    page.orientation = (orient === 'landscape' || w > h) ? 'landscape' : 'portrait';
    const maxDim = Math.max(w, h);
    if (Math.abs(maxDim - 15840) < 400) page.size = 'Letter';
    else if (Math.abs(maxDim - 20160) < 400) page.size = 'Legal';
    else if (Math.abs(maxDim - 11906) < 400) page.size = 'A5';
    else page.size = 'A4';
  }
  const pgMarMatch = bodyXml.match(/<w:pgMar([^>]*)\/>/);
  if (pgMarMatch) {
    const conv = (tw) => tw ? Number(((Number(tw) / 1440) * 2.54).toFixed(2)) : 2;
    page.margins = {
      top: conv(parseXmlAttr(pgMarMatch[1], 'w:top')),
      bottom: conv(parseXmlAttr(pgMarMatch[1], 'w:bottom')),
      left: conv(parseXmlAttr(pgMarMatch[1], 'w:left')),
      right: conv(parseXmlAttr(pgMarMatch[1], 'w:right'))
    };
  }

  // Extract top-level <w:p> and <w:tbl> blocks in order
  const htmlParts = [];
  let openList = null;
  const closeList = () => {
    if (openList) {
      htmlParts.push(`</${openList}>`);
      openList = null;
    }
  };

  const blockRe = /<w:tbl>[\s\S]*?<\/w:tbl>|<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>|<w:p\s*\/>/g;
  let bm;
  while ((bm = blockRe.exec(bodyXml))) {
    const chunk = bm[0];
    if (chunk.startsWith('<w:tbl>')) {
      closeList();
      let tableHtml = '<table>';
      const trRe = /<w:tr(?:\s[^>]*)?>([\s\S]*?)<\/w:tr>/g;
      let trm;
      let rowIdx = 0;
      while ((trm = trRe.exec(chunk))) {
        tableHtml += '<tr>';
        const tcRe = /<w:tc(?:\s[^>]*)?>([\s\S]*?)<\/w:tc>/g;
        let tcm;
        while ((tcm = tcRe.exec(trm[1]))) {
          const cellPs = [];
          const cpRe = /<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g;
          let cpm;
          while ((cpm = cpRe.exec(tcm[1]))) {
            cellPs.push(parseParagraphToInfo(cpm[0]).inner);
          }
          const cellTag = rowIdx === 0 ? 'th' : 'td';
          tableHtml += `<${cellTag}>${cellPs.join('<br>')}</${cellTag}>`;
        }
        tableHtml += '</tr>';
        rowIdx++;
      }
      tableHtml += '</table>';
      htmlParts.push(tableHtml);
    } else if (chunk.startsWith('<w:p')) {
      const info = parseParagraphToInfo(chunk);
      if (info.numId) {
        const listTag = orderedNumIds.has(info.numId) ? 'ol' : 'ul';
        if (openList !== listTag) {
          closeList();
          htmlParts.push(`<${listTag}>`);
          openList = listTag;
        }
        htmlParts.push(`<li${info.alignStyle}>${info.inner || '<br>'}</li>`);
      } else {
        closeList();
        htmlParts.push(`<${info.tag}${info.alignStyle}>${info.inner || '<br>'}</${info.tag}>`);
      }
    }
  }
  closeList();

  return {
    html: htmlParts.join('\n') || '<p><br></p>',
    page
  };
}

module.exports = {
  exportHtmlToDocxBuffer,
  importDocxBufferToHtml,
  PAPER_TWIPS
};
