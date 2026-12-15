/**
 * Helper Pencetakan & Unduh Dokumen PDF Resmi AL HIJAZ GARMENT
 * Memastikan dokumen (Invoice, SPK, Slip Gaji, Label Resi, Laba Rugi, Rekap Absen, Buku Kas)
 * dapat dicetak dan diunduh langsung tanpa pernah mengalami blank putih di desktop maupun HP.
 */

export function triggerPrintDocument(elementId: string, docTitle?: string): void {
  if (typeof window === 'undefined') return;

  const targetEl = document.getElementById(elementId);
  const originalTitle = document.title;
  if (docTitle) {
    document.title = docTitle;
  }

  // 1. Jika elemen ditemukan, kita coba teknik cetak iframe terisolasi terlebih dahulu (terbukti 100% anti-blank)
  if (targetEl) {
    try {
      // Hapus iframe cetak lama jika masih ada
      const oldIframe = document.getElementById('armey-print-iframe');
      if (oldIframe) {
        oldIframe.remove();
      }

      const iframe = document.createElement('iframe');
      iframe.id = 'armey-print-iframe';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentWindow?.document;
      if (iframeDoc) {
        iframeDoc.open();
        
        // Kumpulkan seluruh CSS stylesheet aktif dari head
        let styleTags = '';
        document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
          styleTags += node.outerHTML;
        });

        iframeDoc.write(`
          <!DOCTYPE html>
          <html lang="id">
            <head>
              <meta charset="utf-8" />
              <title>${docTitle || 'Dokumen Resmi AL HIJAZ GARMENT'}</title>
              ${styleTags}
              <style>
                @page { 
                  size: A4 portrait; 
                  margin: 5mm 7mm !important; 
                }
                html, body { 
                  margin: 0 !important; 
                  padding: 0 !important; 
                  background: #ffffff !important; 
                  color: #0f172a !important; 
                  font-family: system-ui, -apple-system, sans-serif !important;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                * { 
                  visibility: visible !important; 
                  box-sizing: border-box !important;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                .print\\:hidden, button, nav, aside { display: none !important; }
                .spk-page-1 {
                  page-break-inside: avoid !important;
                  break-inside: avoid !important;
                }
                .spk-page-logo {
                  page-break-before: always !important;
                  break-before: page !important;
                  page-break-inside: avoid !important;
                  break-inside: avoid !important;
                }
                .spk-page-2 {
                  page-break-before: always !important;
                  break-before: page !important;
                  page-break-inside: avoid !important;
                  break-inside: avoid !important;
                }
                #unpam-timeline-print-document {
                  page-break-inside: avoid !important;
                  page-break-after: avoid !important;
                  break-inside: avoid !important;
                }
              </style>
            </head>
            <body>
              ${targetEl.outerHTML}
            </body>
          </html>
        `);
        iframeDoc.close();

        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch (e) {
            console.warn('Iframe print fallback to window.print():', e);
            window.print();
          } finally {
            setTimeout(() => {
              iframe.remove();
              if (docTitle) document.title = originalTitle;
            }, 2000);
          }
        }, 80);
        return;
      }
    } catch (err) {
      console.warn('Error initiating isolated iframe print:', err);
    }
  }

  // Fallback standar
  window.print();
  if (docTitle) {
    setTimeout(() => {
      document.title = originalTitle;
    }, 1500);
  }
}
