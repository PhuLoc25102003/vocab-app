/** Lề trang A4 (mm) của file PDF. */
const MARGIN_MM = 10;
const A4 = { width: 210, height: 297 };

/**
 * Chụp phần báo cáo thành PDF A4 nền trắng và tải về, không qua hộp thoại in. Thư viện chỉ tải khi
 * bấm nút. Bản chụp bỏ theme tối để in ra không tốn mực.
 */
export async function downloadReportPdf(
  element: HTMLElement,
  fileName: string,
  /** Bề rộng (px) khi chụp, để PDF giống nhau dù tải trên điện thoại hay máy tính. */
  width = 1100,
): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas-pro'),
    import('jspdf'),
  ]);
  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: '#ffffff',
    useCORS: true,
    // Bố cục máy tính và khung đúng bằng bề rộng báo cáo, không dư trắng hai bên.
    windowWidth: Math.max(1280, width),
    width,
    onclone: (doc, clone) => {
      doc.documentElement.classList.remove('dark');
      clone.style.width = `${width}px`;
      clone.style.maxWidth = 'none';
    },
  });
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const pageWidth = A4.width - MARGIN_MM * 2;
  const pageHeight = A4.height - MARGIN_MM * 2;
  // Số pixel của bản chụp vừa một trang.
  const sliceHeight = Math.floor((canvas.width * pageHeight) / pageWidth);
  for (let top = 0, page = 0; top < canvas.height; top += sliceHeight, page += 1) {
    const height = Math.min(sliceHeight, canvas.height - top);
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = height;
    slice
      .getContext('2d')
      ?.drawImage(canvas, 0, top, canvas.width, height, 0, 0, canvas.width, height);
    if (page > 0) pdf.addPage();
    pdf.addImage(
      slice.toDataURL('image/jpeg', 0.92),
      'JPEG',
      MARGIN_MM,
      MARGIN_MM,
      pageWidth,
      (height * pageWidth) / canvas.width,
    );
  }
  pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
}
