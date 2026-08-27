import React, { useState } from 'react';
import { Volume2, VolumeX, Copy, Check, Sparkles, Loader2 } from 'lucide-react';
import { Message } from '../types';

interface ChatMessageBubbleProps {
  message: Message;
  onPlayTTS: (messageId: string, text: string) => Promise<void>;
  isPlayingTTS: boolean;
  currentlyPlayingId: string | null;
}

export const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({
  message,
  onPlayTTS,
  isPlayingTTS,
  currentlyPlayingId,
}) => {
  const isMint = message.sender === 'mint';
  const isPlayingThis = isPlayingTTS && currentlyPlayingId === message.id;
  const [copied, setCopied] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTTSClick = async () => {
    if (loadingAudio) return;
    try {
      setLoadingAudio(true);
      await onPlayTTS(message.id, message.text);
    } finally {
      setLoadingAudio(false);
    }
  };

  const timeString = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={`flex w-full mb-4.5 ${
        isMint ? 'justify-start' : 'justify-end'
      } items-start gap-2.5 group`}
    >
      {/* Mint Avatar */}
      {isMint && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#A8E6CF] to-[#DCEDC1] shrink-0 mt-1 flex items-center justify-center text-xs shadow-2xs overflow-hidden border border-[#A8E6CF]/60">
          <span role="img" aria-label="Mint leaf">🍃</span>
        </div>
      )}

      {/* Bubble Container */}
      <div className="max-w-[82%] sm:max-w-[75%] flex flex-col">
        <div
          className={`p-4 rounded-2xl transition-all ${
            isMint
              ? 'bg-white rounded-tl-none shadow-xs border border-gray-100 text-gray-700'
              : 'bg-[#1A1A1A] rounded-tr-none shadow-md text-white'
          }`}
        >
          {/* Message Text */}
          <p className={`text-[15px] leading-relaxed whitespace-pre-wrap break-words ${isMint ? 'text-gray-700' : 'text-gray-100 font-normal'}`}>
            {message.text}
            {message.isStreaming && (
              <span className="inline-block w-1.5 h-4 bg-[#A8E6CF] ml-1 animate-pulse" />
            )}
          </p>
        </div>

        {/* Bottom Bar: Timestamp and Actions */}
        <div
          className={`flex items-center gap-1.5 mt-1 text-[10px] font-medium ${
            isMint
              ? 'justify-between ml-1 text-gray-400'
              : 'justify-end mr-1 text-gray-400'
          }`}
        >
          <div className="flex items-center gap-1">
            <span>{timeString}</span>
            {!isMint && <span className="text-blue-500 font-bold ml-0.5">✓✓</span>}
          </div>

          {isMint && !message.isStreaming && (
            <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
              {/* TTS Voice button */}
              <button
                onClick={handleTTSClick}
                disabled={loadingAudio}
                className={`p-1 rounded-md transition-colors flex items-center gap-1 ${
                  isPlayingThis
                    ? 'bg-[#A8E6CF]/40 text-emerald-800 font-medium'
                    : 'hover:bg-gray-100 text-gray-400 hover:text-gray-700'
                }`}
                title="ฟังเสียงมิ้นท์พูด"
              >
                {loadingAudio ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                ) : isPlayingThis ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-emerald-600 animate-bounce" />
                    <span className="text-[10px] text-emerald-700">กำลังพูด...</span>
                  </>
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Copy button */}
              <button
                onClick={handleCopy}
                className="p-1 rounded-md hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                title="คัดลอกข้อความ"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
