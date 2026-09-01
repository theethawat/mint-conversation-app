import fs from "fs/promises";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { MemoryItem, MemoryCategory } from "./src/types";
import { INITIAL_MEMORIES } from "./src/characterData";

const DATA_DIR = path.join(process.cwd(), "data");
const MEMORIES_FILE = path.join(DATA_DIR, "memories.json");

let memoryCache: MemoryItem[] | null = null;
let isInitialized = false;

async function ensureDataFile(): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      await fs.access(MEMORIES_FILE);
    } catch {
      // File does not exist, initialize with INITIAL_MEMORIES
      const initial: MemoryItem[] = INITIAL_MEMORIES.map((item, index) => ({
        id: `seed-memory-${index + 1}`,
        fact: item.fact,
        category: item.category,
        source: item.source,
        timestamp: Date.now() - (INITIAL_MEMORIES.length - index) * 60000,
        pinned: item.pinned ?? true,
      }));
      await fs.writeFile(MEMORIES_FILE, JSON.stringify(initial, null, 2), "utf-8");
      memoryCache = initial;
      isInitialized = true;
      return;
    }
  } catch (err) {
    console.error("Error ensuring data directory/file:", err);
  }
}

export async function getAllMemories(): Promise<MemoryItem[]> {
  if (!isInitialized || !memoryCache) {
    await ensureDataFile();
    try {
      const data = await fs.readFile(MEMORIES_FILE, "utf-8");
      memoryCache = JSON.parse(data);
      isInitialized = true;
    } catch (err) {
      console.error("Failed to read memories file:", err);
      memoryCache = [];
    }
  }
  // Return sorted: pinned first, then newest timestamp
  return [...(memoryCache || [])].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return b.timestamp - a.timestamp;
  });
}

async function saveMemories(memories: MemoryItem[]): Promise<void> {
  memoryCache = memories;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(MEMORIES_FILE, JSON.stringify(memories, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving memories file:", err);
  }
}

export async function addMemory(
  fact: string,
  category: MemoryCategory = "daily_life",
  source: "chat" | "voice" | "manual" = "manual",
  context?: string,
  pinned = false
): Promise<MemoryItem> {
  const memories = await getAllMemories();
  const newMemory: MemoryItem = {
    id: `mem-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    fact: fact.trim(),
    category,
    source,
    timestamp: Date.now(),
    pinned,
    context: context?.trim(),
  };

  memories.unshift(newMemory);
  await saveMemories(memories);
  return newMemory;
}

export async function updateMemory(
  id: string,
  updates: Partial<Omit<MemoryItem, "id">>
): Promise<MemoryItem | null> {
  const memories = await getAllMemories();
  const index = memories.findIndex((m) => m.id === id);
  if (index === -1) return null;

  memories[index] = {
    ...memories[index],
    ...updates,
  };

  await saveMemories(memories);
  return memories[index];
}

export async function deleteMemory(id: string): Promise<boolean> {
  const memories = await getAllMemories();
  const filtered = memories.filter((m) => m.id !== id);
  if (filtered.length === memories.length) return false;

  await saveMemories(filtered);
  return true;
}

export async function togglePinMemory(id: string): Promise<MemoryItem | null> {
  const memories = await getAllMemories();
  const item = memories.find((m) => m.id === id);
  if (!item) return null;

  item.pinned = !item.pinned;
  await saveMemories(memories);
  return item;
}

export function formatMemoriesForPrompt(memories: MemoryItem[]): string {
  if (!memories || memories.length === 0) return "";
  return memories
    .map((m) => {
      const pin = m.pinned ? "⭐ " : "- ";
      const catBadge =
        m.category === "preferences"
          ? "[ของโปรด/ความชอบ]"
          : m.category === "work_study"
          ? "[การเรียน/วิจัย]"
          : m.category === "daily_life"
          ? "[ชีวิตประจำวัน]"
          : m.category === "friendship"
          ? "[มิตรภาพ]"
          : "[เรื่องสำคัญ]";
      return `${pin}${catBadge} ${m.fact}`;
    })
    .join("\n");
}

export async function extractMemoriesFromConversation(
  ai: GoogleGenAI,
  conversations: Array<{ sender: string; text: string }>,
  source: "chat" | "voice" = "chat"
): Promise<MemoryItem[]> {
  if (!conversations || conversations.length === 0) {
    return [];
  }

  // Filter out empty messages
  const validConvos = conversations.filter((c) => c.text && c.text.trim());
  if (validConvos.length === 0) return [];

  const existingMemories = await getAllMemories();
  const existingFactsList = existingMemories
    .map((m, i) => `${i + 1}. ${m.fact}`)
    .join("\n");

  const conversationText = validConvos
    .map((c) => `${c.sender === "user" ? "ติน (Tin)" : "มิ้นท์ (Mint)"}: ${c.text}`)
    .join("\n");

  const extractionPrompt = `
You are an intelligent long-term memory extraction engine for an AI companion application.
You are analyzing a conversation between **Tin (ติน, 28, PhD student in Miyazaki, Japan)** and his female best friend **Mint (มิ้นท์, 27, in Fukuoka, Japan)**.

### Existing Memories Already Known:
${existingFactsList || "(No prior memories stored)"}

### Recent Conversation to Analyze:
${conversationText}

### Your Goal:
Extract any NEW, meaningful facts, personal preferences, foods/flavors he likes, emotions/feelings, research/work milestones, daily habits, or life events revealed by Tin in the conversation that are NOT already covered in the existing memories.

### Extraction Rules:
1. Ignore trivial greetings, conversational fillers (e.g. "สวัสดี", "ครับ", "555", "โอเค", "ใช่เลย", "คิดถึงนะ"), and temporary transient remarks.
2. Formulate each memory as a clear, natural, and concise statement in Thai from a 3rd-person perspective about Tin (e.g. "ตินชอบกินไอติมรสมัทฉะเข้มข้นจากร้านเปิดใหม่ในมิยาซากิ", "ตินกำลังเร่งเขียนเปเปอร์งานวิจัย AI สำหรับงานสัมมนาเดือนหน้า").
3. Assign one of these categories:
   - "preferences": ของโปรด, รสชาติที่ชอบ, สิ่งที่ชอบทำยามว่าง, งานอดิเรก
   - "work_study": การเรียน ป.เอก, งานวิจัย Image Processing/AI, การเขียนเปเปอร์, การทดลองในแล็บ
   - "daily_life": เหตุการณ์ในชีวิตประจำวัน, อากาศ, สุขภาพ, กิจวัตร, เรื่องที่เกิดขึ้นเร็วๆ นี้
   - "friendship": ความทรงจำร่วมกันระหว่างตินกับมิ้นท์, โมเมนต์พิเศษ, คำสัญญาหรือสิ่งที่คุยกันไว้
   - "important": ข้อมูลสำคัญเฉพาะตัว
4. If the conversation does not contain any new memorable facts about Tin or their friendship, return an empty array: []
5. Avoid any duplicated or redundant facts.

### Output Format:
Return ONLY a valid JSON array of objects (no markdown code blocks, no backticks, just pure JSON array):
[
  {
    "fact": "ข้อความความทรงจำภาษาไทยที่กระชับและชัดเจน",
    "category": "preferences" | "work_study" | "daily_life" | "friendship" | "important",
    "context": "ข้อความสั้นๆ จากบทสนทนาที่เป็นที่มาของความทรงจำนี้"
  }
]
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: [{ role: "user", parts: [{ text: extractionPrompt }] }],
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    });

    const responseText = response.text?.trim() || "[]";
    let extractedItems: Array<{
      fact: string;
      category: MemoryCategory;
      context?: string;
    }> = [];

    try {
      const cleaned = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
      extractedItems = JSON.parse(cleaned);
    } catch (parseErr) {
      console.error("Failed to parse memory extraction JSON:", parseErr, responseText);
      return [];
    }

    if (!Array.isArray(extractedItems) || extractedItems.length === 0) {
      return [];
    }

    const newSavedMemories: MemoryItem[] = [];
    for (const item of extractedItems) {
      if (!item.fact || typeof item.fact !== "string" || item.fact.trim().length < 4) {
        continue;
      }

      const isDuplicate = existingMemories.some(
        (m) =>
          m.fact.toLowerCase().trim() === item.fact.toLowerCase().trim() ||
          (item.fact.length > 15 && m.fact.includes(item.fact.substring(0, 15)))
      );

      if (!isDuplicate) {
        const validCategory: MemoryCategory = [
          "preferences",
          "work_study",
          "daily_life",
          "friendship",
          "important",
        ].includes(item.category)
          ? item.category
          : "daily_life";

        const saved = await addMemory(
          item.fact,
          validCategory,
          source,
          item.context || "",
          false
        );
        newSavedMemories.push(saved);
        existingMemories.unshift(saved);
      }
    }

    return newSavedMemories;
  } catch (err) {
    console.error("Error during extractMemoriesFromConversation:", err);
    return [];
  }
}
