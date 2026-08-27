import React from "react";
import { X, Check, Sparkles, Volume2, Heart } from "lucide-react";
import { VOICE_PRESETS } from "../characterData";
import { VoicePreset } from "../types";

interface VoicePresetSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPresetId: string;
  onSelectPreset: (presetId: string) => void;
  onPreviewVoice?: (preset: VoicePreset) => void;
}

export const VoicePresetSelectorModal: React.FC<VoicePresetSelectorModalProps> = ({
  isOpen,
  onClose,
  selectedPresetId,
  onSelectPreset,
  onPreviewVoice,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-rose-100 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-rose-100/60 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#FFAAA6]/30 to-[#FF8B94]/20 flex items-center justify-center text-rose-600 shadow-2xs">
              <Sparkles className="w-5 h-5 text-rose-500" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-900 leading-tight">
                เลือกโทนเสียง & สไตล์ของมิ้นท์
              </h2>
              <p className="text-xs text-gray-500">
                เลือกเสียงที่ตินชอบสำหรับโทรศัพท์สดและเล่นเสียงข้อความ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Presets List */}
        <div className="p-5 sm:p-6 space-y-3.5 flex-1">
          {VOICE_PRESETS.map((preset) => {
            const isSelected = preset.id === selectedPresetId;
            return (
              <div
                key={preset.id}
                onClick={() => onSelectPreset(preset.id)}
                className={`relative p-4 sm:p-4.5 rounded-2xl border-2 transition-all cursor-pointer text-left ${
                  isSelected
                    ? "bg-rose-50/70 border-rose-400 shadow-sm ring-2 ring-rose-300/30"
                    : "bg-white hover:bg-gray-50/80 border-gray-100 hover:border-gray-200"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl pt-0.5">{preset.icon}</span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-bold text-sm sm:text-base text-gray-900">
                          {preset.nameThai}
                        </h3>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            isSelected
                              ? "bg-rose-500 text-white shadow-2xs"
                              : "bg-rose-100/80 text-rose-700"
                          }`}
                        >
                          {preset.badge}
                        </span>
                      </div>

                      <p className="text-xs text-gray-600 leading-relaxed mb-2.5">
                        {preset.description}
                      </p>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {preset.tags.map((tag, idx) => (
                          <span
                            key={idx}
                            className="text-[11px] text-gray-500 bg-gray-100/90 px-2 py-0.5 rounded-md font-medium"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                        isSelected
                          ? "bg-rose-500 text-white shadow-2xs"
                          : "border-2 border-gray-300 bg-white"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>

                    {onPreviewVoice && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPreviewVoice(preset);
                        }}
                        className="text-xs text-rose-600 hover:text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg flex items-center gap-1 font-medium transition-colors cursor-pointer"
                        title="ทดลองฟังเสียงตัวอย่าง"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>ลองฟัง</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50/95 backdrop-blur-md px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3">
          <span className="text-xs text-gray-500 flex items-center gap-1">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
            <span>เปลี่ยนโทนเสียงได้ตลอดเวลา</span>
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gray-900 hover:bg-black text-white text-xs sm:text-sm font-semibold transition-all shadow-sm active:scale-95 cursor-pointer"
          >
            เลือกเสียงนี้ & เรียบร้อย
          </button>
        </div>
      </div>
    </div>
  );
};
