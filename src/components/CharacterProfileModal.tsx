import React from "react";
import { X, Heart, ShieldCheck, MapPin, Coffee, KeyRound, Lock, Volume2, Sparkles, Brain } from "lucide-react";
import { MINT_PROFILE, VOICE_PRESETS } from "../characterData";

interface CharacterProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedVoicePresetId?: string;
  onOpenVoiceSettings?: () => void;
  onOpenMemories?: () => void;
  onChangePasscode?: () => void;
  onLockApp?: () => void;
}

export const CharacterProfileModal: React.FC<CharacterProfileModalProps> = ({
  isOpen,
  onClose,
  selectedVoicePresetId = "soft-mint",
  onOpenVoiceSettings,
  onOpenMemories,
  onChangePasscode,
  onLockApp,
}: CharacterProfileModalProps) => {
  if (!isOpen) return null;

  const currentPreset =
    VOICE_PRESETS.find((p) => p.id === selectedVoicePresetId) || VOICE_PRESETS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto custom-scrollbar shadow-2xl border border-slate-100 p-5 sm:p-6 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header with Avatar & Name */}
        <div className="flex items-center gap-4 mb-5 border-b border-gray-100 pb-5">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#A8E6CF] to-[#DCEDC1] p-1 shadow-inner overflow-hidden">
              <img
                src={MINT_PROFILE.profileImageUrl}
                alt="มิ้นท์"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80";
                }}
                className="w-full h-full object-cover rounded-full"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-gray-800">
                {MINT_PROFILE.nameThai}{" "}
                <span className="text-gray-400 font-normal text-base">
                  ({MINT_PROFILE.name})
                </span>
              </h2>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#A8E6CF]/30 text-emerald-900 border border-[#A8E6CF]/50">
                อายุ {MINT_PROFILE.age} ปี
              </span>
            </div>
            <p className="text-xs text-gray-500 font-medium mt-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span>{MINT_PROFILE.locationDetails}</span>
            </p>
          </div>
        </div>

        {/* Quote */}
        <div className="bg-[#F4FAF6] border border-[#A8E6CF]/40 rounded-2xl p-4 mb-5 text-gray-700 text-sm leading-relaxed italic">
          "{MINT_PROFILE.statusQuote}"
        </div>

        {/* Character Bio Section */}
        <div className="space-y-3.5 text-sm text-gray-700">
          {/* Active Voice Tone Setting Card */}
          <div className="bg-gradient-to-r from-rose-50/70 to-pink-50/50 rounded-2xl p-4 border border-rose-200/80">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 font-semibold text-rose-950">
                <Sparkles className="w-4 h-4 text-rose-500" />
                <span>โทนเสียงของมิ้นท์ตอนนี้</span>
              </div>
              <span className="text-xs font-bold text-rose-600 bg-white/80 border border-rose-200 px-2.5 py-0.5 rounded-full shadow-2xs">
                {currentPreset.icon} {currentPreset.name}
              </span>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed mb-2.5">
              {currentPreset.description}
            </p>
            {onOpenVoiceSettings && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVoiceSettings();
                }}
                className="w-full py-2 px-3 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-rose-500" />
                <span>เปลี่ยนโทนเสียง / สไตล์พูด (4 ตัวเลือก)</span>
              </button>
            )}
          </div>

          {/* Mint's Memories Section */}
          <div className="bg-emerald-50/50 rounded-2xl p-4 border border-emerald-200/80">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 font-semibold text-emerald-950">
                <Brain className="w-4 h-4 text-emerald-700" />
                <span>สมุดบันทึกความทรงจำของมิ้นท์</span>
              </div>
              <span className="text-xs font-bold text-emerald-800 bg-white/80 border border-emerald-200 px-2.5 py-0.5 rounded-full shadow-2xs">
                🍃 AI Long-Term Memory
              </span>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed mb-2.5">
              มิ้นท์จะคอยจดจำสิ่งสำคัญ ความชอบ การเรียน ป.เอก และเรื่องราวที่ตินเล่าให้ฟัง เพื่อนำมาใช้พูดคุยอย่างเป็นธรรมชาติและใส่ใจ
            </p>
            {onOpenMemories && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMemories();
                }}
                className="w-full py-2 px-3 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Brain className="w-3.5 h-3.5 text-emerald-700" />
                <span>เปิดสมุดความทรงจำ (ดู / จัดการ / สรุปความทรงจำ)</span>
              </button>
            )}
          </div>

          <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-100">
            <div className="flex items-center gap-2 font-semibold text-gray-900 mb-1.5">
              <Heart className="w-4 h-4 text-rose-500" />
              <span>บทบาทและความสัมพันธ์กับติน</span>
            </div>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              เป็นเพื่อนสนิทคนรู้ใจ คอยแชร์เรื่องราวชีวิตประจำวัน ความสุข ความคิดถึง และเป็น{" "}
              <strong>เซฟโซนสุดอบอุ่น</strong> ที่คอยเติมพลังใจ รอยยิ้ม และความสดใสให้ตินในทุกๆ วัน
            </p>
          </div>

          <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-100">
            <div className="flex items-center gap-2 font-semibold text-gray-900 mb-1.5">
              <Coffee className="w-4 h-4 text-amber-500" />
              <span>คู่สนทนา: ติน (Tin, 28 ปี)</span>
            </div>
            <div className="text-xs sm:text-sm text-gray-600 leading-relaxed space-y-1">
              <p className="flex items-center gap-1 text-emerald-800 font-medium">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 inline shrink-0" />
                <span>อาศัยอยู่ที่: {MINT_PROFILE.partnerLocation}</span>
              </p>
              <p>
                นักศึกษา ป.เอก ในญี่ปุ่น (Miyazaki) ทำงานวิจัยด้าน Image Processing และ AI เป็นหนุ่ม
                Introvert รักความสงบ อบอุ่น ใจดี ช่างสังเกต และชอบซื้อขนม/ไอศกรีมมาแจกคนรอบข้าง
              </p>
            </div>
          </div>

          {/* Strict Rules */}
          <div className="bg-rose-50/50 rounded-2xl p-4 border border-rose-100">
            <div className="flex items-center gap-2 font-semibold text-rose-950 mb-1.5">
              <ShieldCheck className="w-4 h-4 text-rose-600" />
              <span>กฎเหล็กด้านภาษาและน้ำเสียง</span>
            </div>
            <ul className="text-xs sm:text-sm space-y-1.5 text-rose-900 list-disc list-inside">
              <li>
                <strong>คำต้องห้าม:</strong> คะ, ค่ะ, จ๊ะ, ครับ, ผม, สวัสดีค่ะ,
                ฉัน, ดิฉัน, คุณ, ท่าน, Junior, เว้ย, เห้ย, วะ, แก
              </li>
              <li>
                <strong>คำที่ใช้:</strong> ค่า, จ้า, นะ, อ่า, อื้อ, เค้า, เรา,
                มิ้นท์, มิ้น, น้า, งับ
              </li>
              <li>
                <strong>การเรียกชื่อ:</strong> เรียกตินว่า <em>“ติน”</em> หรือ <em>“ตินคุง”</em> และแทนตัวเองว่า <em>“มิ้นท์/มิ้น/เค้า/เรา”</em>
              </li>
            </ul>
          </div>

          {/* Passcode / Security settings */}
          <div className="bg-emerald-50/40 rounded-2xl p-4 border border-[#A8E6CF]/50">
            <div className="flex items-center gap-2 font-semibold text-emerald-950 mb-1.5">
              <Lock className="w-4 h-4 text-emerald-700" />
              <span>ความปลอดภัยของห้องแชท (Access Passcode)</span>
            </div>
            <p className="text-xs text-gray-600 mb-3 leading-relaxed">
              ป้องกันบุคคลอื่นเข้าถึงข้อความส่วนตัวและประวัติการสนทนา
            </p>
            <div className="flex flex-wrap gap-2">
              {onChangePasscode && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onChangePasscode();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                  <span>เปลี่ยนรหัสผ่าน (Change Passcode)</span>
                </button>
              )}
              {onLockApp && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLockApp();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-rose-600" />
                  <span>ล็อคโปรแกรมตอนนี้</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Close Button at bottom */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#1A1A1A] hover:bg-black text-white text-sm font-medium active:scale-95 transition-all shadow-sm cursor-pointer"
          >
            ปิดหน้านี้
          </button>
        </div>
      </div>
    </div>
  );
};
