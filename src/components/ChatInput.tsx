import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, IceCream, Loader2 } from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (text: string) => void;
  isLoading: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading }) => {
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition if supported in browser
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'th-TH'; // Primary language Thai

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const handleToggleListening = () => {
    if (!recognitionRef.current) {
      alert('เบราว์เซอร์ของคุณยังไม่รองรับการพิมพ์ด้วยเสียง (Web Speech API)');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error('Failed to start speech recognition:', err);
      }
    }
  };

  const handleSend = () => {
    if (!inputText.trim() || isLoading) return;
    onSendMessage(inputText.trim());
    setInputText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  };

  const insertEmoji = (emoji: string) => {
    setInputText((prev) => `${prev}${emoji}`);
    textareaRef.current?.focus();
  };

  return (
    <footer className="p-3 sm:p-4 bg-white border-t border-gray-100 max-w-2xl mx-auto w-full">
      <div className="flex items-center gap-2 sm:gap-2.5 bg-gray-50 rounded-3xl px-3.5 py-1.5 sm:py-2 border border-gray-100 shadow-inner focus-within:ring-2 focus-within:ring-[#A8E6CF]/50 focus-within:bg-white transition-all">
        {/* Ice cream quick button */}
        <button
          type="button"
          onClick={() => insertEmoji('🍦 ')}
          className="p-1.5 text-gray-400 hover:text-amber-500 hover:bg-white rounded-full transition-colors"
          title="ส่งไอติมให้มิ้นท์ 🍦"
        >
          <IceCream className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
        </button>

        {/* Speech-to-text mic button */}
        <button
          type="button"
          onClick={handleToggleListening}
          className={`p-1.5 rounded-full transition-all ${
            isListening
              ? 'bg-rose-500 text-white animate-pulse'
              : 'text-gray-400 hover:text-emerald-600 hover:bg-white'
          }`}
          title={isListening ? 'กำลังฟังเสียง...' : 'กดเพื่อพูดภาษาไทย (Speech-to-Text)'}
        >
          {isListening ? <MicOff className="w-4 h-4 sm:w-4.5 sm:h-4.5" /> : <Mic className="w-4 h-4 sm:w-4.5 sm:h-4.5" />}
        </button>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={inputText}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder={isListening ? 'กำลังฟังเสียงตินอยู่นะ...' : 'พิมพ์ข้อความคุยกับมิ้นท์...'}
          rows={1}
          disabled={isLoading}
          className="flex-1 bg-transparent border-0 resize-none outline-hidden py-1.5 px-1 text-gray-800 text-sm sm:text-[15px] placeholder:text-gray-400 max-h-24 custom-scrollbar leading-snug"
        />

        {/* Send Button */}
        <button
          type="button"
          onClick={handleSend}
          disabled={!inputText.trim() || isLoading}
          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition-transform active:scale-95 ${
            inputText.trim() && !isLoading
              ? 'bg-[#A8E6CF] hover:bg-[#94dfc1] text-gray-900 shadow-2xs font-bold cursor-pointer'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
          title="ส่งข้อความ"
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-700" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {isListening && (
        <div className="flex items-center justify-center gap-2 mt-2 text-xs text-rose-600 font-medium animate-pulse">
          <span className="w-2 h-2 rounded-full bg-rose-500"></span>
          <span>กำลังฟังเสียงภาษาไทย... พูดแล้วข้อความจะแสดงในช่องแชท</span>
        </div>
      )}

      {/* Home Indicator */}
      <div className="w-28 h-1 bg-gray-200 rounded-full mx-auto mt-3 mb-0.5"></div>
    </footer>
  );
};
