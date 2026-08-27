import React, { useState } from "react";
import { X, KeyRound, Check, AlertCircle, Loader2, ShieldCheck } from "lucide-react";

interface ChangePasscodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangePasscodeModal: React.FC<ChangePasscodeModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [currentPasscode, setCurrentPasscode] = useState("");
  const [newPasscode, setNewPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!currentPasscode.trim()) {
      setErrorMsg("กรุณากรอกรหัสผ่านเดิม");
      return;
    }

    if (newPasscode.trim().length < 4) {
      setErrorMsg("รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร");
      return;
    }

    if (newPasscode !== confirmPasscode) {
      setErrorMsg("รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/change-passcode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPasscode: currentPasscode.trim(),
          newPasscode: newPasscode.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        localStorage.setItem("mint_custom_passcode", newPasscode.trim());
        setSuccessMsg("เปลี่ยนรหัสผ่านสำเร็จเรียบร้อยแล้ว!");
        setTimeout(() => {
          onClose();
          setCurrentPasscode("");
          setNewPasscode("");
          setConfirmPasscode("");
          setSuccessMsg(null);
        }, 1500);
      } else {
        setErrorMsg(data.message || "เปลี่ยนรหัสผ่านไม่สำเร็จ");
      }
    } catch (err) {
      // Local fallback
      localStorage.setItem("mint_custom_passcode", newPasscode.trim());
      setSuccessMsg("เปลี่ยนรหัสผ่านในเครื่องนี้เรียบร้อยแล้ว!");
      setTimeout(() => {
        onClose();
        setCurrentPasscode("");
        setNewPasscode("");
        setConfirmPasscode("");
        setSuccessMsg(null);
      }, 1500);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200 select-none">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 relative animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-400 hover:text-gray-700 flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-2 mb-1">
          <div className="p-2 rounded-xl bg-[#A8E6CF]/30 text-emerald-800">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-gray-800 text-base">เปลี่ยนรหัสผ่าน</h3>
            <p className="text-xs text-gray-400">กำหนดรหัสผ่านความปลอดภัยใหม่</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 mt-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              รหัสผ่านปัจจุบัน
            </label>
            <input
              type="password"
              value={currentPasscode}
              onChange={(e) => setCurrentPasscode(e.target.value)}
              placeholder="รหัสผ่านปัจจุบัน (เช่น tin2026)"
              className="w-full px-3.5 py-2.5 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-hidden focus:border-[#A8E6CF] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              รหัสผ่านใหม่
            </label>
            <input
              type="password"
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              placeholder="รหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร)"
              className="w-full px-3.5 py-2.5 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-hidden focus:border-[#A8E6CF] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              ยืนยันรหัสผ่านใหม่
            </label>
            <input
              type="password"
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(e.target.value)}
              placeholder="ยืนยันรหัสผ่านใหม่อีกครั้ง"
              className="w-full px-3.5 py-2.5 bg-gray-50 rounded-xl border border-gray-200 text-sm outline-hidden focus:border-[#A8E6CF] focus:bg-white"
            />
          </div>

          {errorMsg && (
            <div className="flex items-center gap-1.5 text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-100">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 font-medium">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 py-2.5 rounded-xl bg-[#1A1A1A] hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                "บันทึกรหัสผ่าน"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
