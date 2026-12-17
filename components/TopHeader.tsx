'use client';

import React from 'react';

interface TopHeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  showCurriculum: boolean;
  onToggleCurriculum: () => void;
  onJumpToSection: (sectionId: string) => void;
}

export function TopHeader({
  darkMode,
  onToggleDarkMode,
  showCurriculum,
  onToggleCurriculum,
  onJumpToSection,
}: TopHeaderProps) {
  return (
    <div className="sticky top-0 z-40">
      {/* Signal Orange Announcement Strip */}
      <div className="h-8 bg-[var(--primary)] text-[var(--on-primary)] px-4 flex items-center justify-center border-b border-[var(--hairline)]">
        <p className="font-mono-tech text-[11px] font-bold tracking-[0.9px] uppercase truncate">
          OPEN ATLAS · 100% FREE &amp; UNLOCKED FOR STUDENTS · ALL 9 SECTIONS OPEN · ZERO PAYWALLS
        </p>
      </div>

      {/* Polsia 63px Sticky Header */}
      <header className="h-[63px] bg-[var(--canvas)] border-b border-[var(--hairline)] px-4 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {/* 1-bit Pixel/ASCII Emblem */}
          <button
            type="button"
            onClick={() => {
              if (showCurriculum) onToggleCurriculum();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label="Open Atlas Home"
            className="flex items-center gap-2.5 cursor-pointer shrink-0 group"
          >
            <span
              aria-hidden="true"
              className="w-7 h-7 border border-[var(--hairline)] bg-[var(--terminal-bg)] text-[var(--terminal-text)] font-mono-tech text-[10px] font-bold grid place-items-center leading-none select-none"
            >
              OA
            </span>
            <span className="font-serif-body text-[20px] sm:text-[22px] tracking-[-0.4px] text-[var(--ink)] whitespace-nowrap">
              Open Atlas
            </span>
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleCurriculum}
            className={`px-2.5 py-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              showCurriculum ? 'btn-bevel-dark' : 'btn-bevel-light'
            }`}
          >
            {showCurriculum ? 'BACK TO LESSON' : 'CURRICULUM (6)'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (showCurriculum) onToggleCurriculum();
              onJumpToSection('sec-4');
            }}
            className="hidden sm:inline-flex btn-bevel-light px-2.5 py-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            DEEP DIVES
          </button>
          <button
            type="button"
            onClick={() => {
              if (showCurriculum) onToggleCurriculum();
              onJumpToSection('sec-9');
            }}
            className="hidden md:inline-flex btn-bevel-light px-2.5 py-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            #QUIZ
          </button>
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to White Paper mode' : 'Switch to Dark mode'}
            className="btn-bevel-light px-2.5 py-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {darkMode ? '☀ WHITE' : '◐ DARK'}
          </button>
        </nav>
      </header>
    </div>
  );
}
