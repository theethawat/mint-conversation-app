export interface Message {
  id: string;
  sender: "user" | "mint";
  text: string;
  timestamp: number;
  audioUrl?: string;
  isStreaming?: boolean;
}

export interface VoicePreset {
  id: string;
  name: string;
  nameThai: string;
  description: string;
  voiceName: string; // Prebuilt voice in Gemini Live / TTS: "Zephyr", "Aoede", "Leda", "Kore"
  icon: string;
  badge: string;
  tags: string[];
}

export interface CharacterProfile {
  name: string;
  nameThai: string;
  role: string;
  age: number;
  location: string;
  locationDetails: string;
  appearance: string;
  personality: string;
  partnerName: string;
  partnerLocation: string;
  partnerInfo: string;
  statusQuote: string;
  profileImageUrl: string;
}

export interface LiveTranscriptionItem {
  id: string;
  sender: "user" | "mint";
  text: string;
  timestamp: number;
  isFinal?: boolean;
}
