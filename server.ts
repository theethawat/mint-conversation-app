import express from "express";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { WebSocketServer, WebSocket } from "ws";
import dotenv from "dotenv";
import {
  MINT_SYSTEM_INSTRUCTION,
  INITIAL_GREETING_FALLBACK,
  buildMintSystemInstruction,
} from "./src/characterData";
import {
  getAllMemories,
  addMemory,
  updateMemory,
  deleteMemory,
  togglePinMemory,
  extractMemoriesFromConversation,
} from "./memoryService";

dotenv.config();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not configured.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function pcmToWav(
  pcmData: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16,
): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmData.length;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmData]);
}

function cleanTextForTts(text: string): string {
  if (!text) return "";
  // Strip emojis, markdown symbols, and extra whitespace to keep Thai TTS pronunciation natural and clean
  return text
    .replace(
      /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F018}-\u{1F270}\u{2388}\u{2B05}\u{2B06}\u{2B07}\u{2B1B}\u{2B1C}\u{2B50}\u{2B55}\u{200D}\u{FE0F}]/gu,
      "",
    )
    .replace(/[*_#`~[\]()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getVoicePresetConfig(presetId?: string) {
  switch (presetId) {
    case "cozy-safezone":
      return {
        voiceName: "Zephyr",
        ttsDirective: "Say softly, calmly, and soothingly: ",
        liveInstruction:
          "\n\n[VOICE STYLE - COZY SAFE ZONE]: You are on a phone call with your best friend Tin. Speak in a gentle, warm, peaceful, and soothing tone in natural conversational Thai. Act as an unburdening, comforting safe space for Tin.",
      };
    case "playful-bestie":
      return {
        voiceName: "Leda",
        ttsDirective: "Say cheerfully, playfully, and brightly: ",
        liveInstruction:
          "\n\n[VOICE STYLE - PLAYFUL BESTIE]: You are on a phone call with your best friend Tin. Speak in a lively, cheerful, friendly, and bright tone full of smiles and positive energy in natural conversational Thai.",
      };
    case "natural-mint":
      return {
        voiceName: "Kore",
        ttsDirective: "Say naturally, clearly, and warmly: ",
        liveInstruction:
          "\n\n[VOICE STYLE - NATURAL MINT]: You are on a phone call with your best friend Tin. Speak in a natural, friendly, clear, and relaxed conversational Thai tone like close friends chatting easily.",
      };
    case "soft-mint":
    default:
      return {
        voiceName: "Aoede",
        ttsDirective: "Say in a soft, sweet, gentle voice: ",
        liveInstruction:
          "\n\n[VOICE STYLE - SOFT & SWEET MINT]: You are on a phone call with your best friend Tin. Speak in a soft, gentle, sweet, cute, and natural conversational Thai tone. Keep your voice pleasant, caring, and soothing like a close female best friend.",
      };
  }
}

let runtimePasscode: string = process.env.APP_PASSCODE || "tin2026";

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = 3000;

  app.use(express.json({ limit: "10mb" }));

  // Auth / Passcode endpoints
  app.post("/api/verify-passcode", (req, res) => {
    const { passcode } = req.body;
    const currentPass = runtimePasscode || process.env.APP_PASSCODE || "tin2026";
    if (typeof passcode === "string" && passcode.trim() === currentPass.trim()) {
      res.json({ success: true, message: "Passcode verified successfully." });
    } else {
      res.status(401).json({ success: false, message: "รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง" });
    }
  });

  app.post("/api/change-passcode", (req, res) => {
    const { currentPasscode, newPasscode } = req.body;
    const currentPass = runtimePasscode || process.env.APP_PASSCODE || "tin2026";
    
    if (typeof currentPasscode !== "string" || currentPasscode.trim() !== currentPass.trim()) {
      res.status(401).json({ success: false, message: "รหัสผ่านเดิมไม่ถูกต้อง" });
      return;
    }

    if (!newPasscode || typeof newPasscode !== "string" || newPasscode.trim().length < 4) {
      res.status(400).json({ success: false, message: "รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร" });
      return;
    }

    runtimePasscode = newPasscode.trim();
    res.json({ success: true, message: "เปลี่ยนรหัสผ่านเรียบร้อยแล้ว" });
  });

  // ==========================================
  // Memory Management & Extraction Endpoints
  // ==========================================

  // Get all memories
  app.get("/api/memories", async (req, res) => {
    try {
      const memories = await getAllMemories();
      res.json({ memories });
    } catch (err: any) {
      console.error("Error in GET /api/memories:", err);
      res.status(500).json({ error: "Failed to fetch memories" });
    }
  });

  // Add a new memory manually
  app.post("/api/memories", async (req, res) => {
    try {
      const { fact, category, pinned, context } = req.body;
      if (!fact || typeof fact !== "string" || fact.trim().length === 0) {
        res.status(400).json({ error: "Fact text is required" });
        return;
      }

      const memory = await addMemory(
        fact.trim(),
        category || "daily_life",
        "manual",
        context,
        Boolean(pinned)
      );
      res.json({ success: true, memory });
    } catch (err: any) {
      console.error("Error in POST /api/memories:", err);
      res.status(500).json({ error: "Failed to add memory" });
    }
  });

  // Update an existing memory
  app.put("/api/memories/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { fact, category, pinned, context } = req.body;
      const updated = await updateMemory(id, {
        ...(fact !== undefined && { fact: fact.trim() }),
        ...(category !== undefined && { category }),
        ...(pinned !== undefined && { pinned }),
        ...(context !== undefined && { context }),
      });

      if (!updated) {
        res.status(404).json({ error: "Memory not found" });
        return;
      }

      res.json({ success: true, memory: updated });
    } catch (err: any) {
      console.error("Error in PUT /api/memories/:id:", err);
      res.status(500).json({ error: "Failed to update memory" });
    }
  });

  // Delete a memory
  app.delete("/api/memories/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await deleteMemory(id);
      if (!deleted) {
        res.status(404).json({ error: "Memory not found" });
        return;
      }
      res.json({ success: true, message: "Memory deleted successfully" });
    } catch (err: any) {
      console.error("Error in DELETE /api/memories/:id:", err);
      res.status(500).json({ error: "Failed to delete memory" });
    }
  });

  // Toggle pin status of a memory
  app.post("/api/memories/:id/pin", async (req, res) => {
    try {
      const { id } = req.params;
      const updated = await togglePinMemory(id);
      if (!updated) {
        res.status(404).json({ error: "Memory not found" });
        return;
      }
      res.json({ success: true, memory: updated });
    } catch (err: any) {
      console.error("Error in POST /api/memories/:id/pin:", err);
      res.status(500).json({ error: "Failed to toggle pin on memory" });
    }
  });

  // Extract memories from a conversation list or transcript
  app.post("/api/memories/extract", async (req, res) => {
    try {
      const { conversations, source } = req.body;
      if (!conversations || !Array.isArray(conversations) || conversations.length === 0) {
        res.status(400).json({ error: "Conversations array is required" });
        return;
      }

      const ai = getGeminiClient();
      const newMemories = await extractMemoriesFromConversation(
        ai,
        conversations,
        source === "voice" ? "voice" : "chat"
      );

      const all = await getAllMemories();
      res.json({
        newMemories,
        totalMemories: all.length,
        message:
          newMemories.length > 0
            ? `มิ้นท์บันทึกความทรงจำใหม่ได้ ${newMemories.length} เรื่องแล้วน้า 🍃`
            : "มิ้นท์จำเรื่องราวในนี้ได้หมดแล้วจ้า ไม่มีเรื่องใหม่เพิ่มเติมนะ",
      });
    } catch (err: any) {
      console.error("Error in /api/memories/extract:", err);
      res.status(500).json({ error: "Failed to extract memories" });
    }
  });

  // Chat endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history } = req.body;
      if (!message && (!history || history.length === 0)) {
        res.status(400).json({ error: "Message or history is required" });
        return;
      }

      const ai = getGeminiClient();

      // Retrieve all long-term memories to build dynamic system instruction
      const memories = await getAllMemories();
      const dynamicSystemInstruction = buildMintSystemInstruction(memories);

      // Build contents array for Gemini
      const contents: Array<{ role: string; parts: Array<{ text: string }> }> =
        [];

      if (Array.isArray(history)) {
        for (const item of history) {
          if (item.text && item.role) {
            contents.push({
              role: item.role === "user" ? "user" : "model",
              parts: [{ text: item.text }],
            });
          }
        }
      }

      if (message) {
        contents.push({
          role: "user",
          parts: [{ text: message }],
        });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents,
        config: {
          systemInstruction: dynamicSystemInstruction,
          temperature: 0.9,
          topP: 0.95,
        },
      });

      const responseText = response.text || "";
      res.json({ text: responseText });

      // Asynchronously trigger intelligent memory extraction in the background
      if (message && message.trim().length > 5) {
        setTimeout(async () => {
          try {
            const recentConvo = [
              ...(Array.isArray(history)
                ? history.slice(-4).map((h: any) => ({
                    sender: h.role === "user" ? "user" : "mint",
                    text: h.text,
                  }))
                : []),
              { sender: "user", text: message },
              { sender: "mint", text: responseText },
            ];
            await extractMemoriesFromConversation(ai, recentConvo, "chat");
          } catch (extractErr) {
            console.error("Background memory extraction error:", extractErr);
          }
        }, 100);
      }
    } catch (err: any) {
      console.error("Error in /api/chat:", err);
      res.status(500).json({
        error: err.message || "Failed to generate response from Mint",
        fallback:
          "ติน... ขอโทษทีนะแก พอดีสัญญาณเน็ตเค้ากระตุกนิดหน่อย ลองทักเค้าใหม่อีกทีนะ!",
      });
    }
  });

  // TTS endpoint for Mint's voice playback
  app.post("/api/tts", async (req, res) => {
    try {
      const { text, preset } = req.body;
      if (!text) {
        res.status(400).json({ error: "Text is required for TTS" });
        return;
      }

      const cleanText = cleanTextForTts(text);
      if (!cleanText) {
        res.status(400).json({ error: "No speakable text found" });
        return;
      }

      const ai = getGeminiClient();
      const presetConfig = getVoicePresetConfig(preset);

      const promptText = `${presetConfig.ttsDirective}${cleanText}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [
          {
            parts: [
              {
                text: promptText,
              },
            ],
          },
        ],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: presetConfig.voiceName },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(500).json({ error: "No audio generated" });
        return;
      }

      // Convert PCM to standard WAV buffer so frontend plays it effortlessly
      const pcmBuffer = Buffer.from(base64Audio, "base64");
      const wavBuffer = pcmToWav(pcmBuffer, 24000, 1, 16);
      const wavBase64 = wavBuffer.toString("base64");

      res.json({
        audioUrl: `data:audio/wav;base64,${wavBase64}`,
      });
    } catch (err: any) {
      console.error("Error in /api/tts:", err);
      res.status(500).json({ error: err.message || "TTS generation failed" });
    }
  });

  // Initial greeting endpoint
  app.get("/api/initial-greeting", async (req, res) => {
    try {
      const ai = getGeminiClient();
      const memories = await getAllMemories();
      const dynamicSystemInstruction = buildMintSystemInstruction(memories);

      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents:
          "ทักทายตินในฐานะมิ้นท์ เพื่อนสนิทที่น่ารัก อ่อนหวาน เป็นกันเอง โดยชวนคุยเรื่องชีวิตประจำวัน อากาศที่มิยาซากิ ความเป็นอยู่ สิ่งที่ตินชอบ หรือเรื่องที่ตินเคยเล่าให้ฟังด้วยความเป็นเพื่อนที่อบอุ่นและจริงใจ ตามกฎและบุคลิกภาพอย่างเคร่งครัด",
        config: {
          systemInstruction: dynamicSystemInstruction,
          temperature: 0.9,
        },
      });
      res.json({ text: response.text || INITIAL_GREETING_FALLBACK });
    } catch (err) {
      console.error("Error generating greeting:", err);
      res.json({ text: INITIAL_GREETING_FALLBACK });
    }
  });

  // WebSocket Server for Gemini Live API real-time voice call
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    const parsedUrl = new URL(
      request.url || "",
      `http://${request.headers.host}`,
    );
    if (parsedUrl.pathname === "/live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    }
  });

  wss.on("connection", async (clientWs: WebSocket, request: http.IncomingMessage) => {
    console.log("Client connected to Live Voice WebSocket");
    let session: any = null;
    const callTranscript: Array<{ sender: "user" | "mint"; text: string }> = [];

    try {
      const parsedUrl = new URL(
        request.url || "",
        `http://${request.headers.host || "localhost"}`,
      );
      const presetId = parsedUrl.searchParams.get("preset") || "soft-mint";
      const presetConfig = getVoicePresetConfig(presetId);

      const ai = getGeminiClient();

      // Retrieve memories for live voice call context
      const memories = await getAllMemories();
      const liveSystemInstruction =
        buildMintSystemInstruction(memories) + presetConfig.liveInstruction;

      session = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            languageCode: "th-TH",
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: presetConfig.voiceName },
            },
          },
          systemInstruction: liveSystemInstruction,
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;

            // Handle audio output from Mint
            const audioData =
              message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audioData) {
              clientWs.send(
                JSON.stringify({ type: "audio", audio: audioData }),
              );
            }

            // Handle output transcription (Mint's spoken words)
            const outputTrans = (message.serverContent as any)
              ?.outputAudioTranscription?.text;
            if (outputTrans) {
              clientWs.send(
                JSON.stringify({
                  type: "outputTranscription",
                  text: outputTrans,
                }),
              );

              const last = callTranscript[callTranscript.length - 1];
              if (last && last.sender === "mint") {
                last.text += outputTrans;
              } else {
                callTranscript.push({ sender: "mint", text: outputTrans });
              }
            }

            // Handle input transcription (Tin's spoken words)
            const inputTrans = (message.serverContent as any)
              ?.inputAudioTranscription?.text;
            if (inputTrans) {
              clientWs.send(
                JSON.stringify({
                  type: "inputTranscription",
                  text: inputTrans,
                }),
              );

              const last = callTranscript[callTranscript.length - 1];
              if (last && last.sender === "user") {
                last.text += inputTrans;
              } else {
                callTranscript.push({ sender: "user", text: inputTrans });
              }
            }

            // Handle model turnaround / completion
            if (message.serverContent?.turnComplete) {
              clientWs.send(JSON.stringify({ type: "turnComplete" }));
            }

            // Handle interruption
            if (message.serverContent?.interrupted) {
              clientWs.send(JSON.stringify({ type: "interrupted" }));
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: "sessionClosed" }));
            }
          },
          onerror: (error: any) => {
            console.error("Gemini Live session error:", error);
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: "error",
                  message: error?.message || "Live session error",
                }),
              );
            }
          },
        },
      });

      clientWs.send(JSON.stringify({ type: "connected" }));

      // Handle messages from client
      clientWs.on("message", (rawData) => {
        try {
          const data = JSON.parse(rawData.toString());
          if (data.type === "realtimeInput" && data.audio) {
            session?.sendRealtimeInput({
              audio: { data: data.audio, mimeType: "audio/pcm;rate=16000" },
            });
          } else if (data.type === "text" && data.text) {
            session?.sendRealtimeInput({
              text: data.text,
            });
          }
        } catch (e) {
          console.error("Error parsing client live message:", e);
        }
      });

      clientWs.on("close", () => {
        try {
          session?.close();
        } catch (e) {
          // ignore
        }

        // When call ends, extract any new memories from the voice transcript in the background
        if (callTranscript.length >= 2) {
          setTimeout(async () => {
            try {
              await extractMemoriesFromConversation(ai, callTranscript, "voice");
            } catch (err) {
              console.error("Error extracting memories from voice call transcript:", err);
            }
          }, 200);
        }
      });
    } catch (err: any) {
      console.error("Failed to initialize Live API session:", err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            type: "error",
            message:
              err?.message || "Could not connect to Gemini Live voice server.",
          }),
        );
      }
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Mint & Tin Chat Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
