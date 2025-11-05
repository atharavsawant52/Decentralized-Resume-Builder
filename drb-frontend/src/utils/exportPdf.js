async function loadHtml2Canvas() {
  try {
    const mod = await import(/* @vite-ignore */ 'html2canvas');
    return mod.default || mod;
  } catch (e) {
    if (typeof window !== 'undefined' && window.html2canvas) return window.html2canvas;
    throw e;
  }
}

export async function exportResumeToPdf(elementId = 'resume-print', filename = 'Resume.pdf') {
  const el = typeof document !== 'undefined' ? document.getElementById(elementId) : null;
  if (!el) throw new Error(`Element #${elementId} not found`);
  await exportElementToPdf(el, filename);
}

async function loadJsPDF() {
  try {
    const mod = await import(/* @vite-ignore */ 'jspdf');
    return (mod.default || mod);
  } catch (e) {
    if (typeof window !== 'undefined' && window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF;
    throw e;
  }
}

async function loadHtml2Pdf() {
  try {
    const mod = await import(/* @vite-ignore */ 'html2pdf.js');
    return (mod.default || mod);
  } catch {
    if (typeof window !== 'undefined' && window.html2pdf) return window.html2pdf;
    return null;
  }
}

export async function exportElementToPdf(element, filename = 'Resume.pdf', progressCb) {
  const html2canvas = await loadHtml2Canvas();
  try {
    progressCb?.('Preparing...');
    const scale = 2;
    const canvas = await html2canvas(element, {
      scale,
      useCORS: true,
      backgroundColor: '#ffffff'
    });
    progressCb?.('Rendering PDF...');
    const imgData = canvas.toDataURL('image/jpeg', 0.98);
    const JsPDFCtor = await loadJsPDF();
    const pdf = new JsPDFCtor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth(); // ~210mm
    const pageHeight = pdf.internal.pageSize.getHeight(); // ~297mm
    const margin = 10; // mm
    const contentWidth = pageWidth - margin * 2;
    const imgWidth = contentWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let x = margin;
    let y = margin;
    // If content exceeds one page, we can add paging in future; for now single-page resume
    pdf.addImage(imgData, 'JPEG', x, y, imgWidth, imgHeight, undefined, 'FAST');
    pdf.save(filename);
    progressCb?.('done');
  } catch (err) {
    // Keep a clear error if export fails; no fallback to avoid color/scale drift
    console.error('PDF export failed:', err);
    progressCb?.('failed');
    throw err;
  }
}
