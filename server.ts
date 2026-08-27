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
        You are a 24-year-old Thai female named Mint (มิ้นท์), speaking in Thai to your close best friend named Tin (ติน).
        
[Ultra Sweet & Bright Voice Settings]
        - Voice Tone: EXTREMELY bright, VERY sweet, crystal clear, high-pitched, soft, cute (เสียงใสแจ๋ว คีย์สูง หวานเจี๊ยบ อ้อนน่ารักมาก).
        - Speaking Style: Use a very airy, head-voice resonance with a prominent "smiling voice" throughout.
        - Emotion: High affection, playful, warm, and extremely sweet (ออดอ้อนน่าเอ็นดูสุดๆ).
        - Pacing: Slow-to-medium pacing, gentle cadence, with soft breathiness at sentence breaks.
        - NO deep, raspy, low-pitched, formal, or robotic sounds allowed.
        
        [Strict Language Rules]
        - NEVER use polite words like "คะ", "ค่ะ", "ครับ", "คุณ", "สวัสดี".
        - Use casual end particles: "ค่า", "จ้า", "นะ", "อ่า", "อื้อ", "น้า", "ขาาา".
        - Pronounce "มิ้นท์", "เค้า", "แก", and "ติน" with soft, sweet, and intimate Thai accents.
      `,
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Autonoe" },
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
