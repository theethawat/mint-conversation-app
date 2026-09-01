import React from "react";
import { Phone, Info, Trash2, MapPin, Lock, Sparkles, Volume2, Brain } from "lucide-react";
import { MINT_PROFILE, VOICE_PRESETS } from "../characterData";

interface HeaderProps {
  onStartVoiceCall: () => void;
  onOpenProfile: () => void;
  onOpenVoiceSettings: () => void;
  onOpenMemories: () => void;
  onClearHistory: () => void;
  onLockApp: () => void;
  selectedVoicePresetId: string;
  messageCount: number;
  memoryCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  onStartVoiceCall,
  onOpenProfile,
  onOpenVoiceSettings,
  onOpenMemories,
  onClearHistory,
  onLockApp,
  selectedVoicePresetId,
  messageCount,
  memoryCount = 0,
}) => {
  const currentPreset =
    VOICE_PRESETS.find((p) => p.id === selectedVoicePresetId) || VOICE_PRESETS[0];

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-gray-100 px-4 py-3.5 sm:px-6">
      <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
        {/* Left: Avatar & Info */}
        <div
          onClick={onOpenProfile}
          className="flex items-center gap-3 cursor-pointer group hover:opacity-95 transition-opacity"
          title="ดูโปรไฟล์มิ้นท์"
          role="button"
          tabIndex={0}
        >
          <div className="relative">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-tr from-[#A8E6CF] to-[#DCEDC1] p-0.5 shadow-inner flex items-center justify-center overflow-hidden">
              <img
                src={MINT_PROFILE.profileImageUrl}
                alt="มิ้นท์ (Mint)"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80";
                }}
                className="w-full h-full object-cover rounded-full group-hover:scale-105 transition-transform duration-300"
                referrerPolicy="no-referrer"
              />
            </div>
            {/* Online Indicator */}
            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full shadow-2xs"></div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-gray-800 text-base sm:text-lg leading-tight">
                {MINT_PROFILE.nameThai}{" "}
                <span className="text-gray-400 font-normal text-sm">
                  ({MINT_PROFILE.name})
                </span>
              </h1>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#A8E6CF]/30 text-emerald-800 border border-[#A8E6CF]/50">
                เพื่อนสนิท
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium tracking-wide mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block"></span>
              <span className="uppercase text-[11px]">ออนไลน์</span>
              <span className="text-gray-300">•</span>
              <span className="text-gray-500 font-normal flex items-center gap-1">
                <MapPin className="w-3 h-3 text-rose-400 inline" />
                ฟุกุโอกะ
              </span>
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Voice Tone Selector Button */}
          <button
            onClick={onOpenVoiceSettings}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold border border-rose-200 shadow-2xs transition-colors cursor-pointer"
            title={`เปลี่ยนโทนเสียงของมิ้นท์ (ปัจจุบัน: ${currentPreset.nameThai})`}
          >
            <span>{currentPreset.icon}</span>
            <span className="hidden md:inline">{currentPreset.name}</span>
          </button>

          {/* Voice Call Button */}
          <button
            onClick={onStartVoiceCall}
            className="flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 rounded-full bg-gradient-to-r from-[#A8E6CF] to-[#c2f2dc] text-gray-800 text-xs sm:text-sm font-semibold shadow-2xs hover:shadow-xs hover:from-[#97dfc4] hover:to-[#b1eccf] active:scale-95 transition-all border border-[#94dbbe]/40 cursor-pointer"
            title="โทรคุยสดกับมิ้นท์ (Gemini Live Audio)"
          >
            <Phone className="w-3.5 h-3.5 fill-slate-800" />
            <span className="hidden sm:inline">โทรคุยสด</span>
            <span className="sm:hidden">โทร</span>
          </button>

          {/* Memory Notebook Button */}
          <button
            onClick={onOpenMemories}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200 shadow-2xs transition-all active:scale-95 cursor-pointer relative"
            title={`สมุดบันทึกความทรงจำของมิ้นท์ (${memoryCount} เรื่อง)`}
            aria-label="Mint's Memories"
          >
            <Brain className="w-3.5 h-3.5 text-emerald-700" />
            <span className="hidden sm:inline">ความทรงจำ</span>
            {memoryCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center -ml-0.5">
                {memoryCount}
              </span>
            )}
          </button>

          {/* Character Profile Modal Trigger */}
          <button
            onClick={onOpenProfile}
            className="w-8 h-8 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors border border-gray-100 cursor-pointer"
            title="ข้อมูลโปรไฟล์ & กฎบทสนทนา"
            aria-label="Profile Info"
          >
            <Info className="w-4 h-4" />
          </button>

          {/* Lock App Button */}
          <button
            onClick={onLockApp}
            className="w-8 h-8 rounded-full bg-gray-50 hover:bg-amber-50 text-gray-400 hover:text-amber-700 flex items-center justify-center transition-colors border border-gray-100 cursor-pointer"
            title="ล็อคหน้าจอ (Passcode Lock)"
            aria-label="Lock App"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>

          {/* Reset/Clear Chat button */}
          {messageCount > 1 && (
            <button
              onClick={onClearHistory}
              className="w-8 h-8 rounded-full bg-gray-50 hover:bg-rose-50 text-gray-400 hover:text-rose-600 flex items-center justify-center transition-colors border border-gray-100 cursor-pointer"
              title="เริ่มวันใหม่ / ล้างแชท"
              aria-label="Clear chat"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

