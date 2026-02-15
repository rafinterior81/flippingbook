
import React, { useState } from 'react';
import { AppState, PDFPage, BookMetadata } from './types';
import { PDFUploader } from './components/PDFUploader';
import { FlipBookViewer } from './components/FlipBookViewer';
import { ShareDialog } from './components/ShareDialog';
import { processPDF } from './services/pdfProcessor';
import { analyzePDFContent } from './services/geminiService';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    isProcessing: false,
    pages: [],
    metadata: null,
    error: null,
  });
  const [showShare, setShowShare] = useState(false);

  const handleUpload = async (file: File) => {
    setState(prev => ({ ...prev, isProcessing: true, error: null }));
    
    try {
      const { pages: pageImages, fullText } = await processPDF(file);
      
      const pdfPages: PDFPage[] = pageImages.map((img, idx) => ({
        imageUrl: img,
        pageNumber: idx + 1
      }));

      const aiResult = await analyzePDFContent(fullText);

      const metadata: BookMetadata = {
        title: aiResult.title || file.name.replace('.pdf', ''),
        summary: aiResult.summary,
        totalPages: pdfPages.length,
        author: "Anonymous Creator"
      };

      setState({
        isProcessing: false,
        pages: pdfPages,
        metadata,
        error: null,
      });
    } catch (err) {
      console.error(err);
      setState(prev => ({ 
        ...prev, 
        isProcessing: false, 
        error: "Failed to process PDF. Please check if the file is valid and not password protected." 
      }));
    }
  };

  const reset = () => {
    setState({
      isProcessing: false,
      pages: [],
      metadata: null,
      error: null,
    });
  };

  return (
    <div className={`min-h-screen transition-colors duration-1000 ${state.pages.length > 0 ? 'bg-slate-900' : 'bg-slate-50'} flex flex-col`}>
      {/* Header */}
      <header className={`border-b transition-all duration-500 ${state.pages.length > 0 ? 'bg-slate-900/50 border-white/5 backdrop-blur-md sticky top-0 z-30' : 'bg-white border-slate-200'}`}>
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={reset}>
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg transform hover:rotate-6 transition-transform">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <span className={`text-xl font-black tracking-tight ${state.pages.length > 0 ? 'text-white' : 'text-slate-800'}`}>FlipBook <span className="text-blue-500">PRO</span></span>
          </div>

          {state.pages.length > 0 && (
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setShowShare(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 hover:scale-105 transition-all shadow-lg flex items-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                Share & Download
              </button>
              <button 
                onClick={reset}
                className="px-4 py-2 text-white/50 hover:text-white transition-colors text-sm font-semibold"
              >
                New PDF
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 flex flex-col items-center justify-center w-full transition-all duration-700 ${state.pages.length > 0 ? 'py-0' : 'max-w-7xl mx-auto px-4 py-8'}`}>
        {!state.pages.length ? (
          <PDFUploader onUpload={handleUpload} isLoading={state.isProcessing} />
        ) : (
          <div className="w-full flex flex-col items-center animate-in zoom-in duration-1000">
            <FlipBookViewer pages={state.pages} />
            
            <div className="fixed top-20 left-1/2 -translate-x-1/2 w-full max-w-xl pointer-events-none opacity-0 hover:opacity-100 transition-opacity">
               <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/5 text-center">
                 <h2 className="text-white text-lg font-bold">{state.metadata?.title}</h2>
                 <p className="text-white/60 text-xs mt-1">{state.metadata?.summary}</p>
               </div>
            </div>
          </div>
        )}

        {state.error && (
          <div className="fixed top-24 px-6 py-3 bg-red-500 text-white rounded-full font-bold shadow-2xl animate-bounce">
            {state.error}
          </div>
        )}
      </main>

      {!state.pages.length && (
        <footer className="py-8 border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 text-center">
            <p className="text-slate-400 text-sm">
              Heyzine Experience • Powered by <strong>Gemini AI</strong> • 100% Free
            </p>
          </div>
        </footer>
      )}

      {showShare && <ShareDialog pages={state.pages} title={state.metadata?.title || 'FlipBook'} onClose={() => setShowShare(false)} />}
    </div>
  );
};

export default App;
