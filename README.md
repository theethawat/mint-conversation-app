# 🍃 Mint (มิ้นท์) - AI Friend & Safe Zone

A personalized, real-time AI conversation and live voice calling web application built for **Tin** (Miyazaki, Japan) to talk with **Mint (มิ้นท์)**, his cheerful, sweet, and comforting best friend in Fukuoka, Japan.

---

## 🌟 Key Features

1. **Sweet & Caring Best Friend (Mint / มิ้นท์)**:
   - 27-year-old Thai student living in Fukuoka, Japan.
   - Designed specifically as an emotional safe zone and sweet companion for Tin (28, PhD student in Miyazaki, Japan).
   - Strict language rules: avoids stiff corporate or polite particles (`คะ/ค่ะ/ครับ/ฉัน/คุณ`), using cute, natural, intimate spoken Thai (`เค้า/เรา/มิ้นท์/น้า/งับ/ตินคุง`).
   - Conversations focus on daily life, wellbeing, cute moments, food/ice cream, and warmth.

2. **4 Selectable Voice Presets & Tones**:
   - 🌸 **Soft & Sweet Mint (นุ่มละมุน น่ารัก)**: Gentle, sweet, cute, pleasant, and natural conversational tone (*Default*).
   - 🍃 **Cozy Healing Safe Zone (เซฟโซน อบอุ่น ผ่อนคลาย)**: Soothing, gentle, calm, and reassuring safe-space tone.
   - ✨ **Playful Bubbly Bestie (สดใส ร่าเริง เป็นกันเอง)**: Energetic, joyful, lively, and bright tone.
   - 🌿 **Classic Natural Mint (คุยสบายๆ สไตล์เพื่อนสนิท)**: Conversational, clear, and authentic friendly tone.

3. **Gemini Live Real-time Voice Call**:
   - Low-latency bi-directional voice streaming via WebSocket (`/live`) powered by **Gemini Live API**.
   - Real-time spoken transcriptions for both Tin and Mint.
   - In-call voice preset switcher, mute toggle, and live audio waveform animation.

4. **Text-to-Speech (TTS) Message Playback**:
   - Each message in chat can be played with sweet native Thai audio synthesized by Gemini Audio Modalities.

5. **AI Long-Term Memory & Conversation Extraction (สมุดบันทึกความทรงจำของมิ้นท์)**:
   - **Persistent Storage**: Retains personal facts, ice cream preferences, PhD research milestones, and shared moments across server restarts and sessions.
   - **Intelligent Gemini Extraction**: Automatically extracts high-signal facts and memories from both text chat conversations and Gemini Live voice calls.
   - **Omni-channel Context Integration**: Seamlessly weaves remembered facts into text chat responses, Gemini Live phone calls, and personalized daily greetings.
   - **Memory Notebook UI**: Allows Tin to search, filter by category (`ของโปรด`, `การเรียน/วิจัย`, `ชีวิตประจำวัน`, `มิตรภาพ`), pin, edit, delete, or manually record memories anytime.

6. **Passcode Protection & Privacy Lock**:
   - Protects personal chats, voice logs, and memories from unauthorized access with a 4-digit PIN code screen.
   - In-app passcode manager to change the security PIN anytime.

7. **Mobile-First Sleek UI**:
   - Tailored for seamless mobile and desktop experiences with modern pastel-accented interfaces, quick topic chips, and responsive smooth scrolling.

---

## 🛠️ Tech Stack & Architecture

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide Icons, Web Audio API (PCM conversion & streaming audio player).
- **Backend**: Node.js, Express, WebSocket (`ws`), `@google/genai` TypeScript SDK.
- **AI Models**:
  - **Gemini 3.7 Flash**: High-speed, context-rich personality and conversational intelligence.
  - **Gemini 3.1 Flash Live API (`gemini-3.1-flash-live-preview`)**: Ultra-low-latency real-time voice conversations.
  - **Gemini 3.1 Flash TTS Preview (`gemini-3.1-flash-tts-preview`)**: High-fidelity speech generation with selectable voices (`Zephyr`, `Aoede`, `Leda`, `Kore`).

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A Google Gemini API Key (`GEMINI_API_KEY`)

### Environment Setup

Create or verify `.env`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
APP_PASSCODE=tin2026
```

### Running Locally

```bash
# Install dependencies
npm install

# Start development server (Port 3000)
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

---

## 💖 Acknowledgements & Credits

- **Made with**: [Google AI Studio](https://ai.studio/) & [Gemini API](https://ai.google.dev/)
- **AI Coding Agent**: Built using Google DeepMind's Antigravity Agent & Gemini models
- **Character & Concept**: Customized for Tin (Miyazaki, Japan) & Mint (Fukuoka, Japan)

> *This app was made using Gemini and Google AI Studio.*
