
import React, { useRef, useState } from 'react';
import { Upload, FileText, Loader2 } from 'lucide-react';
import { Document } from '../types';
import * as pdfjs from 'pdfjs-dist';

// On utilise le CDN unpkg pour le worker afin d'éviter les configurations de build complexes en local
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface FileUploadProps {
  onFilesProcessed: (docs: Document[]) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFilesProcessed }) => {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const newDocs: Document[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        let text = "";

        if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
          text = await extractTextFromPDF(file);
        } else {
          text = await readFileAsText(file);
        }
        
        newDocs.push({
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          content: text,
          type: file.type,
          size: file.size
        });
      }

      onFilesProcessed(newDocs);
    } catch (error) {
      console.error("Erreur lors de la lecture du fichier:", error);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const extractTextFromPDF = async (file: File): Promise<string> => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      let fullText = "";

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(" ");
        fullText += pageText + "\n";
      }

      return fullText.trim() || "Document PDF vide ou non lisible.";
    } catch (err) {
      console.error("Erreur PDF.js:", err);
      return "Erreur lors de l'extraction du texte PDF. Vérifiez que le fichier n'est pas protégé.";
    }
  };

  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string || '');
      reader.onerror = (e) => reject(e);
      reader.readAsText(file);
    });
  };

  return (
    <div className="w-full">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        multiple
        accept=".txt,.md,.pdf"
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        className={`w-full flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl transition-all ${
          isUploading 
            ? 'bg-slate-100 border-slate-300 cursor-not-allowed' 
            : 'bg-white border-blue-200 hover:border-blue-400 hover:bg-blue-50 cursor-pointer'
        }`}
      >
        {isUploading ? (
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-2" />
        ) : (
          <Upload className="w-8 h-8 text-blue-500 mb-2" />
        )}
        <span className="text-sm font-medium text-slate-600">
          {isUploading ? 'Traitement en cours...' : 'Importer .txt, .md, ou .pdf'}
        </span>
        <span className="text-xs text-slate-400 mt-1">
          Extraction automatique du texte
        </span>
      </button>
    </div>
  );
};

export default FileUpload;
