
import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Trash2, 
  FileText, 
  Bot, 
  Files, 
  Sparkles,
  Clock,
  CheckCircle2,
  Layers,
  Search,
  Plus
} from 'lucide-react';
import { Document, Message } from './types';
import { geminiService } from './services/geminiService';
import FileUpload from './components/FileUpload';

const App: React.FC = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(new Set());
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleFilesProcessed = (newDocs: Document[]) => {
    setDocuments(prev => [...prev, ...newDocs]);
    // Sélection automatique des nouveaux fichiers
    const newIds = new Set(selectedDocIds);
    newDocs.forEach(d => newIds.add(d.id));
    setSelectedDocIds(newIds);
  };

  const toggleDocSelection = (id: string) => {
    const newSelection = new Set(selectedDocIds);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedDocIds(newSelection);
  };

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);
    
    const hasDocs = selectedDocIds.size > 0;
    setLoadingPhase(hasDocs ? `Récupération vectorielle sur ${selectedDocIds.size} docs...` : 'Analyse de la requête...');

    const selectedDocs = documents.filter(doc => selectedDocIds.has(doc.id));
    
    try {
      const responseText = await geminiService.ask(input, messages, selectedDocs);
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: responseText,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error: any) {
      console.error("App Error:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: `⚠️ Erreur de connexion au modèle : ${error.message || "Vérifiez votre configuration API."}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
      setLoadingPhase('');
    }
  };

  const clearAll = () => {
    if (window.confirm("Voulez-vous vraiment réinitialiser la session ?")) {
      setMessages([]);
      setDocuments([]);
      setSelectedDocIds(new Set());
    }
  };

  const removeDoc = (id: string) => {
    setDocuments(prev => prev.filter(d => d.id !== id));
    const newSelection = new Set(selectedDocIds);
    newSelection.delete(id);
    setSelectedDocIds(newSelection);
  };

  return (
    <div className="flex flex-col h-screen max-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Spring-Themed Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#6db33f] rounded-xl shadow-sm">
            <Layers className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#343a40] tracking-tight flex items-center gap-2">
              Spring AI <span className="text-[#6db33f]">Chatbot</span>
            </h1>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">RAG Engine Active</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={clearAll}
            className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-red-500 transition-colors px-3 py-2"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline uppercase">Réinitialiser</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar for Documents */}
        <aside className="hidden lg:flex w-80 border-r border-slate-200 bg-white flex-col">
          <div className="p-5 border-b border-slate-100 bg-slate-50/50">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-slate-700">
                <Files className="w-4 h-4 text-[#6db33f]" />
                <h2 className="text-xs font-black uppercase tracking-widest">Index de documents</h2>
              </div>
              <span className="bg-slate-200 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {documents.length}
              </span>
            </div>
            <FileUpload onFilesProcessed={handleFilesProcessed} />
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
            {documents.length === 0 ? (
              <div className="text-center py-16 px-4">
                <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                  <Plus className="w-6 h-6 text-slate-300" />
                </div>
                <p className="text-xs font-semibold text-slate-400">Aucun document indexé.</p>
                <p className="text-[10px] text-slate-300 mt-1">Les fichiers seront convertis en vecteurs de contexte pour Gemini.</p>
              </div>
            ) : (
              documents.map(doc => (
                <div 
                  key={doc.id}
                  className={`group relative p-4 rounded-xl border transition-all cursor-pointer ${
                    selectedDocIds.has(doc.id) 
                      ? 'border-[#6db33f] bg-emerald-50/30 ring-1 ring-[#6db33f]/20' 
                      : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50 bg-white'
                  }`}
                  onClick={() => toggleDocSelection(doc.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${selectedDocIds.has(doc.id) ? 'bg-[#6db33f] text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="flex-1 overflow-hidden pr-6">
                      <p className="text-xs font-bold text-slate-700 truncate">{doc.name}</p>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5 tracking-tighter uppercase">
                        {(doc.size / 1024).toFixed(1)} KB • {doc.name.split('.').pop()}
                      </p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={(e) => { e.stopPropagation(); removeDoc(doc.id); }}
                    className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 p-1.5 text-slate-300 hover:text-red-500 transition-all hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  {selectedDocIds.has(doc.id) && (
                    <div className="mt-3 flex items-center gap-1.5 pt-2 border-t border-[#6db33f]/10">
                      <CheckCircle2 className="w-3 h-3 text-[#6db33f]" />
                      <span className="text-[9px] font-black text-[#6db33f] uppercase tracking-tighter">Utilisé pour le RAG</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Chat Interface */}
        <section className="flex-1 flex flex-col bg-[#f8f9fa] relative">
          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-8 md:px-12 space-y-10">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto">
                <div className="w-20 h-20 bg-white rounded-[2.5rem] shadow-xl flex items-center justify-center mb-8 border border-slate-100 rotate-3 hover:rotate-0 transition-transform duration-500">
                  <Bot className="w-10 h-10 text-[#6db33f]" />
                </div>
                <h3 className="text-2xl font-black text-[#343a40] mb-3 tracking-tight">Bonjour ! C'est votre Assistant Spring.</h3>
                <p className="text-slate-500 text-sm leading-relaxed font-medium">
                  Indexez des documents techniques ou métiers pour permettre une recherche sémantique précise.
                </p>
                <div className="mt-8 grid grid-cols-2 gap-3 w-full">
                  <div className="p-3 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2">
                    <Search className="w-3.5 h-3.5" /> Recherche RAG
                  </div>
                  <div className="p-3 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2">
                    <Sparkles className="w-3.5 h-3.5" /> IA Gemini
                  </div>
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`flex gap-4 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && (
                    <div className="w-9 h-9 rounded-xl bg-[#6db33f] flex items-center justify-center flex-shrink-0 mt-1 shadow-md shadow-emerald-200 border border-emerald-400/20">
                      <Bot className="w-5 h-5 text-white" />
                    </div>
                  )}
                  <div className={`max-w-[85%] md:max-w-[80%] ${m.role === 'user' ? 'order-1' : 'order-2'}`}>
                    <div className={`px-5 py-4 rounded-2xl shadow-sm ${
                      m.role === 'user' 
                        ? 'bg-[#343a40] text-white rounded-tr-none' 
                        : m.text.startsWith('⚠️') 
                          ? 'bg-red-50 border border-red-100 text-red-700 rounded-tl-none'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                    }`}>
                      <p className="text-[14px] leading-relaxed whitespace-pre-wrap font-medium">
                        {m.text}
                      </p>
                    </div>
                    <div className={`text-[9px] mt-2 font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      {m.role === 'user' ? 'Utilisateur' : 'Spring AI Core'} • {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))
            )}
            
            {isTyping && (
              <div className="flex gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="w-9 h-9 rounded-xl bg-[#6db33f] flex items-center justify-center flex-shrink-0 shadow-md shadow-emerald-200">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="bg-white border border-slate-200 px-5 py-4 rounded-2xl rounded-tl-none shadow-sm min-w-[160px]">
                  <div className="flex gap-1.5 mb-2">
                    <span className="w-2 h-2 bg-[#6db33f] rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-2 h-2 bg-[#6db33f] rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-2 h-2 bg-[#6db33f] rounded-full animate-bounce"></span>
                  </div>
                  <span className="text-[10px] font-black text-slate-400 uppercase flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" />
                    {loadingPhase}
                  </span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-6 bg-white/80 backdrop-blur-md border-t border-slate-100 sticky bottom-0 z-10">
            <div className="max-w-4xl mx-auto">
              <div className="relative group">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={selectedDocIds.size > 0 
                    ? `Interroger ${selectedDocIds.size} document(s) via RAG...` 
                    : "Entrez votre question ici..."
                  }
                  className="w-full pl-6 pr-16 py-5 bg-slate-100 border-2 border-transparent rounded-[1.5rem] focus:outline-none focus:ring-4 focus:ring-[#6db33f]/10 focus:border-[#6db33f] focus:bg-white transition-all text-sm font-medium shadow-inner"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isTyping}
                  className={`absolute right-2.5 top-2.5 p-3 rounded-2xl transition-all duration-300 ${
                    input.trim() && !isTyping 
                      ? 'bg-[#6db33f] text-white shadow-lg shadow-emerald-100 hover:scale-105 active:scale-95' 
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed opacity-50'
                  }`}
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
              <div className="flex items-center justify-between mt-4 px-2">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">
                  Moteur : Gemini 3 Flash • Contexte local uniquement
                </p>
                <div className="flex items-center gap-3">
                   <div className="flex items-center gap-1">
                      <div className={`w-1.5 h-1.5 rounded-full ${selectedDocIds.size > 0 ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                      <span className="text-[9px] font-bold text-slate-500 uppercase">RAG {selectedDocIds.size > 0 ? 'ON' : 'OFF'}</span>
                   </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
