export interface Message {
  id: string;
  sender: "user" | "mint";
  text: string;
  timestamp: number;
  audioUrl?: string;
  isStreaming?: boolean;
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
