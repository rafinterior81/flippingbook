
import React, { useState } from 'react';
import { PDFPage } from '../types';
import JSZip from 'https://esm.sh/jszip@3.10.1';

interface ShareDialogProps {
  pages: PDFPage[];
  title: string;
  onClose: () => void;
}

export const ShareDialog: React.FC<ShareDialogProps> = ({ pages, title, onClose }) => {
  const [copied, setCopied] = useState<'link' | 'embed' | 'blogspot' | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  
  const shareLink = window.location.href;
  const embedCode = `<iframe src="${shareLink}" width="100%" height="600px" frameborder="0" allowfullscreen></iframe>`;
  
  // Specific Blogspot optimization
  const blogspotCode = `<!-- FlipBook AI Embed for Blogspot -->
<div style="position: relative; width: 100%; padding-top: 62.5%; overflow: hidden; border-radius: 8px; box-shadow: 0 10px 30px rgba(0,0,0,0.1);">
  <iframe src="${shareLink}" style="position: absolute; top: 0; left: 0; bottom: 0; right: 0; width: 100%; height: 100%; border: none;" allowfullscreen></iframe>
</div>
<p style="text-align: center; font-family: sans-serif; font-size: 12px; color: #666; margin-top: 10px;">
  Powered by <a href="${shareLink}" target="_blank" style="color: #3b82f6; text-decoration: none; font-weight: bold;">FlipBook AI</a>
</p>`;

  const copyToClipboard = (text: string, type: 'link' | 'embed' | 'blogspot') => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const downloadZip = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    
    try {
      const zip = new JSZip();
      const folder = zip.folder(title.replace(/[^a-z0-9]/gi, '_').toLowerCase());
      
      // Add pages as images
      for (const page of pages) {
        const base64Data = page.imageUrl.split(',')[1];
        folder?.file(`page_${page.pageNumber.toString().padStart(3, '0')}.jpg`, base64Data, { base64: true });
      }
      
      // Create a basic index.html for local preview (offline)
      const offlineHtml = `<!DOCTYPE html><html><head><title>${title}</title><style>body{background:#111;margin:0;display:flex;flex-wrap:wrap;justify-content:center;gap:20px;padding:40px;}img{max-width:45%;height:auto;box-shadow:0 10px 30px rgba(0,0,0,0.5);border-radius:4px;}</style></head><body>${pages.map(p => `<img src="page_${p.pageNumber.toString().padStart(3, '0')}.jpg">`).join('')}</body></html>`;
      folder?.file("index.html", offlineHtml);

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_flipbook.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
      alert("Failed to create download package.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h3 className="text-2xl font-black text-slate-800 tracking-tight">Export & Share</h3>
            <p className="text-slate-500 text-sm mt-1">Get your flipbook ready for the world.</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-all hover:rotate-90">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {/* DOWNLOAD SECTION */}
          <div className="bg-blue-50 rounded-2xl p-6 border border-blue-100">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-lg font-bold text-blue-900 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  Download Offline
                </h4>
                <p className="text-blue-700/70 text-sm mt-1">Save all pages as high-quality images in a ZIP file.</p>
              </div>
              <button 
                onClick={downloadZip}
                disabled={isDownloading}
                className={`px-6 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg hover:bg-blue-700 transition-all flex items-center gap-2 ${isDownloading ? 'opacity-50' : ''}`}
              >
                {isDownloading ? (
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                ) : 'Download ZIP'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* DIRECT LINK */}
            <div className="space-y-3">
              <label className="text-xs font-black uppercase tracking-widest text-slate-400">Shareable Link</label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  readOnly 
                  value={shareLink} 
                  className="flex-1 px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-600 text-sm focus:outline-none"
                />
                <button 
                  onClick={() => copyToClipboard(shareLink, 'link')}
                  className="p-3 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-all shadow-sm"
                >
                  {copied === 'link' ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                  )}
                </button>
              </div>
            </div>

            {/* STANDARD EMBED */}
            <div className="space-y-3">
              <label className="text-xs font-black uppercase tracking-widest text-slate-400">Standard Iframe</label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  readOnly 
                  value={embedCode} 
                  className="flex-1 px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-600 text-xs font-mono focus:outline-none"
                />
                <button 
                  onClick={() => copyToClipboard(embedCode, 'embed')}
                  className="p-3 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-all shadow-sm"
                >
                  {copied === 'embed' ? (
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* BLOGSPOT SPECIAL SECTION */}
          <div className="bg-orange-50 rounded-2xl p-6 border border-orange-100">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-orange-100 rounded-xl text-orange-600 shrink-0">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M16.183 15.423h-8.366c-1.042 0-1.89-.848-1.89-1.89s.848-1.89 1.89-1.89h8.366c1.042 0 1.89.848 1.89 1.89s-.848 1.89-1.89 1.89zm1.385-5.67h-11.136c-1.042 0-1.89-.848-1.89-1.89s.848-1.89 1.89-1.89h11.136c1.042 0 1.89.848 1.89 1.89s-.848 1.89-1.89 1.89zm.462-5.67h-12.06c-1.042 0-1.89-.848-1.89-1.89s.848-1.89 1.89-1.89h12.06c1.042 0 1.89.848 1.89 1.89s-.848 1.89-1.89 1.89zm2.469 16.536h-17.001c-1.933 0-3.5-1.567-3.5-3.5v-13.998c0-1.933 1.567-3.5 3.5-3.5h17c1.933 0 3.5 1.567 3.5 3.5v13.998c0 1.933-1.567 3.5-3.499 3.5z"/>
                 </svg>
              </div>
              <div className="space-y-3 flex-1">
                <div>
                  <h4 className="text-lg font-bold text-orange-900">Blogspot / Blogger Optimization</h4>
                  <p className="text-orange-800/60 text-sm">Responsive code optimized for Blogger posts. Paste this into your <b>HTML View</b> editor.</p>
                </div>
                <div className="relative">
                  <textarea 
                    readOnly 
                    value={blogspotCode} 
                    rows={4}
                    className="w-full px-4 py-3 bg-white border border-orange-200 rounded-xl text-orange-900 font-mono text-xs focus:outline-none resize-none shadow-inner"
                  />
                  <button 
                    onClick={() => copyToClipboard(blogspotCode, 'blogspot')}
                    className="absolute bottom-3 right-3 px-4 py-2 bg-orange-500 text-white rounded-lg font-bold hover:bg-orange-600 transition-all shadow-md text-xs"
                  >
                    {copied === 'blogspot' ? 'Copied!' : 'Copy for Blogger'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100">
          <button 
            onClick={onClose}
            className="w-full py-4 bg-slate-800 text-white font-black uppercase tracking-widest rounded-2xl hover:bg-slate-900 transition-all shadow-xl hover:-translate-y-1 active:translate-y-0"
          >
            Finished
          </button>
        </div>
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>
    </div>
  );
};
