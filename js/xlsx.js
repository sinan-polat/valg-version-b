/* Runde 10: lille, afhængighedsfri .xlsx-skriver til «Hent sammenligningen (Excel)».
   Et rigtigt regneark (ikke CSV) kan have titel, kolonnebredder, fed overskrift, frosne rækker,
   talformater og filtre – så arket er til at læse, når det åbnes.
   Brug: XLSX.blob([{ name, widths, rows, merges, freeze, freezeCol, filter, table, cf, printTitles }]) → Blob
   eller XLSX.report({ title, subtitle, info, notes, head, rows }) → Blob – et færdigt regneark med fanerne
   «Overblik» (læsevenlig), «Data» (Excel-tabel klar til filtre og pivottabeller) og, når der er flere områder,
   «Andel pr. område» og «Mandater pr. område» (et område pr. række, et parti pr. kolonne – til rapporter).
   Celle: tal, tekst, null (tom) eller { v, s } hvor s er et stilnavn (se STY) eller { fill:'#RRGGBB' } for en partifarve. */
(function () {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };

  /* farver og typografi følger prototypen (mørkeblå #0F1E3A, lys #E7EBF3) */
  const NAVY = 'FF0F1E3A', SOFT = 'FFE7EBF3', MUTED = 'FF46536B';
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ink = hex => { const L = lum(hex); return (L + 0.05) / (lum('#0F1E3A') + 0.05) > 1.05 / (L + 0.05) ? NAVY : 'FFFFFFFF'; };

  // fonts: 0 normal, 1 fed, 2 titel, 3 grå lille, 4 fed hvid, 5 fed mørk, 6 fed mellem (afsnit)
  const FONTS = [
    '<font><sz val="11"/><color rgb="FF0F1E3A"/><name val="Calibri"/><family val="2"/></font>',
    '<font><b/><sz val="11"/><color rgb="FF0F1E3A"/><name val="Calibri"/><family val="2"/></font>',
    '<font><b/><sz val="16"/><color rgb="FF0F1E3A"/><name val="Calibri"/><family val="2"/></font>',
    `<font><sz val="10"/><color rgb="${MUTED}"/><name val="Calibri"/><family val="2"/></font>`,
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>',
    `<font><b/><sz val="11"/><color rgb="${NAVY}"/><name val="Calibri"/><family val="2"/></font>`,
    '<font><b/><sz val="12"/><color rgb="FF0F1E3A"/><name val="Calibri"/><family val="2"/></font>',
  ];
  const NUMFMTS = { 165: '0.0', 166: '+0;-0;0', 167: '+0.0;-0.0;0.0', 168: '#,##0.00', 169: '0.00', 170: '+0.00;-0.00;0.00' };
  // [font, fill('navy'|'soft'|hex|null), border(0 ingen,1 bund,2 top), numFmt, align]
  const STY = {
    text: [0], bold: [1], title: [2], note: [3], section: [6],
    head: [1, 'soft', 1, 0, 'wrapc'], headl: [1, 'soft', 1, 0, 'wrapl'], group: [4, 'navy', 0, 0, 'wrapc'], groupl: [4, 'navy', 0, 0, 'left'],
    th: [4, 'navy', 0, 0, 'wrapl'], thc: [4, 'navy', 0, 0, 'wrapc'], key: [3, null, 0, 0, 'top'], val: [1, null, 0, 0, 'topwrap'], wrap: [0, null, 0, 0, 'topwrap'], dec: [0, null, 0, 168],
    int: [0, null, 0, 3], pct: [0, null, 0, 165], pct2: [0, null, 0, 169], dpct2: [0, null, 0, 170], dint: [0, null, 0, 166], dpct: [0, null, 0, 167], seat: [1, null, 0, 0],
    tText: [1, null, 2], tInt: [1, null, 2, 3], tPct: [1, null, 2, 165], tSeat: [1, null, 2, 0], tDint: [1, null, 2, 166], tBlank: [1, null, 2],
  };

  function build(sheets) {
    const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
    const fillIx = {}; const fillOf = rgb => { if (!(rgb in fillIx)) { fillIx[rgb] = fills.length; fills.push(`<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/><bgColor indexed="64"/></patternFill></fill>`); } return fillIx[rgb]; };
    const xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']; const xfIx = {};
    const xfOf = (font, fill, border, fmt, align) => {
      const fi = fill === 'navy' ? fillOf(NAVY) : fill === 'soft' ? fillOf(SOFT) : fill ? fillOf('FF' + fill.slice(1).toUpperCase()) : 0;
      const key = [font, fi, border || 0, fmt || 0, align || ''].join('|');
      if (!(key in xfIx)) {
        const al = align === 'center' ? '<alignment horizontal="center" vertical="center"/>' : align === 'left' ? '<alignment horizontal="left" vertical="center"/>'
          : align === 'top' ? '<alignment vertical="top"/>' : align === 'topwrap' ? '<alignment vertical="top" wrapText="1"/>'
          : align === 'wrapc' ? '<alignment horizontal="center" vertical="center" wrapText="1"/>' : align === 'wrapl' ? '<alignment horizontal="left" vertical="center" wrapText="1"/>' : '';
        xfIx[key] = xfs.length;
        xfs.push(`<xf numFmtId="${fmt || 0}" fontId="${font}" fillId="${fi}" borderId="${border || 0}" xfId="0"${fmt ? ' applyNumberFormat="1"' : ''}${font ? ' applyFont="1"' : ''}${fi ? ' applyFill="1"' : ''}${border ? ' applyBorder="1"' : ''}${al ? ' applyAlignment="1">' + al + '</xf>' : '/>'}`);
      }
      return xfIx[key];
    };
    const styleOf = c => {
      if (!c || typeof c !== 'object') return 0;
      if (c.fill) return xfOf(ink(c.fill) === NAVY ? 5 : 4, c.fill, 0, 0, 'center');
      const d = STY[c.s || 'text']; return xfOf(d[0], d[1], d[2], d[3], d[4]);
    };

    const sheetXml = sh => {
      const rowsXml = sh.rows.map((row, r) => {
        const ht = (sh.heights || {})[r];
        const cells = (row || []).map((c, ci) => {
          if (c === null || c === undefined || c === '') return '';
          const v = typeof c === 'object' ? c.v : c, s = styleOf(c), ref = colName(ci) + (r + 1), sa = s ? ` s="${s}"` : '';
          if (v === null || v === undefined || v === '') return `<c r="${ref}"${sa}/>`;
          if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${sa}><v>${v}</v></c>`;
          return `<c r="${ref}"${sa} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
        }).join('');
        return `<row r="${r + 1}"${ht ? ` ht="${ht}" customHeight="1"` : ''}>${cells}</row>`;
      }).join('');
      const fc = sh.freezeCol || 0, fr = sh.freeze || 0, tl = colName(fc) + (fr + 1);
      const pane = fr && fc ? `<pane xSplit="${fc}" ySplit="${fr}" topLeftCell="${tl}" activePane="bottomRight" state="frozen"/><selection pane="topRight"/><selection pane="bottomLeft"/><selection pane="bottomRight" activeCell="${tl}" sqref="${tl}"/>`
        : fr ? `<pane ySplit="${fr}" topLeftCell="A${fr + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${fr + 1}" sqref="A${fr + 1}"/>`
        : fc ? `<pane xSplit="${fc}" topLeftCell="${colName(fc)}1" activePane="topRight" state="frozen"/><selection pane="topRight" activeCell="${colName(fc)}1" sqref="${colName(fc)}1"/>` : '';
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        + `<sheetPr>${sh.tab ? `<tabColor rgb="${sh.tab}"/>` : ''}<pageSetUpPr fitToPage="1"/></sheetPr>`
        + `<sheetViews><sheetView workbookViewId="0"${sh.grid === false ? ' showGridLines="0"' : ''}${sh.tabSelected ? ' tabSelected="1"' : ''}>${pane}</sheetView></sheetViews>`
        + '<sheetFormatPr defaultRowHeight="15"/>'
        + (sh.widths ? '<cols>' + sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>' : '')
        + `<sheetData>${rowsXml}</sheetData>`
        + (sh.filter && !sh.table ? `<autoFilter ref="${sh.filter}"/>` : '')
        + (sh.merges && sh.merges.length ? `<mergeCells count="${sh.merges.length}">${sh.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '')
        + (sh.cf || []).map((c, i) => `<conditionalFormatting sqref="${c.ref}"><cfRule type="colorScale" priority="${i + 1}"><colorScale><cfvo type="min"/><cfvo type="max"/><color rgb="FFFFFFFF"/><color rgb="${c.color || 'FF9DB4CC'}"/></colorScale></cfRule></conditionalFormatting>`).join('')
        + `<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${sh.portrait ? 'portrait' : 'landscape'}" fitToWidth="1" fitToHeight="0"/>`
        + `<headerFooter><oddFooter>&amp;L&amp;8Valg.dk (prototype) · Kilde: Danmarks Statistik&amp;R&amp;8Side &amp;P af &amp;N</oddFooter></headerFooter>`
        + (sh.table ? '<tableParts count="1"><tablePart r:id="rId1"/></tableParts>' : '')
        + '</worksheet>';
    };
    const sheetFiles = sheets.map(sheetXml); // bygges før styles, så alle stilarter er registreret
    /* Excel-tabeller (Indsæt > Tabel): stribede rækker, filtre og navne, man kan bruge i formler og pivottabeller */
    let tn = 0; const used = {};
    const tables = sheets.map(sh => {
      if (!sh.table || !sh.filter) return null;
      const id = ++tn, hdr = sh.rows[0].map(c => String(c && typeof c === 'object' ? c.v : c));
      let base = String(sh.table.name || sh.name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/æ/gi, 'ae').replace(/ø/gi, 'oe').replace(/å/gi, 'aa').replace(/[^A-Za-z0-9_]/g, '_').replace(/^([^A-Za-z_])/, '_$1').slice(0, 200) || 'Tabel';
      if (/^[A-Za-z]{1,3}\d+$/.test(base) || /^[RC]$/i.test(base)) base = 'T_' + base;
      while (used[base.toLowerCase()]) base += '_' + id; used[base.toLowerCase()] = 1;
      return { id, xml: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        + `<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="${id}" name="${base}" displayName="${base}" ref="${sh.filter}" totalsRowShown="0" headerRowDxfId="0">`
        + `<autoFilter ref="${sh.filter}"/><tableColumns count="${hdr.length}">${hdr.map((t, i) => `<tableColumn id="${i + 1}" name="${esc(t)}"/>`).join('')}</tableColumns>`
        + `<tableStyleInfo name="${sh.table.style || 'TableStyleLight1'}" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>` };
    });
    const qName = s => `'${esc(s.name.slice(0, 31)).replace(/'/g, "''")}'`;
    const defNames = sheets.map((s, i) => (s.filter && !s.table ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${qName(s)}!${s.filter.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')}</definedName>` : '')
      + (s.printTitles ? `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">${qName(s)}!$${s.printTitles}:$${s.printTitles}</definedName>` : '')).join('');

    const files = {
      '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'
        + sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
        + tables.filter(Boolean).map(t => `<Override PartName="/xl/tables/table${t.id}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>`).join('') + '</Types>',
      '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>',
      /* runde 12: dokumentegenskaber med, så filen åbner uden advarsler i flere versioner af Excel (filen åbnede ikke ved demoen 1.12, 1:49–2:16) */
      'docProps/core.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Valgtal – Valg.dk (prototype)</dc:title><dc:creator>Valg.dk (prototype)</dc:creator>'
        + `<dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:modified></cp:coreProperties>`,
      'docProps/app.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Excel</Application></Properties>',
      'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'
        + sheets.map((s, i) => `<sheet name="${esc(s.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets>'
        + (defNames ? '<definedNames>' + defNames + '</definedNames>' : '')
        + '</workbook>',
      'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')
        + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
      'xl/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        + `<numFmts count="${Object.keys(NUMFMTS).length}">${Object.entries(NUMFMTS).map(([k, v]) => `<numFmt numFmtId="${k}" formatCode="${esc(v)}"/>`).join('')}</numFmts>`
        + `<fonts count="${FONTS.length}">${FONTS.join('')}</fonts>`
        + `<fills count="${fills.length}">${fills.join('')}</fills>`
        + '<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>'
        + `<border><left/><right/><top/><bottom style="thin"><color rgb="${NAVY}"/></bottom><diagonal/></border>`
        + `<border><left/><right/><top style="thin"><color rgb="${NAVY}"/></top><bottom/><diagonal/></border></borders>`
        + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        + `<cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>`
        + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
        /* dxf 0: tabellernes overskrift – mørkeblå med hvid, fed tekst (samme som prototypen) */
        + `<dxfs count="1"><dxf><font><b/><color rgb="FFFFFFFF"/></font><fill><patternFill patternType="solid"><fgColor rgb="${NAVY}"/><bgColor rgb="${NAVY}"/></patternFill></fill></dxf></dxfs>`
        + '</styleSheet>',
    };
    sheetFiles.forEach((x, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = x; });
    tables.forEach((t, i) => { if (!t) return; files[`xl/tables/table${t.id}.xml`] = t.xml;
      files[`xl/worksheets/_rels/sheet${i + 1}.xml.rels`] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table${t.id}.xml"/></Relationships>`; });
    return zip(files);
  }

  /* ZIP uden komprimering (STORE) – nok til et lille regneark */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
    Object.keys(files).forEach(name => {
      const nb = enc.encode(name), data = enc.encode(files[name]), crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, dt, true); lh.setUint16(12, dd, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nb.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), nb, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dt, true); ch.setUint16(14, dd, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), nb);
      off += 30 + nb.length + data.length;
    });
    const csize = central.reduce((t, a) => t + a.length, 0), n = Object.keys(files).length;
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, n, true); end.setUint16(10, n, true); end.setUint32(12, csize, true); end.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* ================= XLSX.report: ét fælles, læsevenligt regneark til alle «Hent til Excel»-knapper =================
     meta = { title, subtitle, info: [[etiket, værdi]], notes: [tekst], head: [...], rows: [[...]], types?: [...], valg? }
     Kolonnetyper gættes ud fra overskriften, hvis types mangler: text, int (#.##0), pct (0,0), dint (+0), dpct (+0,0), dec. */
  const typeOf = (t, vals) => {
    const nums = vals.filter(v => v !== '' && v != null);
    if (!nums.length || nums.some(v => typeof v !== 'number')) return 'text';
    if (/ændring|forskel/i.test(t)) return /andel|procentpoint|%/i.test(t) ? 'dpct' : 'dint';
    if (/andel|%|deltagelse|procent/i.test(t)) return 'pct';
    return nums.every(v => Number.isInteger(v)) ? 'int' : 'dec';
  };
  const shown = (v, ty) => v === '' || v == null ? '' : ty === 'int' ? Math.round(v).toLocaleString('da-DK') : ty === 'pct' || ty === 'dpct' ? (+v).toFixed(1) + '  ' : String(v);
  const fitW = (head, rows, types, min, max) => head.map((t, i) => {
    const longest = rows.reduce((m, r) => Math.max(m, shown(r[i], types[i]).length), 0);
    const words = String(t).split(/\s+/).reduce((m, w) => Math.max(m, w.length), 0); /* overskriften må gerne bryde */
    return Math.max(min || 7, Math.min(max || 42, Math.max(longest + 2, words + 3, Math.ceil(String(t).length / 2) + 2)));
  });
  const uniq = head => { const seen = {}; return head.map(t => { let n = String(t || 'Kolonne').trim() || 'Kolonne', k = n, i = 2; while (seen[k.toLowerCase()]) k = `${n} (${i++})`; seen[k.toLowerCase()] = 1; return k; }); };

  /* en Excel-tabel: overskrift i række 1, fast overskrift, filtre, stribede rækker og talformater */
  function tableSheet(name, head, rows, types, o) {
    o = o || {}; head = uniq(head);
    let ty = types || head.map((t, i) => typeOf(t, rows.map(r => r[i])));
    /* rå data: andele vises med de to decimaler, der står i filen – ellers kan Excel runde 1,05 op til 1,1, mens siden viser 1,0 */
    if (o.raw !== false) ty = ty.map(t => t === 'pct' ? 'pct2' : t === 'dpct' ? 'dpct2' : t);
    const n = Math.max(rows.length, 1), ref = `A1:${colName(head.length - 1)}${n + 1}`;
    const body = rows.length ? rows : [head.map(() => '')];
    return { name, widths: o.widths || fitW(head, rows, ty, 8, o.max || 42), freeze: 1, freezeCol: o.freezeCol || 0, filter: ref, table: { name: o.tname || name }, printTitles: 1, tab: o.tab,
      heights: { 0: head.some(t => String(t).length > 14) ? 32 : 20 }, cf: o.cf,
      rows: [head.map((t, i) => ({ v: t, s: ty[i] === 'text' ? 'th' : 'thc' }))].concat(body.map(r => r.map((v, i) => v === '' || v == null ? null : { v, s: ty[i] === 'text' ? 'text' : ty[i] }))) };
  }

  function report(meta) {
    const D = window.DATA || { parties: {} }, P = D.parties || {};
    const head = meta.head.slice(), rows = meta.rows || [];
    const types = meta.types || head.map((t, i) => typeOf(t, rows.map(r => r[i])));
    const ix = re => head.findIndex(t => re.test(String(t)));
    const iP = ix(/^(Parti|Svar|Listebogstav)$/i), iN = ix(/^(Partinavn|Svar \(tekst\)|Parti \(navn\))$/i), iV = ix(/^Stemmer$/i), iS = ix(/^Andel/i), iM = ix(/^Mandater$/i);
    const AREA = ['Område', 'Afstemningsområde', 'Afstemningssted', 'Kommune', 'Opstillingskreds', 'Storkreds', 'Landsdel', 'Region'];
    const areaCol = AREA.map(n => head.findIndex((t, i) => types[i] === 'text' && String(t).toLowerCase() === n.toLowerCase())).find(i => i >= 0) ?? -1;
    const pname = p => (P[p] && P[p].name) || (iN >= 0 ? (rows.find(r => r[iP] === p) || [])[iN] : '') || p;
    const today = new Date().toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric' });
    const sheets = [];

    /* ---- fane 1: Overblik ---- */
    const ov = [], merges = [], W = 7;
    const line = (v, s, h) => { ov.push([{ v, s }]); merges.push(`A${ov.length}:${colName(W - 1)}${ov.length}`); return ov.length; };
    line(meta.title || 'Valgtal', 'title');
    if (meta.subtitle) line(meta.subtitle, 'note');
    ov.push([]);
    const areas = areaCol >= 0 ? [...new Set(rows.map(r => r[areaCol]).filter(v => v !== '' && v != null))] : [];
    const info = (meta.info || []).concat([['Kilde', 'Danmarks Statistik (Statistikbanken)'], ['Hentet', `${today} fra Valg.dk (prototype)`], ['Fanen «Data»', `${rows.length.toLocaleString('da-DK')} rækker · ${head.length} kolonner`]]);
    info.forEach(([k, v]) => { ov.push([{ v: k, s: 'key' }, { v, s: 'val' }]); merges.push(`B${ov.length}:${colName(W - 1)}${ov.length}`); });

    /* nøgletal pr. parti, lagt sammen over alle områder i filen – med partifarver, så arket er til at læse med det samme */
    let sumHeadRow = 0;
    const countMode = iP >= 0 && iV < 0 && iM < 0;
    if (countMode) {
      const cnt = {}; rows.forEach(r => { const p = r[iP]; if (p !== '' && p != null) cnt[p] = (cnt[p] || 0) + 1; });
      const list = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x]), all = rows.length;
      ov.push([]); line('Antal pr. parti', 'section');
      ov.push([{ v: 'Parti', s: 'thc' }, { v: '', s: 'th' }, { v: 'Antal', s: 'thc' }, { v: 'Andel (%)', s: 'thc' }]); sumHeadRow = ov.length;
      list.forEach(p => { const col = P[p] && P[p].color; ov.push([col ? { v: p, fill: col } : { v: p, s: 'bold' }, { v: pname(p), s: 'text' }, { v: cnt[p], s: 'int' }, { v: +(cnt[p] / all * 100).toFixed(2), s: 'pct' }]); });
      ov.push([{ v: 'I alt', s: 'tText' }, { v: '', s: 'tBlank' }, { v: all, s: 'tInt' }, { v: 100, s: 'tPct' }]);
    }
    if (iP >= 0 && (iV >= 0 || iM >= 0)) {
      const agg = {};
      rows.forEach(r => { const p = r[iP]; if (p === '' || p == null) return; const a = agg[p] || (agg[p] = { v: 0, m: 0, hasM: false });
        if (iV >= 0 && typeof r[iV] === 'number') a.v += r[iV]; if (iM >= 0 && typeof r[iM] === 'number') { a.m += r[iM]; a.hasM = true; } });
      const list = Object.keys(agg).sort((x, y) => (agg[y].m - agg[x].m) || (agg[y].v - agg[x].v));
      const tot = list.reduce((t, p) => t + agg[p].v, 0), hasM = list.some(p => agg[p].hasM), mt = list.reduce((t, p) => t + agg[p].m, 0);
      const one = areas.length <= 1 && iS >= 0;
      ov.push([]); line(areas.length > 1 ? `Nøgletal pr. parti – alle ${areas.length} områder i filen lagt sammen` : 'Nøgletal pr. parti', 'section');
      const h2 = [{ v: iP >= 0 && /svar/i.test(head[iP]) ? 'Svar' : 'Parti', s: 'thc' }, { v: '', s: 'th' }];
      if (iV >= 0) h2.push({ v: 'Stemmer', s: 'thc' }, { v: 'Andel (%)', s: 'thc' });
      if (hasM) h2.push({ v: 'Mandater', s: 'thc' });
      ov.push(h2); sumHeadRow = ov.length;
      list.forEach(p => {
        const col = P[p] && P[p].color, r = [col ? { v: p, fill: col } : { v: p, s: 'bold' }, { v: pname(p), s: 'text' }];
        if (iV >= 0) r.push({ v: agg[p].v, s: 'int' }, { v: tot ? agg[p].v / tot * 100 : (one ? (rows.find(x => x[iP] === p) || [])[iS] : ''), s: 'pct' });
        if (hasM) r.push({ v: agg[p].m, s: 'seat' });
        ov.push(r);
      });
      const t = [{ v: 'I alt', s: 'tText' }, { v: '', s: 'tBlank' }];
      if (iV >= 0) t.push({ v: tot, s: 'tInt' }, { v: tot ? 100 : '', s: 'tPct' });
      if (hasM) t.push({ v: mt, s: 'tSeat' });
      ov.push(t);
    }
    sheets.push({ name: 'Overblik' }); /* fyldes ud til sidst, når vi ved, hvilke faner der er */
    /* ---- fane 2: Data (lang form) ---- */
    sheets.push(tableSheet('Data', head, rows, types, { tname: 'Valgdata' }));

    /* ---- fane 3–4: brede tabeller til rapporter ---- */
    if (areas.length > 1 && iP >= 0) {
      const tot = {}; rows.forEach(r => { const p = r[iP]; if (p == null || p === '') return; tot[p] = (tot[p] || 0) + (iV >= 0 && typeof r[iV] === 'number' ? r[iV] : iM >= 0 && typeof r[iM] === 'number' ? r[iM] : 1); });
      const ps = Object.keys(tot).sort((x, y) => tot[y] - tot[x]);
      const key = {}; rows.forEach(r => { key[r[areaCol] + '\u0001' + r[iP]] = r; });
      const wide = (name, tname, valOf, ty, color) => {
        const hd = [head[areaCol]].concat(ps.map(p => `${p} ${pname(p)}`.trim()));
        const body = areas.map(a => [a].concat(ps.map(p => { const r = key[a + '\u0001' + p]; const v = r ? valOf(r, a) : ''; return v === '' || v == null ? '' : v; })));
        if (ty === 'int') { hd.push('I alt'); body.forEach(r => r.push(r.slice(1).reduce((t, v) => t + (typeof v === 'number' ? v : 0), 0))); }
        const tys = ['text'].concat(hd.slice(1).map(() => ty));
        const n = areas.length + 1;
        const pw = hd.slice(1).map(t => Math.min(18, Math.max(11, ...String(t).split(/\s+/).map(w => w.length + 2))));
        /* farveskala pr. kolonne: man ser med det samme, hvor hvert parti står stærkest */
        const cf = ps.map((p, i) => ({ ref: `${colName(i + 1)}2:${colName(i + 1)}${n}`, color }));
        return tableSheet(name, hd, body, tys, { raw: false, freezeCol: 1, tname, widths: [Math.min(32, Math.max(14, ...areas.map(a => String(a).length + 2)))].concat(pw), cf });
      };
      const valid = {}; if (iV >= 0) rows.forEach(r => { valid[r[areaCol]] = (valid[r[areaCol]] || 0) + (typeof r[iV] === 'number' ? r[iV] : 0); });
      if (iS >= 0 || iV >= 0) sheets.push(wide('Andel pr. område', 'AndelPrOmraade', (r, a) => iV >= 0 && valid[a] && typeof r[iV] === 'number' ? r[iV] / valid[a] * 100 : iS >= 0 && typeof r[iS] === 'number' ? r[iS] : '', 'pct', 'FF8FA9C4'));
      if (iM >= 0 && rows.some(r => typeof r[iM] === 'number')) sheets.push(wide('Mandater pr. område', 'MandaterPrOmraade', r => r[iM], 'int', 'FFC9B458'));
    }
    ov.push([]); line('Sådan bruger du filen', 'section');
    const per = head.some(t => /^kandidat$/i.test(t)) ? 'kandidat' : iP >= 0 && areaCol >= 0 ? 'parti og område' : iP >= 0 ? 'parti' : areaCol >= 0 ? String(head[areaCol]).toLowerCase() : 'linje';
    const tabs = [`«Data» er en Excel-tabel med én række pr. ${per}. Brug pilene i overskriften til at filtrere og sortere, eller vælg Indsæt › Pivottabel.`];
    const wn = sheets.slice(2).map(x => `«${x.name}»`);
    if (wn.length) tabs.push(wn.join(' og ') + (wn.length > 1 ? ' har' : ' har') + ' ét område pr. række og ét parti pr. kolonne – klar til at kopiere ind i en rapport. Farven viser, hvor partiet står stærkest.');
    (meta.notes || []).concat(tabs, ['Tal er gemt som rigtige tal (ikke tekst), så de kan bruges direkte i formler.', 'Prototype til bachelorprojekt – ikke den officielle Valg.dk.']).forEach(n => { const r = line('• ' + n, 'wrap'); });
    const ovHeights = { 0: 26 };
    ov.forEach((r, i) => { const c = r[0]; if (c && c.s === 'wrap') ovHeights[i] = String(c.v).length > 190 ? 44 : String(c.v).length > 95 ? 30 : 16; if (c && c.s === 'key') { const v = String((r[1] || {}).v || ''); if (v.length > 80) ovHeights[i] = 30; } });
    if (sumHeadRow) ovHeights[sumHeadRow - 1] = 22;
    sheets[0] = Object.assign(sheets[0], { widths: [16, 30, 13, 11, 11, 11, 11], rows: ov, merges, grid: false, tabSelected: true, heights: ovHeights, portrait: true, tab: 'FF0F1E3A' });

    sheets.forEach(s => { s.heights = s.heights || {}; if (s.table) s.heights[0] = Math.max(s.heights[0] || 20, s.rows[0].some(c => String(c.v).length > 12) ? 48 : 20); });
    return build(sheets);
  }

  window.XLSX = { blob: build, col: colName, report, table: tableSheet };

  /* fælles «Hent til Excel»: titel og undertitel tages fra siden, hvis de ikke gives */
  window.xlDownload = function (name, head, rows, meta) {
    meta = meta || {};
    const main = document.getElementById('main') || document;
    const h1 = main.querySelector('h1'), lead = main.querySelector('.lead, .dlede, .sub');
    const title = meta.title || (h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : document.title);
    const subtitle = meta.subtitle || (lead ? lead.textContent.replace(/\s+/g, ' ').trim() : '');
    let blob;
    try { blob = report(Object.assign({ title, subtitle, head, rows }, meta)); }
    catch (e) { console.error(e); blob = new Blob(['\ufeff' + [head].concat(rows).map(r => r.map(v => typeof v === 'number' ? String(v).replace('.', ',') : '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }); name = name.replace(/\.xlsx$/, '.csv'); }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    try { if (window.VH && window.VH.log) window.VH.log('export', name); } catch (e) { /* ignorer */ }
  };
})();
