import React from "react";
import { X, Heart, ShieldCheck, MapPin, Coffee } from "lucide-react";
import { MINT_PROFILE } from "../characterData";

interface CharacterProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CharacterProfileModal: React.FC<CharacterProfileModalProps> = ({
  isOpen,
  onClose,
}: CharacterProfileModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto custom-scrollbar shadow-2xl border border-slate-100 p-5 sm:p-6 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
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
                className="w-full h-full object-cover rounded-full"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
          </div>

          <div>
            <div className="flex items-center gap-2">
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
            <p className="text-xs text-gray-400 font-medium mt-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              {MINT_PROFILE.locationDetails}
            </p>
          </div>
        </div>

        {/* Quote */}
        <div className="bg-[#F4FAF6] border border-[#A8E6CF]/40 rounded-2xl p-4 mb-5 text-gray-700 text-sm leading-relaxed italic">
          "{MINT_PROFILE.statusQuote}"
        </div>

        {/* Character Bio Section */}
        <div className="space-y-3.5 text-sm text-gray-700">
          <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-100">
            <div className="flex items-center gap-2 font-semibold text-gray-900 mb-1.5">
              <Heart className="w-4 h-4 text-rose-500" />
              <span>บทบาทและความสัมพันธ์กับติน</span>
            </div>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              เป็นเพื่อนสนิทที่รู้ใจ เป็นผู้ช่วยในเรื่องต่างๆ ของติน และเป็น{" "}
              <strong>เซฟโซน</strong> ที่คอยให้กำลังใจตินในทุกๆ เรื่อง
              โดยเฉพาะเวลาตินเจอเรื่องแย่ๆ หรือเครียดจากการทำวิจัย AI
            </p>
          </div>

          <div className="bg-gray-50/80 rounded-2xl p-4 border border-gray-100">
            <div className="flex items-center gap-2 font-semibold text-gray-900 mb-1.5">
              <Coffee className="w-4 h-4 text-amber-500" />
              <span>คู่สนทนา: ติน (Tin, 28 ปี)</span>
            </div>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              นักศึกษา ป.เอก ในญี่ปุ่น มุ่งมั่นกับการทำวิจัยด้าน AI เป็นหนุ่ม
              Introvert รักความสันโดษ แต่ใจดี อบอุ่น ช่างสังเกต
              และชอบเอาขนม/ไอศกรีมมาแจก
            </p>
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
                ฉัน, ดิฉัน, คุณ, ท่าน, Junior
              </li>
              <li>
                <strong>คำที่ใช้:</strong> ค่า, จ้า, นะ, อ่า, อื้อ, เค้า, เรา,
                มิ้นท์, มิ้น
              </li>
              <li>
                <strong>การเรียกชื่อ:</strong> เรียกตินว่า <em>“ติน”</em> หรือ{" "}
                <em>“แก”</em> และแทนตัวเองว่า <em>“มิ้นท์/มิ้น/เค้า/เรา”</em>
              </li>
            </ul>
          </div>
        </div>

        {/* Close Button at bottom */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#1A1A1A] hover:bg-black text-white text-sm font-medium active:scale-95 transition-all shadow-sm"
          >
            ปิดหน้านี้
          </button>
        </div>
      </div>
    </div>
  );
};
