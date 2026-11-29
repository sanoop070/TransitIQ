import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  MessageSquareText,
  Minimize2,
  Send,
  Sparkles,
  User,
} from 'lucide-react';

function generateMissionReply(question, target, inferenceResult, telemetrySettings) {
  const q = question.toLowerCase();
  const depthPct = (target.depthPpm / 10000).toFixed(3);
  const verdictStr = inferenceResult ? inferenceResult.verdict : 'pending inference';
  const confStr = inferenceResult
    ? `${(inferenceResult.model_confidence * 100).toFixed(1)}%`
    : 'not run yet';

  if (q.includes('verdict') || q.includes('robovetter') || q.includes('ai') || q.includes('predict') || q.includes('false')) {
    if (!inferenceResult) {
      return `Right now we're locked on **${target.name}** (${target.kic}), and we haven't triggered the live vetting run yet! Hit **"Run Live AI + Vetting Inference"** in the Vetting Drawer and I'll walk you through the PyTorch 1D CNN score and Robovetter-Lite checks.`;
    }
    return `Here's the breakdown for **${target.name}** (${target.kic}): our Hybrid 1D CNN + MLP scored it at **${confStr}** with a verdict of **${verdictStr}**. Odd/Even test is **${inferenceResult.robovetter.odd_even_test.status}** (${inferenceResult.robovetter.odd_even_test.metric}), Secondary Eclipse is **${inferenceResult.robovetter.secondary_eclipse_test.status}**, and Centroid Shift is **${inferenceResult.robovetter.centroid_shift_test.status}**. ${target.notes}`;
  }

  if (q.includes('transit') || q.includes('depth') || q.includes('curve') || q.includes('flux') || q.includes('dip')) {
    return `Looking at **${target.name}**'s light curve right now: each transit blocks about **${target.depthPpm.toLocaleString()} ppm** (${depthPct}%) of the star's light for **${target.duration} hours** every **${target.period.toFixed(2)} days**. Since your Energy Filter is at **${Math.round(telemetrySettings.energyFilter * 100)}%** and Flux Zoom is **${telemetrySettings.fluxZoom.toFixed(1)}×**, you can clearly see ${target.impactParam > 0.86 ? 'a sharp V-shaped grazing profile—classic red flag for eclipsing binaries!' : 'a clean U-shaped limb-darkened bottom centered on T₀.'}`;
  }

  if (q.includes('star') || q.includes('sector') || q.includes('host') || q.includes('temp') || q.includes('where')) {
    return `**${target.kic}** sits in **${target.sector}** at RA **${target.ra.toFixed(2)}°**, Dec **+${target.dec.toFixed(2)}°**. It's a **${target.spectralType}** star (${target.teff} K, ${target.stellarRadius} R☉) shining at Kepler magnitude **${target.kepmag}**. ${target.planetRadius ? `Its companion measures ~${target.planetRadius} R⊕.` : 'Because it is flagged as a false positive, there is no confirmed planetary radius.'}`;
  }

  if (q.includes('centroid') || q.includes('odd') || q.includes('secondary')) {
    return `Good catch asking about astrophysical vetting! On **${target.name}**, the odd/even depth offset is **${target.oddEvenDiffSigma}σ**, secondary eclipse SNR at phase 0.5 is **${target.secondaryEclipseSnr}σ**, and the photocenter centroid shift is **${target.centroidShiftSigma}σ**. Anything past ~2.5σ usually points to a blended background binary rather than a true exoplanet.`;
  }

  return `Hey Commander! We're currently tracking **${target.name}** (${target.kic} / ${target.koi}) in Kepler Sector 4 — a ${target.disposition.toLowerCase()} target with a ${target.period.toFixed(2)}-day orbit and ${target.depthPpm.toLocaleString()} ppm transit depth (AI status: **${verdictStr}**). Ask me about its light-curve shape, Robovetter-Lite diagnostics, or host star physics!`;
}

export default function MissionControlChatbot({
  selectedTarget,
  inferenceResult,
  telemetrySettings,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hey there! I'm **Mission Control AI** — your Kepler Sector 4 co-pilot. We're locked onto **${selectedTarget.name}** (${selectedTarget.kic}). Ask me anything about its transit dip, Robovetter-Lite checks, or host star!`,
    },
  ]);

  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const sendMessage = (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: clean };
    const replyText = generateMissionReply(
      clean,
      selectedTarget,
      inferenceResult,
      telemetrySettings
    );
    const aiMsg = { id: `a-${Date.now() + 1}`, role: 'assistant', text: replyText };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    if (!textToSend) setInput('');
  };

  const quickChips = [
    `Explain ${selectedTarget.name}'s AI verdict`,
    'Why does the transit dip look like this?',
    'Tell me about the host star',
  ];

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="glass-panel-cyan mb-3 flex h-[470px] w-[355px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-none shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-950/75 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-none border border-[#00f2fe]/40 bg-[#00f2fe]/15">
                  <Bot className="h-4 w-4 text-[#00f2fe]" />
                </div>
                <div>
                  <h3 className="text-xs font-bold tracking-wide text-white">
                    Mission Control AI
                  </h3>
                  <p className="font-mono text-[10px] text-[#00f2fe]">
                    Synced: {selectedTarget.kic}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-none p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                title="Minimize Assistant"
              >
                <Minimize2 className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2 ${
                      isUser ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-none border ${
                        isUser
                          ? 'border-purple-500/40 bg-purple-500/20 text-purple-200'
                          : 'border-[#00f2fe]/40 bg-[#00f2fe]/15 text-[#00f2fe]'
                      }`}
                    >
                      {isUser ? <User className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                    </div>

                    <div
                      className={`max-w-[82%] rounded-none px-3.5 py-2.5 leading-relaxed ${
                        isUser
                          ? 'rounded-none border border-purple-500/35 bg-purple-500/15 text-slate-100'
                          : 'rounded-none border border-slate-800 bg-slate-900/80 text-slate-200'
                      }`}
                    >
                      {msg.text.split('**').map((part, idx) =>
                        idx % 2 === 1 ? (
                          <strong key={idx} className="font-semibold text-[#00f2fe]">
                            {part}
                          </strong>
                        ) : (
                          <span key={idx}>{part}</span>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Prompt Chips */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-slate-800/70 bg-slate-950/40 px-3 py-2">
              {quickChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendMessage(chip)}
                  className="shrink-0 rounded-none border border-slate-700/80 bg-slate-900/80 px-2.5 py-1 font-mono text-[10px] text-slate-300 transition hover:border-[#00f2fe]/50 hover:text-[#00f2fe]"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 border-t border-slate-800/80 bg-slate-950/85 p-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask about ${selectedTarget.name}...`}
                className="flex-1 rounded-none border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#00f2fe] focus:outline-none"
              />
              <button
                type="submit"
                className="flex h-8 w-8 items-center justify-center rounded-none bg-gradient-to-r from-[#00f2fe] to-[#a855f7] text-slate-950 transition hover:opacity-90"
                title="Send message"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Minimizable Trigger Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen((v) => !v)}
        className="flex items-center gap-2.5 rounded-none border border-[#00f2fe]/50 bg-[#0b1220]/90 px-4 py-3 text-xs font-semibold text-white shadow-glow-cyan backdrop-blur-xl"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-none bg-[#00f2fe] opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-none bg-[#00f2fe]" />
        </span>
        <MessageSquareText className="h-4 w-4 text-[#00f2fe]" />
        <span>Mission Control AI</span>
      </motion.button>
    </div>
  );
}
