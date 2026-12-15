import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ShadingType,
} from 'docx';

/**
 * Generator Format Order Kosongan Khusus Customer Format Microsoft Word (.docx)
 * AL HIJAZ GARMENT - AL HIJAZ GARMENT
 * Natively dibuka dengan sempurna di:
 * - WPS Office (Desktop & Mobile / Android / HarmonyOS Huawei / iOS)
 * - Microsoft Word (Windows / Mac / Office 365)
 * - Google Docs (Google Drive Import)
 */

const borderGray = { style: BorderStyle.SINGLE, size: 4, color: '64748B' };
const borderDashed = { style: BorderStyle.DASHED, size: 4, color: '94A3B8' };

const allBorders = {
  top: borderGray,
  bottom: borderGray,
  left: borderGray,
  right: borderGray,
};

const dashedBorders = {
  top: borderDashed,
  bottom: borderDashed,
  left: borderDashed,
  right: borderDashed,
};

function createSectionBanner(title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 160, after: 60 },
    children: [
      new TextRun({
        text: `  ${title}  `,
        bold: true,
        size: 19, // 9.5pt
        color: 'FFFFFF',
      }),
    ],
    shading: {
      type: ShadingType.CLEAR,
      fill: '0F172A',
    },
  });
}

function createFieldCell(label: string, valueText: string, widthPercent: number, isHeader = false): TableCell {
  return new TableCell({
    width: { size: widthPercent, type: WidthType.PERCENTAGE },
    borders: allBorders,
    shading: isHeader ? { type: ShadingType.CLEAR, fill: 'F1F5F9' } : undefined,
    children: [
      new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [
          new TextRun({ text: label, bold: isHeader, size: 16, color: isHeader ? '0F172A' : '334155' }),
          new TextRun({ text: valueText ? ` ${valueText}` : '', size: 16, color: '0F172A' }),
        ],
      }),
    ],
  });
}

export function buildBlankSpkDocx(): Document {
  // 1. HEADER KOP DOKUMEN RESMI
  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      bottom: { style: BorderStyle.SINGLE, size: 12, color: '0F172A' },
      top: { style: BorderStyle.NONE },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 65, type: WidthType.PERCENTAGE },
            borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
            children: [
              new Paragraph({
                spacing: { after: 20 },
                children: [
                  new TextRun({ text: 'AL HIJAZ ', bold: true, size: 30, color: '0F172A' }),
                  new TextRun({ text: 'CUSTOM', bold: true, size: 30, color: '4F46E5' }),
                ],
              }),
              new Paragraph({
                spacing: { after: 20 },
                children: [
                  new TextRun({ text: 'AL HIJAZ GARMENT \u2022 Konveksi & Manufaktur Pakaian Custom', bold: true, size: 16, color: '334155' }),
                ],
              }),
              new Paragraph({
                spacing: { after: 20 },
                children: [
                  new TextRun({ text: 'Jl. Kp. Baru No. 38, RT 03/RW 05, Kel. Cigending, Kec. Ujungberung, Kota Bandung', size: 15, color: '64748B' }),
                ],
              }),
              new Paragraph({
                spacing: { after: 40 },
                children: [
                  new TextRun({ text: 'Kontak CS: 0831-7310-3143 / 0821-2563-3154 \u2022 Web: www.alhijaz-management-system.com', bold: true, size: 15, color: '4338CA' }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 35, type: WidthType.PERCENTAGE },
            borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
            children: [
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                borders: allBorders,
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
                        borders: allBorders,
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.CENTER,
                            spacing: { before: 40, after: 20 },
                            children: [
                              new TextRun({ text: 'FORMAT ORDER KOSONGAN', bold: true, size: 17, color: '0F172A' }),
                            ],
                          }),
                          new Paragraph({
                            alignment: AlignmentType.CENTER,
                            spacing: { after: 40 },
                            children: [
                              new TextRun({ text: '(KHUSUS CUSTOMER / TULIS TANGAN)', bold: true, size: 13, color: '475569' }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 40 },
                children: [
                  new TextRun({ text: 'No. Referensi: REQ-2026-_____ / _____', size: 15, color: '0F172A' }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 20 },
                children: [
                  new TextRun({ text: 'Tgl Pengisian: _____ / _____ / 2026', size: 15, color: '0F172A' }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // 2. DATA PELANGGAN & TUJUAN PENGIRIMAN
  const customerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          createFieldCell('Nama Pemesan *', '', 20, true),
          createFieldCell('', '..........................................................', 30),
          createFieldCell('Target Deadline *', '', 20, true),
          createFieldCell('', '..... / ..... / 2026', 30),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('No. WhatsApp *', '', 20, true),
          createFieldCell('', '..........................................................', 30),
          createFieldCell('Brand / Instansi', '', 20, true),
          createFieldCell('', '..........................................................', 30),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('Email / Gmail', '', 20, true),
          createFieldCell('', '..........................................................', 30),
          createFieldCell('Sumber Info Order', '', 20, true),
          createFieldCell('', '[ ] IG  [ ] TikTok  [ ] FB Ads  [ ] Relasi  [ ] RO', 30),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('Alamat Kirim Lengkap', '', 20, true),
          new TableCell({
            width: { size: 80, type: WidthType.PERCENTAGE },
            columnSpan: 3,
            borders: allBorders,
            children: [
              new Paragraph({
                spacing: { before: 40, after: 40 },
                children: [
                  new TextRun({ text: '..........................................................................................................................................................................', size: 16, color: '64748B' }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('Pilihan Ekspedisi', '', 20, true),
          new TableCell({
            width: { size: 80, type: WidthType.PERCENTAGE },
            columnSpan: 3,
            borders: allBorders,
            children: [
              new Paragraph({
                spacing: { before: 40, after: 40 },
                children: [
                  new TextRun({ text: '[ ] J&T Express    [ ] JNE    [ ] SiCepat    [ ] J&T Cargo (Koli Besar)    [ ] Lalamove    [ ] Ambil Workshop', size: 15 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // 3. SPESIFIKASI MODEL PAKAIAN
  const modelTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          createFieldCell('Jenis Pakaian *\n(Pilih Checklist)', '', 20, true),
          new TableCell({
            width: { size: 80, type: WidthType.PERCENTAGE },
            columnSpan: 3,
            borders: allBorders,
            children: [
              new Paragraph({
                spacing: { before: 20, after: 20 },
                children: [
                  new TextRun({ text: '[ ] Kaos Oblong        [ ] Kemeja PDH/PDL       [ ] Jaket Windbreaker      [ ] Jersey Olahraga', size: 15 }),
                ],
              }),
              new Paragraph({
                spacing: { before: 20, after: 20 },
                children: [
                  new TextRun({ text: '[ ] Kaos Oversize      [ ] Kemeja Flanel        [ ] Jaket Bomber           [ ] Stelan Olahraga', size: 15 }),
                ],
              }),
              new Paragraph({
                spacing: { before: 20, after: 20 },
                children: [
                  new TextRun({ text: '[ ] Kaos Boxy Fit      [ ] Kemeja Tactical      [ ] Jaket Varsity          [ ] Sweater Crewneck', size: 15 }),
                ],
              }),
              new Paragraph({
                spacing: { before: 20, after: 20 },
                children: [
                  new TextRun({ text: '[ ] Polo Shirt         [ ] Jas Almamater        [ ] Hoodie Jumper          [ ] JASKET (Jas Jaket)', size: 15 }),
                ],
              }),
              new Paragraph({
                spacing: { before: 20, after: 20 },
                children: [
                  new TextRun({ text: '[ ] Rompi Lapangan     [ ] Hoodie Zipper        [ ] Model Lainnya: .....................................................', size: 15 }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('Tipe Lengan', '', 20, true),
          createFieldCell('', '[ ] Pendek    [ ] Panjang    [ ] 3/4', 30),
          createFieldCell('Pola Cutingan', '', 20, true),
          createFieldCell('', '[ ] Standar    [ ] Oversize    [ ] Boxy    [ ] Anak', 30),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('Model Kancing', '', 20, true),
          new TableCell({
            width: { size: 80, type: WidthType.PERCENTAGE },
            columnSpan: 3,
            borders: allBorders,
            children: [
              new Paragraph({
                spacing: { before: 30, after: 30 },
                children: [
                  new TextRun({ text: '[ ] Tanpa Kancing    [ ] Kancing PDH    [ ] Kancing Jas Almamater    [ ] Snap / Jepret    [ ] Resleting', size: 15 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // 4. PILIHAN BAHAN KAIN & KODE WARNA
  const fabricTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          createFieldCell('Bahan Kain *\n(Pilih Checklist)', '', 20, true),
          new TableCell({
            width: { size: 80, type: WidthType.PERCENTAGE },
            columnSpan: 3,
            borders: allBorders,
            children: [
              new Paragraph({
                spacing: { before: 20, after: 20 },
                children: [
                  new TextRun({ text: '[ ] Cotton Combed 24s/30s/20s     [ ] American Drill Unione/Glora     [ ] Japan Drill SKSK', size: 15 }),
                ],
              }),
              new Paragraph({
                spacing: { before: 20, after: 20 },
                children: [
                  new TextRun({ text: '[ ] Ripstop Pernusa / Valero      [ ] High Twist Valencia / Belini   [ ] Canvas / Baby Canvas', size: 15 }),
                ],
              }),
              new Paragraph({
                spacing: { before: 20, after: 20 },
                children: [
                  new TextRun({ text: '[ ] Milano / Brazil / Benzema      [ ] Embos Topo High-Grade          [ ] Pilihan Lain: .........................', size: 15 }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('Warna Utama', '', 20, true),
          createFieldCell('', '..........................................', 30),
          createFieldCell('Kombinasi 1', '', 20, true),
          createFieldCell('', '..........................................', 30),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('Kombinasi 2 & 3', '', 20, true),
          createFieldCell('', '2: ................. / 3: .................', 30),
          createFieldCell('Bahan / Warna Furing', '', 20, true),
          createFieldCell('', '[ ] Asahi  [ ] Peles  [ ] Jala  [ ] Dormeuil', 30),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('Aksesoris Jahitan', '', 20, true),
          new TableCell({
            width: { size: 80, type: WidthType.PERCENTAGE },
            columnSpan: 3,
            borders: allBorders,
            children: [
              new Paragraph({
                spacing: { before: 30, after: 30 },
                children: [
                  new TextRun({ text: '[ ] Ring D    [ ] Scoutlite/Reflektor    [ ] Tali Kur & Stopper    [ ] Velcro/Perekat    [ ] Resleting YKK', size: 15 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // 5. 5 TITIK POSISI DESAIN SABLON / BORDIR
  const designTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({ width: { size: 25, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Posisi Desain', bold: true, size: 16 })] })] }),
          new TableCell({ width: { size: 15, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Status Aktif', bold: true, size: 16 })] })] }),
          new TableCell({ width: { size: 30, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Teknik Cetak (Pilih)', bold: true, size: 16 })] })] }),
          new TableCell({ width: { size: 30, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Keterangan Ukuran Desain', bold: true, size: 16 })] })] }),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('1. Dada Kiri', '', 25, true),
          createFieldCell('', '[ ] Ya   [ ] Tidak', 15),
          createFieldCell('', '[ ] Sablon DTF   [ ] Bordir Komputer', 30),
          createFieldCell('', 'Ukuran: ~........ cm (Logo/Tulisan)', 30),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('2. Dada Kanan', '', 25, true),
          createFieldCell('', '[ ] Ya   [ ] Tidak', 15),
          createFieldCell('', '[ ] Sablon DTF   [ ] Bordir Komputer', 30),
          createFieldCell('', 'Ukuran: ~........ cm (Nama/Instansi)', 30),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('3. Lengan Kiri', '', 25, true),
          createFieldCell('', '[ ] Ya   [ ] Tidak', 15),
          createFieldCell('', '[ ] Sablon DTF   [ ] Bordir Emblem', 30),
          createFieldCell('', 'Ukuran: ~........ cm (Bendera/Logo)', 30),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('4. Lengan Kanan', '', 25, true),
          createFieldCell('', '[ ] Ya   [ ] Tidak', 15),
          createFieldCell('', '[ ] Sablon DTF   [ ] Bordir Emblem', 30),
          createFieldCell('', 'Ukuran: ~........ cm (Logo/Divisi)', 30),
        ],
      }),
      new TableRow({
        children: [
          createFieldCell('5. Punggung Belakang', '', 25, true),
          createFieldCell('', '[ ] Ya   [ ] Tidak', 15),
          createFieldCell('', '[ ] Sablon DTF/Plastisol  [ ] Bordir', 30),
          createFieldCell('', 'Ukuran: [ ] A3 (~30x42cm)  [ ] A4', 30),
        ],
      }),
    ],
  });

  // 6. RINCIAN UKURAN & JUMLAH (SIZE MATRIX)
  const sizeTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({ width: { size: 12, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'UKURAN', bold: true, size: 16 })] })] }),
          new TableCell({ width: { size: 10, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'S', bold: true, size: 16 })] })] }),
          new TableCell({ width: { size: 10, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'M', bold: true, size: 16 })] })] }),
          new TableCell({ width: { size: 10, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'L', bold: true, size: 16 })] })] }),
          new TableCell({ width: { size: 10, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'XL', bold: true, size: 16 })] })] }),
          new TableCell({ width: { size: 12, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'FEF3C7' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'XXL (+5k)', bold: true, size: 14 })] })] }),
          new TableCell({ width: { size: 12, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'FEF3C7' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '3XL (+10k)', bold: true, size: 14 })] })] }),
          new TableCell({ width: { size: 12, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'FEF3C7' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '4XL (+15k)', bold: true, size: 14 })] })] }),
          new TableCell({ width: { size: 12, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'E0E7FF' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'TOTAL PCS', bold: true, size: 16, color: '3730A3' })] })] }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({ width: { size: 12, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'E2E8F0' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'JUMLAH (PCS)', bold: true, size: 15 })] })] }),
          new TableCell({ width: { size: 10, type: WidthType.PERCENTAGE }, borders: allBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '......', size: 16 })] })] }),
          new TableCell({ width: { size: 10, type: WidthType.PERCENTAGE }, borders: allBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '......', size: 16 })] })] }),
          new TableCell({ width: { size: 10, type: WidthType.PERCENTAGE }, borders: allBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '......', size: 16 })] })] }),
          new TableCell({ width: { size: 10, type: WidthType.PERCENTAGE }, borders: allBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '......', size: 16 })] })] }),
          new TableCell({ width: { size: 12, type: WidthType.PERCENTAGE }, borders: allBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '......', size: 16 })] })] }),
          new TableCell({ width: { size: 12, type: WidthType.PERCENTAGE }, borders: allBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '......', size: 16 })] })] }),
          new TableCell({ width: { size: 12, type: WidthType.PERCENTAGE }, borders: allBorders, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '......', size: 16 })] })] }),
          new TableCell({ width: { size: 12, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'E0E7FF' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '........ PCS', bold: true, size: 16, color: '3730A3' })] })] }),
        ],
      }),
    ],
  });

  // 7. KOTAK SKETSA DESAIN & INSTRUKSI WORKSHOP
  const sketchTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 60, type: WidthType.PERCENTAGE },
            borders: dashedBorders,
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 200, after: 200 },
                children: [
                  new TextRun({ text: '[ AREA MENEMPELKAN FOTO / MENGGAMBAR SKETSA POLA BAJU & LETAK DESAIN ]', bold: true, size: 16, color: '64748B' }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 40, type: WidthType.PERCENTAGE },
            borders: allBorders,
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            children: [
              new Paragraph({
                spacing: { before: 40, after: 30 },
                children: [
                  new TextRun({ text: 'Catatan Khusus Jahit & Produksi:', bold: true, size: 15, color: '0F172A' }),
                ],
              }),
              new Paragraph({
                spacing: { after: 20 },
                children: [
                  new TextRun({ text: '\u2022 ............................................................................', size: 15, color: '64748B' }),
                ],
              }),
              new Paragraph({
                spacing: { after: 20 },
                children: [
                  new TextRun({ text: '\u2022 ............................................................................', size: 15, color: '64748B' }),
                ],
              }),
              new Paragraph({
                spacing: { after: 20 },
                children: [
                  new TextRun({ text: '\u2022 ............................................................................', size: 15, color: '64748B' }),
                ],
              }),
              new Paragraph({
                spacing: { after: 40 },
                children: [
                  new TextRun({ text: '\u2022 ............................................................................', size: 15, color: '64748B' }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // 8. TANDA TANGAN 3 PIHAK
  const signTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({ width: { size: 33, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Pemesan / Konsumen', bold: true, size: 15 })] })] }),
          new TableCell({ width: { size: 34, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Admin Resmi AL HIJAZ GARMENT', bold: true, size: 15 })] })] }),
          new TableCell({ width: { size: 33, type: WidthType.PERCENTAGE }, borders: allBorders, shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' }, children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Tim Produksi & QC', bold: true, size: 15 })] })] }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            borders: allBorders,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 300, after: 30 },
                children: [new TextRun({ text: '( ............................................... )', size: 15 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 34, type: WidthType.PERCENTAGE },
            borders: allBorders,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 300, after: 30 },
                children: [new TextRun({ text: '( ............................................... )', size: 15 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            borders: allBorders,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 300, after: 30 },
                children: [new TextRun({ text: '( ............................................... )', size: 15 })],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 576, // 0.4 inch
              bottom: 576,
              left: 576,
              right: 576,
            },
          },
        },
        children: [
          headerTable,
          createSectionBanner('1. DATA PELANGGAN & TUJUAN PENGIRIMAN'),
          customerTable,
          createSectionBanner('2. SPESIFIKASI MODEL PAKAIAN, POLA CUTINGAN & KANCING'),
          modelTable,
          createSectionBanner('3. PILIHAN BAHAN KAIN, KODE WARNA & FURING'),
          fabricTable,
          createSectionBanner('4. 5 TITIK POSISI DESAIN SABLON / BORDIR'),
          designTable,
          createSectionBanner('5. MATRIX RINCIAN UKURAN (SIZE MATRIX)'),
          sizeTable,
          createSectionBanner('6. AREA SKETSA DESAIN & INSTRUKSI WORKSHOP'),
          sketchTable,
          new Paragraph({ spacing: { before: 100, after: 40 } }),
          signTable,
        ],
      },
    ],
  });
}

/**
 * Generate binary Blob file OpenXML .docx
 */
export async function generateBlankSpkDocxBlob(): Promise<Blob> {
  const doc = buildBlankSpkDocx();
  return await Packer.toBlob(doc);
}

/**
 * Memicu pengunduhan file Word resmi (.docx) langsung di browser
 * Kompatibel 100% dan bebas korupsi di Microsoft Word, WPS Office (PC/Tablet), serta Google Docs.
 */
export async function downloadBlankSpkWordDoc() {
  if (typeof window === 'undefined') return;

  try {
    // 1. Prioritaskan API route server untuk memastikan file biner .docx asli 100% utuh tanpa eror korup di browser tablet/HP
    const filename = `FORMAT_ORDER_KOSONGAN_CUSTOMER_ARMEY_${new Date().toISOString().split('T')[0]}.docx`;
    const link = document.createElement('a');
    link.href = '/api/download/format-order-docx';
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error('Gagal download via API endpoint, mencoba blob lokal:', err);
    try {
      const blob = await generateBlankSpkDocxBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `FORMAT_ORDER_KOSONGAN_CUSTOMER_ARMEY_${new Date().toISOString().split('T')[0]}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (blobErr) {
      window.open('/api/download/format-order-docx', '_blank');
    }
  }
}

export const downloadBlankOrderCustomerDoc = downloadBlankSpkWordDoc;

/**
 * HTML Fallback Generator (Tetap dipertahankan untuk kompatibilitas cetak browser jika diperlukan)
 */
export function generateBlankSpkDocHtml(): string {
  return `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="utf-8">
  <title>FORMAT_ORDER_KOSONGAN_CUSTOMER_ARMEY_CUSTOM</title>
  <style>
    body { font-family: Calibri, Arial, sans-serif; font-size: 9pt; color: #0f172a; margin: 0; padding: 15pt; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 5pt; }
    th, td { border: 1pt solid #64748b; padding: 4pt 6pt; font-size: 8pt; vertical-align: middle; }
    .section-title { font-weight: bold; font-size: 9pt; background-color: #0f172a; color: #ffffff; padding: 3pt 6pt; margin: 6pt 0 3pt 0; text-transform: uppercase; }
  </style>
</head>
<body>
  <div style="font-size: 16pt; font-weight: bold; color: #0f172a;">AL <span style="color: #4f46e5;">HIJAZ</span></div>
  <div style="font-size: 8pt; font-weight: bold; color: #334155;">AL HIJAZ GARMENT &bull; Konveksi & Manufaktur Pakaian Custom</div>
  <div class="section-title">FORMAT ORDER KOSONGAN CUSTOMER</div>
  <p style="font-size: 8pt; color: #64748b;">Silakan buka file format .docx untuk tata letak lengkap dengan tabel terstruktur di WPS Office, Microsoft Word, atau Google Docs.</p>
</body>
</html>`;
}
