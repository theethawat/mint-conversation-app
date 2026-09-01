import React, { useState, useEffect } from "react";
import {
  X,
  Brain,
  Sparkles,
  Search,
  Plus,
  Pin,
  Trash2,
  Edit2,
  Check,
  Loader2,
  MessageCircle,
  PhoneCall,
  PenTool,
  Bookmark,
  Calendar,
  AlertCircle,
  ChevronRight,
  Filter,
} from "lucide-react";
import { MemoryItem, MemoryCategory, Message } from "../types";

interface MemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  chatMessages?: Message[];
  onMemoryCountChange?: (count: number) => void;
}

const CATEGORIES: Array<{
  id: MemoryCategory | "all";
  label: string;
  icon: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
}> = [
  {
    id: "all",
    label: "ทั้งหมด",
    icon: "🍃",
    color: "text-emerald-700",
    badgeBg: "bg-emerald-50",
    badgeText: "text-emerald-800",
    borderColor: "border-emerald-200",
  },
  {
    id: "preferences",
    label: "ของโปรด & ความชอบ",
    icon: "🍦",
    color: "text-pink-700",
    badgeBg: "bg-pink-50",
    badgeText: "text-pink-800",
    borderColor: "border-pink-200",
  },
  {
    id: "work_study",
    label: "ป.เอก & วิจัย AI",
    icon: "🎓",
    color: "text-indigo-700",
    badgeBg: "bg-indigo-50",
    badgeText: "text-indigo-800",
    borderColor: "border-indigo-200",
  },
  {
    id: "daily_life",
    label: "ชีวิตประจำวัน",
    icon: "🌴",
    color: "text-amber-700",
    badgeBg: "bg-amber-50",
    badgeText: "text-amber-800",
    borderColor: "border-amber-200",
  },
  {
    id: "friendship",
    label: "มิตรภาพ & โมเมนต์",
    icon: "💖",
    color: "text-rose-700",
    badgeBg: "bg-rose-50",
    badgeText: "text-rose-800",
    borderColor: "border-rose-200",
  },
];

export const MemoryModal: React.FC<MemoryModalProps> = ({
  isOpen,
  onClose,
  chatMessages = [],
  onMemoryCountChange,
}) => {
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    MemoryCategory | "all"
  >("all");

  // New Memory Form State
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newFact, setNewFact] = useState("");
  const [newCategory, setNewCategory] =
    useState<MemoryCategory>("preferences");
  const [newPinned, setNewPinned] = useState(false);

  // Edit Memory State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFact, setEditFact] = useState("");
  const [editCategory, setEditCategory] =
    useState<MemoryCategory>("daily_life");

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchMemories = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/memories");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setMemories(data.memories || []);
      onMemoryCountChange?.(data.memories?.length || 0);
    } catch (err) {
      console.error("Error fetching memories:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchMemories();
    }
  }, [isOpen]);

  const handleExtractFromChat = async () => {
    if (extracting) return;
    if (chatMessages.length === 0) {
      showToast("ยังไม่มีบทสนทนาในแชทให้สรุปจ้า");
      return;
    }

    try {
      setExtracting(true);
      const payload = {
        conversations: chatMessages.map((m) => ({
          sender: m.sender,
          text: m.text,
        })),
        source: "chat",
      };

      const res = await fetch("/api/memories/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Extraction failed");
      const data = await res.json();
      await fetchMemories();
      showToast(data.message || "สรุปความทรงจำเรียบร้อยแล้ว!");
    } catch (err) {
      console.error("Extract error:", err);
      showToast("เกิดข้อผิดพลาดในการสรุปความทรงจำ");
    } finally {
      setExtracting(false);
    }
  };

  const handleCreateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFact.trim()) return;

    try {
      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fact: newFact.trim(),
          category: newCategory,
          pinned: newPinned,
        }),
      });

      if (!res.ok) throw new Error("Failed to add memory");
      setNewFact("");
      setIsAddingNew(false);
      await fetchMemories();
      showToast("บันทึกความทรงจำใหม่เรียบร้อยแล้ว 🍃");
    } catch (err) {
      console.error("Create memory error:", err);
      showToast("ไม่สามารถบันทึกได้");
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editFact.trim()) return;

    try {
      const res = await fetch(`/api/memories/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fact: editFact.trim(),
          category: editCategory,
        }),
      });

      if (!res.ok) throw new Error("Failed to update");
      setEditingId(null);
      await fetchMemories();
      showToast("อัปเดตความทรงจำแล้ว");
    } catch (err) {
      console.error("Edit error:", err);
      showToast("ไม่สามารถแก้ไขได้");
    }
  };

  const handleTogglePin = async (id: string) => {
    try {
      const res = await fetch(`/api/memories/${id}/pin`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to toggle pin");
      await fetchMemories();
    } catch (err) {
      console.error("Pin toggle error:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("ต้องการลบความทรงจำนี้ใช่ไหมติน?")) return;

    try {
      const res = await fetch(`/api/memories/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      await fetchMemories();
      showToast("ลบความทรงจำเรียบร้อยแล้ว");
    } catch (err) {
      console.error("Delete error:", err);
      showToast("ไม่สามารถลบได้");
    }
  };

  if (!isOpen) return null;

  const filteredMemories = memories.filter((m) => {
    const matchesCategory =
      selectedCategory === "all" || m.category === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      m.fact.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.context && m.context.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const getSourceBadge = (source: string) => {
    switch (source) {
      case "voice":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-medium">
            <PhoneCall className="w-2.5 h-2.5" /> เสียงคุยสด
          </span>
        );
      case "chat":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-medium">
            <MessageCircle className="w-2.5 h-2.5" /> จากแชท
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-50 text-gray-600 border border-gray-200 text-[10px] font-medium">
            <PenTool className="w-2.5 h-2.5" /> จดบันทึกเอง
          </span>
        );
    }
  };

  const getCategoryMeta = (cat: MemoryCategory) => {
    return (
      CATEGORIES.find((c) => c.id === cat) || {
        id: cat,
        label: "ทั่วไป",
        icon: "📌",
        badgeBg: "bg-gray-50",
        badgeText: "text-gray-700",
        borderColor: "border-gray-200",
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-slate-100 flex flex-col relative">
        {/* Toast Alert */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 text-white px-4 py-2 rounded-full text-xs font-medium shadow-lg backdrop-blur-xs flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
            <Sparkles className="w-3.5 h-3.5 text-[#A8E6CF]" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-gray-100 bg-gradient-to-r from-[#F4FAF6] via-white to-[#FFF9F9]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#A8E6CF] to-[#DCEDC1] p-0.5 flex items-center justify-center shadow-xs border border-[#A8E6CF]/60">
                <Brain className="w-6 h-6 text-emerald-800" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-gray-800">
                    สมุดบันทึกความทรงจำของมิ้นท์
                  </h2>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#A8E6CF]/40 text-emerald-900 border border-[#A8E6CF]/60">
                    {memories.length} เรื่อง
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  เรื่องราว ความชอบ และสิ่งสำคัญที่มิ้นท์จดจำเกี่ยวกับติน 🍃
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Action Bar (Extract from Chat + Add Memory) */}
          <div className="flex flex-wrap items-center gap-2 mt-4 pt-2">
            <button
              onClick={handleExtractFromChat}
              disabled={extracting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#A8E6CF] to-[#c1f3dc] hover:from-[#94dbbe] hover:to-[#b0edce] text-gray-800 text-xs font-semibold shadow-2xs hover:shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {extracting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700" />
                  <span>กำลังวิเคราะห์บทสนทนา...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                  <span>สรุปความทรงจำจากแชท (AI Extract)</span>
                </>
              )}
            </button>

            <button
              onClick={() => setIsAddingNew(!isAddingNew)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isAddingNew ? "ยกเลิก" : "บันทึกเรื่องใหม่เอง"}</span>
            </button>
          </div>
        </div>

        {/* Add Memory Form Dropdown */}
        {isAddingNew && (
          <form
            onSubmit={handleCreateMemory}
            className="p-4 bg-emerald-50/50 border-b border-[#A8E6CF]/40 animate-in slide-in-from-top-3 duration-200"
          >
            <div className="text-xs font-bold text-emerald-950 mb-2 flex items-center gap-1.5">
              <PenTool className="w-3.5 h-3.5 text-emerald-700" />
              <span>เพิ่มเรื่องที่อยากให้มิ้นท์จดจำเกี่ยวกับติน:</span>
            </div>
            <textarea
              value={newFact}
              onChange={(e) => setNewFact(e.target.value)}
              placeholder="เช่น ตินชอบดื่มชาเขียวมัทฉะร้อนตอนดึก, ชอบไปเดินเล่นที่สวนสาธารณะริมทะเล..."
              className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-emerald-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#A8E6CF] text-gray-800 placeholder-gray-400 resize-none h-20"
              required
            />
            <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-600 font-medium">หมวดหมู่:</span>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as MemoryCategory)
                  }
                  className="text-xs py-1 px-2.5 rounded-lg border border-gray-200 bg-white text-gray-700 focus:outline-none"
                >
                  <option value="preferences">🍦 ของโปรด & ความชอบ</option>
                  <option value="work_study">🎓 ป.เอก & วิจัย AI</option>
                  <option value="daily_life">🌴 ชีวิตประจำวัน</option>
                  <option value="friendship">💖 มิตรภาพ & โมเมนต์</option>
                  <option value="important">⭐ เรื่องสำคัญ</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 text-xs text-gray-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={newPinned}
                    onChange={(e) => setNewPinned(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-0"
                  />
                  <span>ปักหมุดไว้บนสุด</span>
                </label>

                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  บันทึก
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Search & Category Filter Header */}
        <div className="px-4 sm:px-6 py-3 border-b border-gray-100 bg-gray-50/60 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาความทรงจำ..."
              className="w-full pl-8.5 pr-3 py-1.5 text-xs bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-400 text-gray-800 placeholder-gray-400 shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
              >
                ×
              </button>
            )}
          </div>

          {/* Category Chips Scroll */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto custom-scrollbar pb-1 sm:pb-0">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 border ${
                    active
                      ? `${cat.badgeBg} ${cat.badgeText} ${cat.borderColor} shadow-2xs`
                      : "bg-white text-gray-500 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Memory List Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar space-y-3 bg-[#FAFBFC]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <Loader2 className="w-7 h-7 animate-spin text-[#A8E6CF] mb-2" />
              <p className="text-xs">กำลังโหลดสมุดความทรงจำ...</p>
            </div>
          ) : filteredMemories.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 text-2xl">
                🍃
              </div>
              <h3 className="text-sm font-bold text-gray-700 mb-1">
                {searchQuery ? "ไม่พบความทรงจำที่ค้นหา" : "ยังไม่มีข้อมูลในหมวดนี้"}
              </h3>
              <p className="text-xs text-gray-400 max-w-xs mx-auto mb-4">
                {searchQuery
                  ? "ลองเปลี่ยนคำค้นหา หรือพิมพ์คำอื่นๆ ดูนะ"
                  : "คุยกับมิ้นท์ตามปกติ หรือกดปุ่ม 'สรุปความทรงจำจากแชท' ด้านบนได้เลยน้า"}
              </p>
            </div>
          ) : (
            filteredMemories.map((m) => {
              const isEditing = editingId === m.id;
              const catMeta = getCategoryMeta(m.category);

              return (
                <div
                  key={m.id}
                  className={`bg-white rounded-2xl p-4 border transition-all hover:shadow-xs group ${
                    m.pinned
                      ? "border-amber-200/90 bg-gradient-to-r from-amber-50/25 to-white"
                      : "border-gray-100"
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <textarea
                        value={editFact}
                        onChange={(e) => setEditFact(e.target.value)}
                        className="w-full text-xs sm:text-sm p-2 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 text-gray-800"
                        rows={3}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={editCategory}
                          onChange={(e) =>
                            setEditCategory(e.target.value as MemoryCategory)
                          }
                          className="text-xs py-1 px-2 rounded-lg border border-gray-200 bg-white"
                        >
                          <option value="preferences">🍦 ของโปรด & ความชอบ</option>
                          <option value="work_study">🎓 ป.เอก & วิจัย AI</option>
                          <option value="daily_life">🌴 ชีวิตประจำวัน</option>
                          <option value="friendship">💖 มิตรภาพ & โมเมนต์</option>
                          <option value="important">⭐ เรื่องสำคัญ</option>
                        </select>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1 rounded-lg text-xs text-gray-500 hover:bg-gray-100"
                          >
                            ยกเลิก
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(m.id)}
                            className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                          >
                            บันทึก
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Top Meta Line: Badges & Controls */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Category Badge */}
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${catMeta.badgeBg} ${catMeta.badgeText} ${catMeta.borderColor}`}
                          >
                            <span>{catMeta.icon}</span>
                            <span>{catMeta.label}</span>
                          </span>

                          {/* Source Badge */}
                          {getSourceBadge(m.source)}

                          {/* Pinned Badge */}
                          {m.pinned && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                              ⭐ ปักหมุด
                            </span>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 opacity-75 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleTogglePin(m.id)}
                            className={`p-1 rounded-md transition-colors ${
                              m.pinned
                                ? "text-amber-500 hover:bg-amber-50"
                                : "text-gray-300 hover:text-gray-500 hover:bg-gray-100"
                            }`}
                            title={m.pinned ? "ยกเลิกปักหมุด" : "ปักหมุดความทรงจำ"}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => {
                              setEditingId(m.id);
                              setEditFact(m.fact);
                              setEditCategory(m.category);
                            }}
                            className="p-1 rounded-md text-gray-300 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                            title="แก้ไข"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDelete(m.id)}
                            className="p-1 rounded-md text-gray-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="ลบ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Fact Text */}
                      <p className="text-xs sm:text-sm text-gray-800 leading-relaxed font-medium">
                        {m.fact}
                      </p>

                      {/* Context Quote snippet if present */}
                      {m.context && (
                        <div className="mt-2 text-[11px] text-gray-400 italic bg-gray-50/80 px-2.5 py-1 rounded-lg border border-gray-100">
                          "{m.context}"
                        </div>
                      )}

                      {/* Timestamp */}
                      <div className="mt-2 text-[10px] text-gray-400 flex items-center gap-1">
                        <Calendar className="w-2.5 h-2.5" />
                        <span>
                          {new Date(m.timestamp).toLocaleDateString("th-TH", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-white flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-1 text-[11px]">
            <span>🍃</span>
            <span>มิ้นท์จะนำข้อมูลเหล่านี้ไปใช้พูดคุยกับตินโดยอัตโนมัติ</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
};
