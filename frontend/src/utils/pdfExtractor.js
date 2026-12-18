// Client-side text extraction for PDF and text files

async function getPdfJs() {
  if (typeof window !== 'undefined' && window.pdfjsLib) {
    if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
    return window.pdfjsLib;
  }

  // If script hasn't finished loading yet, wait or dynamically inject
  return new Promise((resolve, reject) => {
    let script = document.querySelector('script[src*="pdf.min.js"]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      document.head.appendChild(script);
    }

    const timer = setTimeout(() => {
      reject(new Error('PDF engine load timed out. Please check your internet connection.'));
    }, 10000);

    const check = () => {
      if (window.pdfjsLib) {
        clearTimeout(timer);
        if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }
        resolve(window.pdfjsLib);
      } else {
        setTimeout(check, 100);
      }
    };
    check();
  });
}

export async function extractPdfText(file) {
  const pdfjs = await getPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str).join(' ');
    fullText += pageText + '\n';
  }

  const trimmed = fullText.trim();
  if (!trimmed) {
    throw new Error('No readable text found in the PDF. Scanned or image-only PDFs are not supported yet.');
  }
  return trimmed;
}

export async function extractFileText(file) {
  if (!file) return '';

  const isPdf = file.type === 'application/pdf' || (file.name && file.name.toLowerCase().endsWith('.pdf'));

  if (isPdf) {
    return await extractPdfText(file);
  }

  // Plain text / Markdown
  if (file.text) {
    try {
      const text = await file.text();
      // Remove non-printable control characters safely
      const printable = Array.from(text)
        .filter((ch) => {
          const code = ch.charCodeAt(0);
          return code === 9 || code === 10 || code === 13 || code >= 32;
        })
        .join('');
      if (printable.trim().length > 0) {
        return printable;
      }
    } catch (e) {
      console.warn('File text extraction warning:', e);
    }
  }

  throw new Error(`Unable to read "${file.name || 'uploaded file'}". Please upload a PDF or text file.`);
}
