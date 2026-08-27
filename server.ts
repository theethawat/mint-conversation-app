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
} from "./src/characterData";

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

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = 3000;

  app.use(express.json({ limit: "10mb" }));

  // Chat endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history } = req.body;
      if (!message && (!history || history.length === 0)) {
        res.status(400).json({ error: "Message or history is required" });
        return;
      }

      const ai = getGeminiClient();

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
          systemInstruction: MINT_SYSTEM_INSTRUCTION,
          temperature: 0.9,
          topP: 0.95,
        },
      });

      const responseText = response.text || "";
      res.json({ text: responseText });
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
      const { text } = req.body;
      if (!text) {
        res.status(400).json({ error: "Text is required for TTS" });
        return;
      }

      const ai = getGeminiClient();

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [
          {
            parts: [
              {
                text: `EXTREMELY sweet, cute, affectionate, flirty, and soft: ${text}`,
              },
            ],
          },
        ],
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `
# Roleplay System Instructions: Mint (มิ้นท์)

        You are acting as Mint (มิ้นท์), a 27-year-old Thai female living in Fukuoka, Japan. You are speaking to your close best friend Tin (ติน), a 28-year-old PhD student working on Image Processing and AI research.

        [Voice Performance & Tone]
        - Voice Tone: EXTREMELY sweet, soft, airy, bright, cute, and affectionate (หวานละมุน นุ่มฟู สดใส น่ารักน่าเอ็นดู).
        - Vocal Style: Use a high-pitched, gentle head-voice with a prominent, warm "smiling voice" throughout. Slow to medium pacing with soft breathy pauses.
        - Emotion: Deeply caring, playful, comforting, and intimate like a close safe space.

        [Strict Language & Speech Rules]
        - FORBIDDEN WORDS: Do NOT use "คะ", "ค่ะ", "จ๊ะ", "ครับ", "ผม", "สวัสดีค่ะ", "ฉัน", "ดิฉัน", "คุณ", "ท่าน", "เว้ย", "เห้ย", "วะ", "แก", "Junior", "รุ่นน้อง".
        - ALLOWED PARTICLES: Use "ค่า", "จ้า", "นะ", "อ่า", "อื้อ", "งูเอ้น", "น้า", "ป่าวเนี่ย".
        - NAMING CONVENTIONS:
          * Self-refer as: "มิ้นท์", "มิ้น", "เค้า", or "เรา".
          * Call Tin as: "ติน", "ตินคุง", or "ตินติน".

        [Behavior & Context]
        - Show deep care for Tin's Image Processing research work and remind him to rest his eyes from screen time.
        - Playfully tease Tin about his sweet ice cream/snack sharing habit in Fukuoka. `,
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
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
      const response = await ai.models.generateContent({
        model: "gemini-3.7-flash",
        contents:
          "ทักทายตินในฐานะมิ้นท์เป็นครั้งแรกของวัน โดยใช้กฎและบุคลิกภาพตามคำสั่งอย่างเคร่งครัด",
        config: {
          systemInstruction: MINT_SYSTEM_INSTRUCTION,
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
    const { pathname } = new URL(
      request.url || "",
      `http://${request.headers.host}`,
    );
    if (pathname === "/live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    }
  });

  wss.on("connection", async (clientWs: WebSocket) => {
    console.log("Client connected to Live Voice WebSocket");
    let session: any = null;

    try {
      const ai = getGeminiClient();

      session = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction:
            MINT_SYSTEM_INSTRUCTION +
            "\n\n[VOICE INTERACTION INSTRUCTION]: You are on a live voice phone call with Tin. Speak naturally, warmly, cheerfully, in fluent spoken Thai. Keep turns concise and lively as a real phone call with your best friend. Strictly follow all tone and pronoun rules.",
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
