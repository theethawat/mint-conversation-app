import React, { useState, useEffect } from "react";
import {
  Lock,
  Unlock,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  Heart,
  HelpCircle,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { MINT_PROFILE } from "../characterData";

interface PasscodeLockScreenProps {
  onAuthenticated: () => void;
}

export const PasscodeLockScreen: React.FC<PasscodeLockScreenProps> = ({
  onAuthenticated,
}) => {
  const [passcode, setPasscode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [shake, setShake] = useState(false);

  // Focus input automatically on mount
  useEffect(() => {
    const inputEl = document.getElementById("passcode-input");
    inputEl?.focus();
  }, []);

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!passcode.trim() || isLoading) return;

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/verify-passcode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        if (rememberMe) {
          localStorage.setItem("mint_app_authenticated", "true");
          localStorage.setItem("mint_app_auth_timestamp", Date.now().toString());
        } else {
          sessionStorage.setItem("mint_app_authenticated", "true");
        }
        onAuthenticated();
      } else {
        // Fallback check against local custom passcode or default
        const localCustomPass = localStorage.getItem("mint_custom_passcode");
        if (
          (localCustomPass && passcode.trim() === localCustomPass) ||
          passcode.trim() === "tin2026"
        ) {
          if (rememberMe) {
            localStorage.setItem("mint_app_authenticated", "true");
          }
          onAuthenticated();
          return;
        }

        setErrorMsg(data.message || "รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง");
        triggerShake();
      }
    } catch (err) {
      // Offline fallback
      const localCustomPass = localStorage.getItem("mint_custom_passcode");
      if (
        (localCustomPass && passcode.trim() === localCustomPass) ||
        passcode.trim() === "tin2026"
      ) {
        if (rememberMe) {
          localStorage.setItem("mint_app_authenticated", "true");
        }
        onAuthenticated();
      } else {
        setErrorMsg("รหัสผ่านไม่ถูกต้อง (รหัสเริ่มต้น: tin2026)");
        triggerShake();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const handleQuickDigit = (num: string) => {
    setPasscode((prev) => prev + num);
  };

  const handleClear = () => {
    setPasscode("");
    setErrorMsg(null);
  };

  return (
    <div className="flex items-center justify-center min-h-[100dvh] bg-[#F0F2F5] text-gray-800 font-sans p-4 select-none">
      {/* Sleek Authentication Card Container */}
      <div
        className={`w-full max-w-[400px] bg-white rounded-[36px] shadow-[0_20px_50px_rgba(0,0,0,0.08)] border border-gray-200/80 overflow-hidden flex flex-col p-6 sm:p-8 relative ${
          shake ? "animate-shake" : ""
        }`}
      >
        {/* Top Floating Security Badge */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#A8E6CF]/25 text-emerald-900 border border-[#A8E6CF]/40 text-[11px] font-semibold">
            <Lock className="w-3 h-3 text-emerald-700" />
            <span>Private Space Security</span>
          </div>
          <button
            onClick={() => setShowHint(!showHint)}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1"
            title="คำใบ้รหัสผ่าน"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>

        {/* Character Avatar & Welcome Text */}
        <div className="flex flex-col items-center text-center mt-2 mb-6">
          <div className="relative mb-3.5">
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#A8E6CF] to-[#DCEDC1] p-1 shadow-inner flex items-center justify-center">
              <img
                src={MINT_PROFILE.profileImageUrl}
                alt="มิ้นท์"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = "none";
                }}
                className="w-full h-full object-cover rounded-full"
              />
              <span className="text-3xl filter drop-shadow-xs">🍃</span>
            </div>
            <div className="absolute bottom-0 right-0 w-4.5 h-4.5 bg-green-500 border-2 border-white rounded-full"></div>
          </div>

          <h2 className="text-xl font-bold text-gray-800 leading-tight">
            พื้นที่ส่วนตัวของติน & มิ้นท์
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            กรุณายืนยันรหัสผ่านเพื่อเข้าใช้งานห้องแชท
          </p>
        </div>

        {/* Password Input Form */}
        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-1.5">
            <div className="relative flex items-center">
              <div className="absolute left-3.5 text-gray-400">
                <KeyRound className="w-4 h-4" />
              </div>
              <input
                id="passcode-input"
                type={showPassword ? "text" : "password"}
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="กรอกรหัสผ่าน (เช่น tin2026)"
                disabled={isLoading}
                className="w-full pl-10 pr-10 py-3 bg-gray-50 hover:bg-gray-100/70 focus:bg-white text-gray-800 text-sm font-medium rounded-2xl border border-gray-200 focus:border-[#A8E6CF] focus:ring-2 focus:ring-[#A8E6CF]/40 outline-hidden transition-all placeholder:text-gray-400 placeholder:font-normal"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 text-gray-400 hover:text-gray-600 p-1 transition-colors"
                title={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <p className="text-xs text-rose-500 font-medium pl-1 animate-in fade-in">
                {errorMsg}
              </p>
            )}
          </div>

          {/* Quick Digit Shortcuts */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleQuickDigit(num)}
                className="py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 active:bg-gray-200 text-gray-700 font-semibold text-sm transition-all border border-gray-100"
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="py-2.5 rounded-xl bg-gray-50 hover:bg-rose-50 text-gray-500 hover:text-rose-600 font-medium text-xs transition-all border border-gray-100"
            >
              ล้าง
            </button>
            <button
              type="button"
              onClick={() => handleQuickDigit("0")}
              className="py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 active:bg-gray-200 text-gray-700 font-semibold text-sm transition-all border border-gray-100"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPasscode("tin2026")}
              className="py-2.5 rounded-xl bg-[#A8E6CF]/20 hover:bg-[#A8E6CF]/35 text-emerald-800 font-medium text-xs transition-all border border-[#A8E6CF]/30"
              title="ใส่รหัสผ่านเริ่มต้น"
            >
              Default
            </button>
          </div>

          {/* Remember me & Options */}
          <div className="flex items-center justify-between text-xs text-gray-500 pt-1 px-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300"
              />
              <span>จดจำอุปกรณ์นี้</span>
            </label>

            <button
              type="button"
              onClick={() => setShowHint(!showHint)}
              className="text-gray-500 hover:text-emerald-700 underline text-xs"
            >
              {showHint ? "ซ่อนคำใบ้" : "ลืมรหัสผ่าน?"}
            </button>
          </div>

          {/* Hint Card */}
          {showHint && (
            <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/70 text-amber-900 text-xs leading-relaxed animate-in fade-in">
              <div className="font-semibold flex items-center gap-1.5 mb-1 text-amber-950">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>คำใบ้รหัสผ่านเริ่มต้น</span>
              </div>
              <p>
                รหัสผ่านเริ่มต้นของระบบคือ:{" "}
                <strong className="font-mono bg-white px-1.5 py-0.5 rounded border border-amber-200 text-amber-900">
                  tin2026
                </strong>{" "}
                (คุณสามารถเปลี่ยนรหัสผ่านนี้ได้ตลอดเวลาในหน้าข้อมูลโปรไฟล์)
              </p>
            </div>
          )}

          {/* Submit Unlock Button */}
          <button
            type="submit"
            disabled={!passcode.trim() || isLoading}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#1A1A1A] hover:bg-black active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer mt-3"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#A8E6CF]" />
                <span>กำลังตรวจสอบ...</span>
              </>
            ) : (
              <>
                <span>ปลดล็อคเข้าใช้งาน</span>
                <ArrowRight className="w-4 h-4 text-[#A8E6CF]" />
              </>
            )}
          </button>
        </form>

        {/* Security Notice Footer */}
        <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Protected Private Session • Fukuoka Safe Zone</span>
        </div>
      </div>
    </div>
  );
};
