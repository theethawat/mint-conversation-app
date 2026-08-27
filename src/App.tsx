import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { ChatMessageBubble } from './components/ChatMessageBubble';
import { ChatInput } from './components/ChatInput';
import { QuickTopics } from './components/QuickTopics';
import { CharacterProfileModal } from './components/CharacterProfileModal';
import { LiveVoiceCallModal } from './components/LiveVoiceCallModal';
import { Message } from './types';
import { INITIAL_GREETING_FALLBACK } from './characterData';
import { Sparkles, Heart } from 'lucide-react';

const LOCAL_STORAGE_KEY = 'mint_chat_messages_v1';

export default function App() {
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to parse local storage messages', e);
    }
    return [
      {
        id: 'initial-greeting',
        sender: 'mint',
        text: INITIAL_GREETING_FALLBACK,
        timestamp: Date.now(),
      },
    ];
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLiveCallOpen, setIsLiveCallOpen] = useState(false);
  const [isPlayingTTS, setIsPlayingTTS] = useState(false);
  const [currentlyPlayingId, setCurrentlyPlayingId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Persist messages to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(messages));
    } catch (e) {
      console.error('Failed to save messages to local storage', e);
    }
  }, [messages]);

  // Auto-scroll to bottom
  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Handle TTS audio playback
  const handlePlayTTS = async (messageId: string, text: string) => {
    // If already playing this message, pause/stop it
    if (isPlayingTTS && currentlyPlayingId === messageId) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsPlayingTTS(false);
      setCurrentlyPlayingId(null);
      return;
    }

    // Check if message already has an audioUrl cached
    const msg = messages.find((m) => m.id === messageId);
    let audioUrl = msg?.audioUrl;

    if (!audioUrl) {
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });

        if (!res.ok) {
          throw new Error('TTS API error');
        }

        const data = await res.json();
        audioUrl = data.audioUrl;

        // Cache audioUrl in message state
        if (audioUrl) {
          setMessages((prev) =>
            prev.map((m) => (m.id === messageId ? { ...m, audioUrl } : m))
          );
        }
      } catch (err) {
        console.error('Error fetching TTS:', err);
        // Fallback to browser Web Speech API SpeechSynthesis if available
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'th-TH';
          utterance.rate = 1.0;
          utterance.pitch = 1.1; // Friendly pitch
          utterance.onstart = () => {
            setIsPlayingTTS(true);
            setCurrentlyPlayingId(messageId);
          };
          utterance.onend = () => {
            setIsPlayingTTS(false);
            setCurrentlyPlayingId(null);
          };
          window.speechSynthesis.speak(utterance);
          return;
        }
        return;
      }
    }

    if (audioUrl) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      setIsPlayingTTS(true);
      setCurrentlyPlayingId(messageId);

      audio.onended = () => {
        setIsPlayingTTS(false);
        setCurrentlyPlayingId(null);
        audioRef.current = null;
      };

      audio.onerror = () => {
        setIsPlayingTTS(false);
        setCurrentlyPlayingId(null);
        audioRef.current = null;
      };

      audio.play().catch((e) => {
        console.error('Failed to play audio element:', e);
        setIsPlayingTTS(false);
        setCurrentlyPlayingId(null);
      });
    }
  };

  // Send message
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessageId = Date.now().toString();
    const userMessage: Message = {
      id: userMessageId,
      sender: 'user',
      text,
      timestamp: Date.now(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      // Build past history context for Gemini (last 10 turns)
      const historyContext = messages.slice(-10).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.text,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyContext,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Server error');
      }

      const data = await res.json();
      const mintMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'mint',
        text: data.text || 'อ่า ติน... สัญญาณเหมือนจะหลุดนิดนึง ทักเค้าใหม่อีกทีนะ!',
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, mintMessage]);
    } catch (err: any) {
      console.error('Chat error:', err);
      const fallbackMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'mint',
        text: 'ติน... ขอโทษทีนะแก พอดีเน็ตเค้ากระตุกนิดหน่อย ลองทักเค้าใหม่อีกรอบนะ!',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, fallbackMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Reset / Clear history
  const handleClearHistory = async () => {
    if (window.confirm('ต้องการเริ่มวันใหม่และล้างประวัติการคุยกับมิ้นท์ไหมแก?')) {
      try {
        const res = await fetch('/api/initial-greeting');
        const data = await res.json();
        const freshGreeting: Message = {
          id: Date.now().toString(),
          sender: 'mint',
          text: data.text || INITIAL_GREETING_FALLBACK,
          timestamp: Date.now(),
        };
        setMessages([freshGreeting]);
      } catch (err) {
        setMessages([
          {
            id: Date.now().toString(),
            sender: 'mint',
            text: INITIAL_GREETING_FALLBACK,
            timestamp: Date.now(),
          },
        ]);
      }
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[100dvh] bg-[#F0F2F5] text-gray-800 font-sans sm:p-4">
      {/* Sleek App Container */}
      <div className="w-full sm:max-w-xl md:max-w-2xl h-[100dvh] sm:h-[92vh] sm:max-h-[920px] bg-white sm:rounded-[36px] sm:shadow-[0_20px_50px_rgba(0,0,0,0.08)] sm:border sm:border-gray-200/70 overflow-hidden flex flex-col relative">
        {/* Top Header */}
        <Header
          onStartVoiceCall={() => setIsLiveCallOpen(true)}
          onOpenProfile={() => setIsProfileOpen(true)}
          onClearHistory={handleClearHistory}
          messageCount={messages.length}
        />

        {/* Main Chat Scroll Container */}
        <main className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 custom-scrollbar flex flex-col justify-between bg-[#FAFBFF]">
          <div className="max-w-2xl mx-auto w-full">
            {/* Welcome Banner Card */}
            <div className="mb-5 p-3.5 rounded-2xl bg-white border border-gray-100 shadow-2xs text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-800 mb-0.5">
                <span role="img" aria-label="leaf">🍃</span>
                <span>ห้องแชทของติน & มิ้นท์ (Fukuoka)</span>
              </div>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                มีเรื่องเครียดจากงานวิจัย AI หรืออยากเล่าอะไร ทักมิ้นท์ได้ตลอดเลยนะแก 🍦✨
              </p>
            </div>

            {/* Messages List */}
            <div className="space-y-1">
              {messages.map((msg) => (
                <ChatMessageBubble
                  key={msg.id}
                  message={msg}
                  onPlayTTS={handlePlayTTS}
                  isPlayingTTS={isPlayingTTS}
                  currentlyPlayingId={currentlyPlayingId}
                />
              ))}

              {/* Loading Indicator */}
              {isLoading && (
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#A8E6CF] to-[#DCEDC1] shrink-0 flex items-center justify-center text-xs shadow-2xs border border-[#A8E6CF]/60">
                    <span role="img" aria-label="Mint leaf">🍃</span>
                  </div>
                  <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-none px-4 py-3 shadow-xs flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#A8E6CF] animate-bounce"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#A8E6CF] animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#A8E6CF] animate-bounce [animation-delay:0.4s]"></span>
                    <span className="text-xs text-gray-400 ml-1.5 font-medium">มิ้นท์กำลังพิมพ์...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>
        </main>

        {/* Suggested Quick Topics */}
        <div className="w-full px-4 sm:px-5 bg-[#FAFBFF]">
          <QuickTopics
            onSelectTopic={(topicText) => handleSendMessage(topicText)}
            disabled={isLoading}
          />
        </div>

        {/* Bottom Chat Input */}
        <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
      </div>

      {/* Profile & Lore Modal */}
      <CharacterProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />

      {/* Live Voice Call Modal */}
      <LiveVoiceCallModal
        isOpen={isLiveCallOpen}
        onClose={() => setIsLiveCallOpen(false)}
      />
    </div>
  );
}
