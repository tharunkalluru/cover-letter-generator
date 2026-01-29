import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * Generates a PDF that exactly matches the preview using html2canvas.
 * Optimized for speed while maintaining visual fidelity.
 */
export async function generatePDF(
  elementId: string = 'cover-letter-preview',
  filename: string = 'cover-letter.pdf'
): Promise<void> {
  const letterElement = document.getElementById(elementId);
  if (!letterElement) {
    throw new Error('Cover letter preview element not found');
  }

  // Store original styles
  const originalTransform = letterElement.style.transform;
  const originalTransformOrigin = letterElement.style.transformOrigin;

  try {
    // Reset any transforms that might affect rendering
    letterElement.style.transform = 'none';
    letterElement.style.transformOrigin = 'top left';

    // Capture the element as a canvas - optimized settings
    const canvas = await html2canvas(letterElement, {
      scale: 2, // 2x is sufficient for print quality (192 DPI)
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      imageTimeout: 0,
      removeContainer: true,
    });

    // Create PDF - Letter size (8.5 x 11 inches)
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'in',
      format: 'letter',
      compress: true,
    });

    // PDF dimensions
    const pdfWidth = 8.5;
    const pdfHeight = 11;

    // Use JPEG for faster encoding - 0.92 quality is visually lossless for documents
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');

    // Save the PDF
    pdf.save(filename);
    console.log(`PDF saved as: ${filename}`);
  } finally {
    // Restore original styles
    letterElement.style.transform = originalTransform;
    letterElement.style.transformOrigin = originalTransformOrigin;
  }
}
