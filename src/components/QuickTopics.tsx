import React from 'react';
import { QUICK_TOPICS } from '../characterData';
import { Sparkles } from 'lucide-react';

interface QuickTopicsProps {
  onSelectTopic: (text: string) => void;
  disabled?: boolean;
}

export const QuickTopics: React.FC<QuickTopicsProps> = ({ onSelectTopic, disabled }) => {
  return (
    <div className="py-2.5 px-1 max-w-2xl mx-auto w-full">
      <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-1.5 font-medium tracking-wide">
        <Sparkles className="w-3 h-3 text-[#52c293]" />
        <span>หัวข้อชวนคุย:</span>
      </div>
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar scroll-smooth">
        {QUICK_TOPICS.map((topic) => (
          <button
            key={topic.id}
            onClick={() => onSelectTopic(topic.text)}
            disabled={disabled}
            className="flex-shrink-0 text-xs px-3.5 py-1.5 rounded-full bg-white hover:bg-[#F2FAF6] text-gray-700 hover:text-emerald-800 border border-gray-200/80 hover:border-[#A8E6CF] shadow-2xs transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none font-medium whitespace-nowrap"
          >
            {topic.label}
          </button>
        ))}
      </div>
    </div>
  );
};
