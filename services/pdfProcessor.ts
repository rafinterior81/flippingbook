
// We will use pdf.js from a CDN in the browser environment
declare const pdfjsLib: any;

export async function processPDF(file: File): Promise<{ pages: string[], fullText: string }> {
  // Load pdfjs via dynamic script if not already present
  // Fix: Accessing via window ensures TypeScript doesn't narrow the type incorrectly after the dynamic load
  if (typeof (window as any).pdfjsLib === 'undefined') {
    await new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = resolve;
      document.head.appendChild(script);
    });
  }

  // Use the library from the window object to bypass narrowing issues
  const lib = (window as any).pdfjsLib;

  if (!lib) {
    throw new Error('PDF.js library failed to load');
  }

  // Configure worker source for PDF processing
  lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await lib.getDocument({ data: arrayBuffer }).promise;
  const totalPages = pdf.numPages;
  const pageImages: string[] = [];
  let fullText = "";

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    
    // Extract text for AI analysis
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join(" ");
    fullText += pageText + " ";

    // Render page to image
    const viewport = page.getViewport({ scale: 2.0 }); // High quality scale
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    // Fix: Only proceed if 2D context is successfully acquired
    if (context) {
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({ canvasContext: context, viewport }).promise;
      pageImages.push(canvas.toDataURL('image/jpeg', 0.85));
    }
  }

  return { pages: pageImages, fullText };
}
