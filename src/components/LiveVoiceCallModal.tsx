import React, { useEffect, useState, useRef } from "react";
import {
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  Sparkles,
  MessageSquare,
  Loader2,
  Heart,
  ChevronDown,
} from "lucide-react";
import { MINT_PROFILE, VOICE_PRESETS } from "../characterData";
import {
  float32To16BitPCMBase64,
  AudioStreamPlayer,
} from "../utils/audioUtils";
import { LiveTranscriptionItem } from "../types";
import { VoicePresetSelectorModal } from "./VoicePresetSelectorModal";

interface LiveVoiceCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedVoicePresetId: string;
  onSelectVoicePreset: (presetId: string) => void;
  onMemoriesUpdated?: () => void;
}

export const LiveVoiceCallModal: React.FC<LiveVoiceCallModalProps> = ({
  isOpen,
  onClose,
  selectedVoicePresetId,
  onSelectVoicePreset,
  onMemoriesUpdated,
}) => {
  const [callStatus, setCallStatus] = useState<
    "connecting" | "connected" | "error" | "ended"
  >("connecting");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isMintSpeaking, setIsMintSpeaking] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [transcriptions, setTranscriptions] = useState<LiveTranscriptionItem[]>(
    [],
  );
  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playerRef = useRef<AudioStreamPlayer | null>(null);
  const isMutedRef = useRef(false);

  const activePreset =
    VOICE_PRESETS.find((p) => p.id === selectedVoicePresetId) ||
    VOICE_PRESETS[0];

  // Keep isMutedRef in sync
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Call duration counter
  useEffect(() => {
    let timer: any;
    if (callStatus === "connected") {
      timer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [callStatus]);

  // Connect to Live API WebSocket
  useEffect(() => {
    if (!isOpen) return;

    setCallStatus("connecting");
    setErrorMessage(null);
    setCallDuration(0);
    setTranscriptions([]);

    // Initialize Audio Player for Mint's responses
    playerRef.current = new AudioStreamPlayer((isSpeaking) => {
      setIsMintSpeaking(isSpeaking);
    });

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/live?preset=${encodeURIComponent(selectedVoicePresetId)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("Live Voice WebSocket connection opened");
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "connected") {
          setCallStatus("connected");
          startMicCapture();
        } else if (data.type === "audio" && data.audio) {
          playerRef.current?.playChunk(data.audio);
        } else if (data.type === "interrupted") {
          playerRef.current?.stopAll();
          setIsMintSpeaking(false);
        } else if (data.type === "outputTranscription" && data.text) {
          setTranscriptions((prev) => {
            const last = prev[prev.length - 1];
            if (last && last.sender === "mint") {
              return [
                ...prev.slice(0, -1),
                { ...last, text: last.text + data.text },
              ];
            }
            return [
              ...prev,
              {
                id: Date.now().toString(),
                sender: "mint",
                text: data.text,
                timestamp: Date.now(),
              },
            ];
          });
        } else if (data.type === "inputTranscription" && data.text) {
          setTranscriptions((prev) => {
            const last = prev[prev.length - 1];
            if (last && last.sender === "user") {
              return [
                ...prev.slice(0, -1),
                { ...last, text: last.text + data.text },
              ];
            }
            return [
              ...prev,
              {
                id: Date.now().toString(),
                sender: "user",
                text: data.text,
                timestamp: Date.now(),
              },
            ];
          });
        } else if (data.type === "error") {
          setErrorMessage(data.message || "เกิดข้อผิดพลาดในการเชื่อมต่อ");
          setCallStatus("error");
        }
      } catch (err) {
        console.error("Error handling live message:", err);
      }
    };

    ws.onerror = (err) => {
      console.error("Live WebSocket error:", err);
      setErrorMessage("ไม่สามารถเชื่อมต่อ Live Voice Server ได้");
      setCallStatus("error");
    };

    ws.onclose = () => {
      if (callStatus !== "error") {
        setCallStatus("ended");
      }
    };

    return () => {
      cleanupAudio();
      ws.close();
    };
  }, [isOpen, selectedVoicePresetId]);

  const startMicCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      mediaStreamRef.current = stream;

      const AudioCtxClass =
        window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtxClass({ sampleRate: 16000 });
      inputAudioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      // Using bufferSize 2048 or 4096
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return;
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN)
          return;

        const inputChannelData = e.inputBuffer.getChannelData(0);
        const base64PCM = float32To16BitPCMBase64(inputChannelData);

        wsRef.current.send(
          JSON.stringify({
            type: "realtimeInput",
            audio: base64PCM,
          }),
        );
      };

      source.connect(processor);
      processor.connect(audioCtx.destination);
    } catch (err: any) {
      console.error("Failed to get mic access:", err);
      setErrorMessage("กรุณาอนุญาตให้เข้าถึงไมโครโฟนเพื่อคุยโทรศัพท์กับมิ้นท์");
      setCallStatus("error");
    }
  };

  const cleanupAudio = () => {
    playerRef.current?.close();
    playerRef.current = null;

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }

    if (
      inputAudioCtxRef.current &&
      inputAudioCtxRef.current.state !== "closed"
    ) {
      inputAudioCtxRef.current.close();
      inputAudioCtxRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  };

  const handleEndCall = () => {
    // If there were conversations during the call, extract memories
    if (transcriptions.length >= 2) {
      const payload = {
        conversations: transcriptions.map((t) => ({
          sender: t.sender,
          text: t.text,
        })),
        source: "voice",
      };
      fetch("/api/memories/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then(() => {
          onMemoriesUpdated?.();
        })
        .catch((err) => {
          console.error("Error extracting memories from voice call:", err);
        });
    }

    cleanupAudio();
    if (wsRef.current) {
      wsRef.current.close();
    }
    onClose();
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#121417] text-white p-6 sm:p-8 animate-in fade-in duration-200 select-none">
      {/* Top Header */}
      <div className="w-full max-w-md flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#A8E6CF] animate-ping"></span>
          <span className="text-xs tracking-wider uppercase font-semibold text-[#A8E6CF]">
            Gemini Live Voice
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Change Preset Button during call */}
          <button
            onClick={() => setIsPresetModalOpen(true)}
            className="flex items-center gap-1 text-[11px] bg-white/10 hover:bg-white/20 text-rose-200 border border-rose-300/30 px-2.5 py-1 rounded-full backdrop-blur-xs transition-colors cursor-pointer"
            title="เปลี่ยนโทนเสียง"
          >
            <span>{activePreset.icon}</span>
            <span className="hidden xs:inline font-medium">{activePreset.name}</span>
            <ChevronDown className="w-3 h-3 text-gray-400" />
          </button>

          <div className="text-xs font-mono bg-white/10 px-2.5 py-1 rounded-full text-gray-300 backdrop-blur-xs">
            {callStatus === "connected"
              ? formatDuration(callDuration)
              : "กำลังเชื่อมต่อ..."}
          </div>
        </div>
      </div>

      {/* Center: Mint Visual and Waveforms */}
      <div className="flex flex-col items-center justify-center my-auto text-center relative max-w-sm w-full">
        {/* Pulsing Aura */}
        <div className="relative flex items-center justify-center mb-6">
          {/* Animated ripple rings when Mint is speaking */}
          {isMintSpeaking && (
            <>
              <div className="absolute w-44 h-44 rounded-full bg-[#A8E6CF]/20 animate-ping duration-1000" />
              <div className="absolute w-56 h-56 rounded-full bg-[#DCEDC1]/15 animate-pulse duration-700" />
            </>
          )}

          {/* Avatar Container */}
          <div
            className={`w-32 h-32 sm:w-36 sm:h-36 rounded-full p-1 ring-4 ${
              isMintSpeaking
                ? "ring-[#A8E6CF] scale-105 shadow-lg shadow-[#A8E6CF]/30"
                : "ring-white/20"
            } transition-all duration-300 overflow-hidden bg-gradient-to-tr from-[#A8E6CF] to-[#DCEDC1] z-10`}
          >
            <img
              src={MINT_PROFILE.profileImageUrl}
              alt="มิ้นท์ (Mint)"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80";
              }}
              className="w-full h-full object-cover rounded-full"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        {/* Character Name & Status */}
        <h2 className="text-2xl font-bold tracking-tight text-white mb-1">
          {MINT_PROFILE.nameThai}{" "}
          <span className="text-gray-400 text-lg font-normal">
            ({MINT_PROFILE.name})
          </span>
        </h2>
        <p className="text-sm text-[#A8E6CF] flex items-center justify-center gap-1.5 font-medium">
          <span>
            {isMintSpeaking
              ? "มิ้นท์กำลังคุยกับตินอยู่นะ..."
              : "กำลังฟังเสียงตินอยู่นะ... 🍃"}
          </span>
        </p>

        {/* Error message banner */}
        {errorMessage && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200 max-w-xs">
            {errorMessage}
          </div>
        )}

        {/* Live Captions / Transcription Preview */}
        <div className="mt-6 w-full max-h-32 overflow-y-auto px-4 py-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md text-left text-xs custom-scrollbar">
          {transcriptions.length === 0 ? (
            <div className="text-gray-400 text-center py-1 italic">
              {callStatus === "connected"
                ? "เริ่มพูดคุยกับมิ้นท์ได้เลยนะแก..."
                : "กำลังเตรียมสาย..."}
            </div>
          ) : (
            <div className="space-y-2">
              {transcriptions.slice(-3).map((item) => (
                <div key={item.id} className="leading-relaxed">
                  <span
                    className={`font-semibold mr-1.5 ${
                      item.sender === "mint"
                        ? "text-[#A8E6CF]"
                        : "text-gray-300"
                    }`}
                  >
                    {item.sender === "mint" ? "มิ้นท์:" : "ติน:"}
                  </span>
                  <span className="text-gray-100">{item.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="w-full max-w-md flex items-center justify-center gap-6 pt-4 pb-2">
        {/* Mute Toggle Button */}
        <button
          onClick={() => setIsMuted(!isMuted)}
          className={`p-4 rounded-full transition-all active:scale-95 ${
            isMuted
              ? "bg-rose-500 text-white ring-4 ring-rose-400/30"
              : "bg-white/10 text-white hover:bg-white/20 border border-white/15"
          }`}
          title={isMuted ? "เปิดไมค์" : "ปิดไมค์"}
        >
          {isMuted ? (
            <MicOff className="w-6 h-6" />
          ) : (
            <Mic className="w-6 h-6" />
          )}
        </button>

        {/* End Call Button */}
        <button
          onClick={handleEndCall}
          className="p-4.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-xl shadow-rose-600/30 active:scale-95 transition-all"
          title="วางสาย"
        >
          <PhoneOff className="w-6.5 h-6.5 fill-current" />
        </button>
      </div>

      {/* In-call Voice Preset Selection Modal */}
      <VoicePresetSelectorModal
        isOpen={isPresetModalOpen}
        onClose={() => setIsPresetModalOpen(false)}
        selectedPresetId={selectedVoicePresetId}
        onSelectPreset={(presetId) => {
          onSelectVoicePreset(presetId);
          setIsPresetModalOpen(false);
        }}
      />
    </div>
  );
};
