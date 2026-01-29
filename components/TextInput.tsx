'use client';

import { useState } from 'react';
import { FileText, Sparkles, Info, ChevronRight } from 'lucide-react';

interface TextInputProps {
  onSubmit: (text: string) => void;
}

const SAMPLE_COVER_LETTER = `Tharun Kalluru
tharun99.kalluru@gmail.com
(571) 564-8010
in/tharunkalluru

January 28, 2026

Hiring Manager
Contentstack
San Francisco, CA

Dear Hiring Manager,

I am writing to express my strong interest in the Senior Product Manager position at Contentstack. With my experience building and launching AI-powered products that drive measurable business impact, I am confident in my ability to contribute to your team's continued success.

In my current role as AI Product Manager at Contentstack, I have led the development and launch of an LLM-powered AI Assistant that is now used by over 60 enterprises, reducing deployment failures by 50%. I also streamlined the Brand Kit UX with one-click templates, boosting adoption by 40% and generating $1.8M in annual revenue lift. These experiences have honed my ability to identify user needs, drive cross-functional alignment, and deliver products that create real value.

Previously, as a Product Manager at Teamup, I launched a referral campaign that grew marketplace signups by 18% and 17K MAU within a month. I also redesigned the onboarding UX, improving seller activation by 23%, and introduced in-app chat and ratings that reduced disputes by 33%. My work consistently focuses on understanding user behavior and translating insights into features that drive growth.

I am particularly excited about the opportunity to contribute to Contentstack's mission of empowering digital experiences. My background in AI/ML, combined with my technical fluency in Python, SQL, and modern GenAI tools, positions me well to build innovative products that meet the evolving needs of your customers.

I would welcome the opportunity to discuss how my experience and passion for product innovation can contribute to Contentstack's continued growth. Thank you for considering my application.

Sincerely,

Tharun Kalluru`;

export default function TextInput({ onSubmit }: TextInputProps) {
  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const handleSubmit = () => {
    if (text.trim()) {
      onSubmit(text);
    }
  };

  const handleLoadSample = () => {
    setText(SAMPLE_COVER_LETTER);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.metaKey && text.trim()) {
      handleSubmit();
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">
            <FileText className="w-4.5 h-4.5 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Paste Your Cover Letter</h2>
            <p className="text-xs text-zinc-500">GPT-generated text works best</p>
          </div>
        </div>
        <button
          onClick={handleLoadSample}
          className="group flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-emerald-400 bg-white/5 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/30 transition-all duration-200"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Try Sample
        </button>
      </div>

      {/* Info Banner */}
      <div className="flex items-start gap-3 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
        <Info className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-zinc-400 leading-relaxed">
          <span className="text-emerald-400 font-medium">Tip:</span> Include your contact info at the top, 
          followed by the date, recipient details, salutation, body paragraphs, closing, and your name.
          The parser will automatically structure your letter.
        </p>
      </div>

      {/* Textarea */}
      <div className={`relative rounded-xl transition-all duration-300 ${isFocused ? 'ring-2 ring-emerald-500/50' : ''}`}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={handleKeyDown}
          placeholder={`Paste your cover letter text here...

Example format:

Your Name
your.email@example.com
(555) 123-4567

January 28, 2026

Hiring Manager
Company Name
City, State

Dear Hiring Manager,

Opening paragraph expressing interest in the position...

Body paragraphs highlighting your experience and achievements...

Closing paragraph with call to action...

Sincerely,

Your Name`}
          className="w-full h-[340px] bg-black/30 border border-white/10 rounded-xl p-4 text-white text-sm
                     placeholder:text-zinc-600 focus:outline-none resize-none font-mono leading-relaxed
                     scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent"
        />
        {/* Character count */}
        <div className="absolute bottom-3 right-3 text-xs text-zinc-600">
          {text.length > 0 && `${text.length.toLocaleString()} characters`}
        </div>
      </div>

      {/* Submit Button */}
      <button
        onClick={handleSubmit}
        disabled={!text.trim()}
        className="group relative w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm
                   disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-300
                   bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500
                   text-white shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 hover:scale-[1.01]
                   active:scale-[0.99]"
      >
        <Sparkles className="w-4 h-4" />
        <span>Format Cover Letter</span>
        <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        {/* Keyboard hint */}
        {text.trim() && (
          <span className="absolute right-4 text-[10px] text-white/50 font-normal hidden sm:block">
            <kbd className="px-1.5 py-0.5 bg-white/10 rounded">⌘</kbd> + <kbd className="px-1.5 py-0.5 bg-white/10 rounded">↵</kbd>
          </span>
        )}
      </button>
    </div>
  );
}
