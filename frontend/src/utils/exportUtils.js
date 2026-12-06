import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/* ------------------------------------------------------------------ */
/*  Konfigurasi & helper bersama                                        */
/* ------------------------------------------------------------------ */

const APP_NAME = "SISPATA";
const EMPTY_MSG = "Tidak ada data untuk diekspor.";

const COLORS = {
  primary: "183D32", // Forest Green
  primaryRgb: [24, 61, 50],
  sandRgb: [185, 154, 107],
  zebra: "F5F7F4",
  zebraRgb: [245, 247, 244],
  border: "D5DBD2",
  borderRgb: [213, 219, 210],
  text: "1F2937",
  textRgb: [31, 41, 55],
  mutedRgb: [107, 114, 128],
};

const formatTimestamp = (d = new Date()) =>
  d.toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatBytes = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const isNumeric = (v) => typeof v === "number" && Number.isFinite(v);

const cleanValue = (v) => {
  if (v === null || v === undefined || v === "") return "-";
  if (v instanceof Date) return formatTimestamp(v);
  if (typeof v === "object") return JSON.stringify(v);
  return v;
};

// Gabungkan semua key dari seluruh baris (bukan hanya baris pertama)
const getKeys = (rows) => {
  const set = new Set();
  rows.forEach((r) => Object.keys(r).forEach((k) => set.add(k)));
  return [...set];
};

/**
 * Siapkan struktur tabel: kolom, isi baris, dan penanda kolom numerik.
 * Menambahkan kolom "No" otomatis agar laporan terlihat resmi.
 */
const prepareTable = (rows, numbering = true) => {
  const keys = getKeys(rows);
  const columns = numbering ? ["No", ...keys] : keys;
  const body = rows.map((r, i) => {
    const vals = keys.map((k) => cleanValue(r[k]));
    return numbering ? [i + 1, ...vals] : vals;
  });
  const numeric = columns.map(
    (_, ci) =>
      body.some((row) => isNumeric(row[ci])) &&
      body.every((row) => isNumeric(row[ci]) || row[ci] === "-"),
  );
  return { columns, body, numeric };
};

/**
 * Normalisasi input menjadi daftar "section" { name, title?, rows }.
 * - options.sections diisi  -> multi sheet / multi tabel
 * - selain itu              -> 1 section dari `data`
 */
const normalizeSections = (data, options = {}, defaultName = "Laporan") => {
  const raw = options.sections?.length
    ? options.sections
    : [{ name: options.sheetName || defaultName, rows: data }];
  const valid = raw.filter((s) => Array.isArray(s.rows) && s.rows.length > 0);
  if (valid.length === 0) throw new Error(EMPTY_MSG);
  return valid;
};

const sectionHeading = (section, options, fallback) => {
  const base = options.title || fallback;
  return section.title ? `${base} — ${section.title}` : base;
};

const safeSheetName = (name) =>
  String(name || "Laporan")
    .replace(/[\\/?*[\]:]/g, "-")
    .slice(0, 31);

const buildMeta = (options, totalRows) => [
  ...(options.meta || []).map(([k, v]) => [k, String(v)]),
  ["Dicetak pada", formatTimestamp()],
  ["Total data", `${totalRows.toLocaleString("id-ID")} baris`],
];

/* ------------------------------------------------------------------ */
/*  EXCEL                                                               */
/* ------------------------------------------------------------------ */

/**
 * @param {Array<object>} data     Data baris (boleh null jika memakai options.sections)
 * @param {string} filename        Nama file tanpa ekstensi
 * @param {object} options
 *   - title:     Judul laporan
 *   - sheetName: Nama sheet (single sheet)
 *   - meta:      [["Periode","1 Jan - 30 Jan"], ...] ditampilkan di bawah judul
 *   - sections:  [{ name, title?, rows }] untuk multi-sheet
 *   - numbering: tambah kolom "No" (default true)
 * @returns {Promise<string>} ukuran file (mis. "12.4 KB")
 */
export const exportToExcel = async (data, filename, options = {}) => {
  const sections = normalizeSections(data, options, "Laporan");
  const numbering = options.numbering !== false;
  const grandTotal = sections.reduce((s, x) => s + x.rows.length, 0);

  const wb = new ExcelJS.Workbook();
  wb.creator = APP_NAME;
  wb.created = new Date();

  const thin = { style: "thin", color: { argb: `FF${COLORS.border}` } };
  const borders = { top: thin, left: thin, bottom: thin, right: thin };

  sections.forEach((section) => {
    const { columns, body, numeric } = prepareTable(section.rows, numbering);
    const colCount = columns.length;
    const ws = wb.addWorksheet(safeSheetName(section.name), {
      views: [{ showGridLines: false }],
    });

    // ---- Banner (judul & subjudul) ----
    const addBanner = (text, { size, bold, color, fill, height }) => {
      const row = ws.addRow([text]);
      if (colCount > 1) ws.mergeCells(row.number, 1, row.number, colCount);
      const cell = row.getCell(1);
      cell.font = {
        name: "Calibri",
        size,
        bold,
        color: { argb: `FF${color}` },
      };
      cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      if (fill) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: `FF${fill}` },
        };
      }
      row.height = height;
    };

    addBanner(sectionHeading(section, options, "Laporan"), {
      size: 16,
      bold: true,
      color: "FFFFFF",
      fill: COLORS.primary,
      height: 32,
    });
    addBanner(`Sistem Informasi ${APP_NAME}`, {
      size: 10,
      bold: false,
      color: "D9E4DD",
      fill: COLORS.primary,
      height: 20,
    });

    // ---- Metadata ----
    ws.addRow([]);
    buildMeta(options, section.rows.length).forEach(([label, value]) => {
      addBanner(`${label}: ${value}`, {
        size: 10,
        bold: false,
        color: "4B5563",
        height: 16,
      });
    });
    ws.addRow([]);

    // ---- Header tabel ----
    const headerRow = ws.addRow(columns);
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
      cell.font = {
        name: "Calibri",
        size: 11,
        bold: true,
        color: { argb: "FFFFFFFF" },
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: `FF${COLORS.primary}` },
      };
      cell.alignment = {
        vertical: "middle",
        horizontal: "center",
        wrapText: true,
      };
      cell.border = borders;
    });
    const headerNum = headerRow.number;

    // ---- Isi tabel ----
    body.forEach((vals, idx) => {
      const row = ws.addRow(vals);
      row.eachCell({ includeEmpty: true }, (cell, ci) => {
        cell.font = {
          name: "Calibri",
          size: 10,
          color: { argb: `FF${COLORS.text}` },
        };
        cell.border = borders;
        cell.alignment = {
          vertical: "top",
          horizontal:
            numeric[ci - 1] || (ci === 1 && numbering) ? "center" : "left",
          wrapText: true,
        };
        if (idx % 2 === 1) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: `FF${COLORS.zebra}` },
          };
        }
        if (typeof cell.value === "number" && !(numbering && ci === 1)) {
          cell.numFmt = Number.isInteger(cell.value) ? "#,##0" : "#,##0.00";
        }
      });
    });

    // ---- Lebar kolom otomatis ----
    columns.forEach((col, ci) => {
      const longest = Math.max(
        String(col).length,
        ...body.map((r) => String(r[ci] ?? "").length),
      );
      ws.getColumn(ci + 1).width = Math.min(Math.max(longest + 3, 12), 48);
    });
    if (numbering) ws.getColumn(1).width = 6;

    // ---- Filter, freeze header, & pengaturan cetak ----
    ws.autoFilter = {
      from: { row: headerNum, column: 1 },
      to: { row: headerNum + body.length, column: colCount },
    };
    ws.views = [{ state: "frozen", ySplit: headerNum, showGridLines: false }];
    ws.pageSetup = {
      paperSize: 9, // A4
      orientation: colCount > 6 ? "landscape" : "portrait",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      printTitlesRow: `${headerNum}:${headerNum}`,
      margins: {
        left: 0.5,
        right: 0.5,
        top: 0.6,
        bottom: 0.6,
        header: 0.3,
        footer: 0.3,
      },
    };
    ws.headerFooter.oddFooter = `&L&8${APP_NAME}&R&8Halaman &P dari &N`;
  });

  // Ringkasan total ditulis di metadata tiap sheet; grandTotal dipakai multi-sheet
  void grandTotal;

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(blob, `${filename}.xlsx`);
  return formatBytes(blob.size);
};

/* ------------------------------------------------------------------ */
/*  CSV                                                                 */
/* ------------------------------------------------------------------ */

const csvCell = (value, delimiter) => {
  const v = cleanValue(value);
  let s = String(v);
  // Cegah CSV/formula injection saat dibuka di Excel
  if (typeof v === "string" && /^[=+@]|^-(?!\d|$)/.test(s)) s = `'${s}`;
  if (s.includes(delimiter) || /["\r\n]/.test(s)) {
    s = `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

/**
 * CSV bersih (hanya header kolom + data) agar mudah diolah ulang.
 * - UTF-8 BOM    : karakter Indonesia terbaca benar di Excel
 * - delimiter ";": default, sesuai pengaturan regional Excel Indonesia.
 *                  Gunakan options.delimiter = "," jika dibutuhkan.
 * @returns {string} ukuran file
 */
export const exportToCSV = (data, filename, options = {}) => {
  if (!Array.isArray(data) || data.length === 0) throw new Error(EMPTY_MSG);

  const delimiter = options.delimiter ?? ";";
  const { columns, body } = prepareTable(data, false);

  const lines = [
    columns.map((c) => csvCell(c, delimiter)).join(delimiter),
    ...body.map((row) => row.map((c) => csvCell(c, delimiter)).join(delimiter)),
  ];

  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  saveAs(blob, `${filename}.csv`);
  return formatBytes(blob.size);
};

/* ------------------------------------------------------------------ */
/*  PDF                                                                 */
/* ------------------------------------------------------------------ */

/**
 * @param {Array<object>} data   Data baris (boleh null jika memakai options.sections)
 * @param {string} filename
 * @param {string} title         Judul laporan
 * @param {object} options       { meta, sections, numbering }
 * @returns {string} ukuran file
 */
export const exportToPDF = (
  data,
  filename,
  title = "Laporan",
  options = {},
) => {
  const sections = normalizeSections(data, { ...options, title }, "Laporan");
  const numbering = options.numbering !== false;
  const totalRows = sections.reduce((s, x) => s + x.rows.length, 0);
  const maxCols = Math.max(
    ...sections.map((s) => getKeys(s.rows).length + (numbering ? 1 : 0)),
  );

  const doc = new jsPDF({
    orientation: maxCols > 6 ? "landscape" : "portrait",
    unit: "mm",
    format: "a4",
  });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;

  // ---- Banner halaman pertama ----
  doc.setFillColor(...COLORS.primaryRgb);
  doc.rect(0, 0, pageW, 30, "F");
  doc.setFillColor(...COLORS.sandRgb);
  doc.rect(0, 30, pageW, 1.2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  const titleLines = doc.splitTextToSize(title, pageW - margin * 2);
  doc.text(titleLines[0], margin, 14);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(217, 228, 221);
  doc.text(`Sistem Informasi ${APP_NAME}`, margin, 22);

  // ---- Metadata ----
  let y = 39;
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.mutedRgb);
  buildMeta(options, totalRows).forEach(([label, value]) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label}`, margin, y);
    doc.setFont("helvetica", "normal");
    doc.text(`: ${value}`, margin + 32, y);
    y += 5;
  });
  y += 3;

  const drawRunningHeader = () => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.mutedRgb);
    doc.text(title, margin, 10);
    doc.setDrawColor(...COLORS.borderRgb);
    doc.setLineWidth(0.2);
    doc.line(margin, 13, pageW - margin, 13);
  };

  // ---- Tabel per section ----
  sections.forEach((section, si) => {
    const { columns, body, numeric } = prepareTable(section.rows, numbering);

    // Heading section (hanya jika multi-section atau ada judul section)
    if (sections.length > 1 || section.title) {
      if (y > pageH - 40) {
        doc.addPage();
        y = 22;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...COLORS.primaryRgb);
      doc.text(
        `${si + 1}. ${section.title || section.name} (${section.rows.length} data)`,
        margin,
        y,
      );
      y += 3;
    }

    const columnStyles = {};
    columns.forEach((_, ci) => {
      if (numeric[ci] || (numbering && ci === 0)) {
        columnStyles[ci] = { halign: "center" };
      }
    });
    if (numbering) columnStyles[0] = { halign: "center", cellWidth: 12 };

    autoTable(doc, {
      head: [columns],
      body: body.map((r) =>
        r.map((c) => (isNumeric(c) ? c.toLocaleString("id-ID") : String(c))),
      ),
      startY: y,
      theme: "grid",
      margin: { top: 20, left: margin, right: margin, bottom: 18 },
      showHead: "everyPage",
      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 2.5,
        overflow: "linebreak",
        valign: "middle",
        textColor: COLORS.textRgb,
        lineColor: COLORS.borderRgb,
        lineWidth: 0.1,
      },
      headStyles: {
        fillColor: COLORS.primaryRgb,
        textColor: 255,
        fontStyle: "bold",
        halign: "center",
      },
      alternateRowStyles: { fillColor: COLORS.zebraRgb },
      columnStyles,
      didDrawPage: (d) => {
        if (d.pageNumber > 1) drawRunningHeader();
      },
    });

    y = doc.lastAutoTable.finalY + 10;
  });

  // ---- Footer: nomor halaman "X dari Y" ----
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...COLORS.borderRgb);
    doc.setLineWidth(0.2);
    doc.line(margin, pageH - 12, pageW - margin, pageH - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.mutedRgb);
    doc.text(`${APP_NAME} • ${title}`, margin, pageH - 7);
    doc.text(`Halaman ${i} dari ${pages}`, pageW - margin, pageH - 7, {
      align: "right",
    });
  }

  const blob = doc.output("blob");
  saveAs(blob, `${filename}.pdf`);
  return formatBytes(blob.size);
};
