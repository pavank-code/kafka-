'use client';

import React, { useState } from 'react';
import { Check, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import { Lesson, WhiteboardPoint } from '@/data/types';
import { LessonDiagram } from './LessonDiagrams';
import { InteractiveSimulator } from './InteractiveSimulators';

interface LessonArticleProps {
  lesson: Lesson;
  isCompleted: boolean;
  onToggleComplete: () => void;
  quizAnswers: Record<string, number>;
  onSelectQuizOption: (questionId: string, optionIndex: number) => void;
  onResetQuiz: () => void;
  prevLesson?: Lesson;
  nextLesson?: Lesson;
  onSelectLesson: (id: string) => void;
}

export function LessonArticle({
  lesson,
  isCompleted,
  onToggleComplete,
  quizAnswers,
  onSelectQuizOption,
  onResetQuiz,
  prevLesson,
  nextLesson,
  onSelectLesson,
}: LessonArticleProps) {
  const [openGlossary, setOpenGlossary] = useState<string | null>(null);
  const [showTryHint, setShowTryHint] = useState(false);
  const [openQuizExp, setOpenQuizExp] = useState<Record<string, boolean>>({});
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyApi = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(lesson.section2.apiCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const questions = lesson.section9.questions;
  const answeredCount = questions.filter((q) => quizAnswers[q.id] !== undefined).length;
  const rightCount = questions.filter((q) => quizAnswers[q.id] === q.correctIndex).length;

  return (
    <article className="w-full lg:flex-1 min-w-0 max-w-[780px] space-y-10 pb-16">
      {/* Hero Header */}
      <header className="space-y-4">
        <p className="font-mono-tech text-[11px] font-medium tracking-[1.1px] uppercase text-[var(--muted)]">
          {lesson.number} / {lesson.category} · 100% UNLOCKED
        </p>

        <h1 className="font-display text-[44px] sm:text-[56px] leading-[1.06] tracking-[-1.5px] text-[var(--ink)] [text-wrap:balance]">
          {lesson.title}
        </h1>

        <p className="font-serif-body text-[19px] leading-[1.45] text-[var(--body)]">
          {lesson.subtitle}
        </p>

        {/* Zero-pill unboxed metadata line */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-tech text-[11px] uppercase tracking-[0.8px] text-[var(--muted)]">
          <span className="text-[var(--primary)] font-bold">{lesson.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span>DESIGN PROBLEM</span>
          <span aria-hidden="true">·</span>
          <span>{lesson.readTime}</span>
          <span aria-hidden="true">·</span>
          <span>{lesson.levelRange}</span>
          <span aria-hidden="true">·</span>
          <a
            href="#sec-4"
            className="text-[var(--link)] underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
          >
            JUMP TO DEEP DIVES
          </a>
        </div>

        <hr className="border-t border-[var(--hairline)]" />

        {/* Hero Diagram */}
        <figure className="border border-[var(--hairline)] bg-[var(--canvas)] rounded-[4px] overflow-hidden">
          <LessonDiagram diagramId={lesson.heroDiagramId} />
          <figcaption className="px-4 py-2.5 bg-[var(--surface-card)] border-t border-[var(--hairline)] font-mono-tech text-[10px] tracking-[0.8px] uppercase text-[var(--ink)]">
            HERO SCHEMATIC · {lesson.heroCaption}
          </figcaption>
        </figure>
      </header>

      {/* Glossary quick bar */}
      {lesson.glossary.length > 0 && (
        <section aria-label="Key vocabulary" className="border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 rounded-[4px]">
          <p className="font-mono-tech text-[10px] font-bold uppercase tracking-[1px] text-[var(--muted)] mb-2">
            CORE CONCEPTS IN THIS LESSON (CLICK TO INSPECT)
          </p>
          <div className="flex flex-wrap gap-2">
            {lesson.glossary.map((item) => {
              const active = openGlossary === item.term;
              return (
                <button
                  key={item.term}
                  type="button"
                  onClick={() => setOpenGlossary(active ? null : item.term)}
                  className={`px-2.5 py-1 font-mono-tech text-[11px] border border-[var(--hairline)] rounded-[2px] cursor-pointer whitespace-nowrap shrink-0 ${
                    active ? 'bg-[var(--ink)] text-[var(--canvas)]' : 'bg-[var(--canvas)] text-[var(--link)] hover:bg-[var(--surface-card)]'
                  }`}
                >
                  {item.term} [?]
                </button>
              );
            })}
          </div>
          {openGlossary && (
            <p className="mt-3 pt-2.5 border-t border-[var(--hairline-soft)] font-serif-body text-[15px] leading-[1.55] text-[var(--ink)]">
              <strong className="font-bold">{openGlossary}:</strong>{' '}
              {lesson.glossary.find((g) => g.term === openGlossary)?.definition}
            </p>
          )}
        </section>
      )}

      {/* 30-Second Answer & Interview Radar */}
      <section className="space-y-4">
        <div className="border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 rounded-[4px]">
          <p className="font-mono-tech text-[10px] font-bold uppercase tracking-[1px] text-[var(--primary)] mb-2">
            30S · THE 30-SECOND ELEVATOR ANSWER
          </p>
          <p className="font-serif-body text-[17px] leading-[1.6] text-[var(--ink)] italic">
            &ldquo;{lesson.thirtySecondAnswer}&rdquo;
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-[var(--hairline)] bg-[var(--canvas)] p-4 rounded-[4px]">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-[1px] text-[var(--link)] mb-2">
              WHAT INTERVIEWERS PROBE
            </p>
            <ul className="space-y-1.5 font-serif-body text-[15px] leading-[1.5] text-[var(--body)] list-disc pl-4">
              {lesson.interviewRadar.whatTheyProbe.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="border border-[var(--hairline)] bg-[var(--canvas)] p-4 rounded-[4px]">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-[1px] text-[var(--primary)] mb-2">
              WHERE CANDIDATES SLIP
            </p>
            <ul className="space-y-1.5 font-serif-body text-[15px] leading-[1.5] text-[var(--body)] list-disc pl-4">
              {lesson.interviewRadar.whereCandidatesSlip.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION 01: UNDERSTAND THE PROBLEM */}
      <section id="sec-1" className="scroll-mt-28 space-y-5">
        <ChapterHeading kicker="CHAPTER 01 / FOUNDATION" title="01. Understand the problem" />

        <div className="space-y-3">
          <h3 className="font-serif-body text-[19px] font-bold text-[var(--ink)]">{lesson.section1.introQuestion}</h3>
          <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--ink)]">{lesson.section1.introParagraph}</p>
          <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section1.contextParagraph}</p>
        </div>

        <div className="border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 rounded-[4px]">
          <p className="font-mono-tech text-[11px] font-bold uppercase tracking-[1px] text-[var(--ink)] mb-2.5">
            WHAT YOU WILL LEARN
          </p>
          <ul className="space-y-2 font-serif-body text-[16px] leading-[1.55] text-[var(--ink)] list-disc pl-5">
            {lesson.section1.whatYouWillLearn.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>

        <FigureFrame
          figNum="FIG. 01"
          title={lesson.section1.overviewFigureTitle}
          caption={lesson.section1.overviewCaption}
          diagramId={lesson.section1.overviewDiagramId}
        />
        <p className="font-serif-body text-[16px] leading-[1.6] text-[var(--body)]">{lesson.section1.overviewWalkthrough}</p>

        {/* Functional Requirements */}
        <div className="space-y-3 pt-2">
          <h3 className="font-serif-body text-[20px] font-bold text-[var(--ink)]">Functional requirements</h3>
          <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section1.frIntro}</p>
          <ul className="space-y-2.5 list-disc pl-5 font-serif-body text-[16px] leading-[1.58] text-[var(--ink)]">
            {lesson.section1.functionalReqs.map((fr, i) => (
              <li key={i}>
                <strong className="font-bold">{fr.title}:</strong> {fr.detail}
              </li>
            ))}
          </ul>

          <div className="border border-[var(--hairline-soft)] bg-[var(--canvas-soft)] p-4 rounded-[4px]">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.9px] text-[var(--muted)] mb-1.5">
              BELOW THE LINE (EXPLICITLY OUT OF SCOPE)
            </p>
            <ul className="space-y-1 font-serif-body text-[15px] text-[var(--body)] list-disc pl-5">
              {lesson.section1.belowLineFR.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Try it yourself */}
        <div className="border border-[var(--hairline)] bg-[var(--canvas)] p-4 rounded-[4px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[1px] text-[var(--link)]">
              TRY IT YOURSELF FIRST
            </span>
            <button
              type="button"
              onClick={() => setShowTryHint((v) => !v)}
              className="btn-bevel-light px-2.5 py-1 cursor-pointer inline-flex items-center gap-1"
            >
              {showTryHint ? 'HIDE HINT' : 'REVEAL HINT'}
              {showTryHint ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>
          <p className="mt-2 font-serif-body text-[16px] font-bold text-[var(--ink)]">{lesson.section1.tryItPrompt}</p>
          {showTryHint && (
            <p className="mt-2 pt-2 border-t border-[var(--hairline-soft)] font-serif-body text-[15px] text-[var(--body)]">
              {lesson.section1.tryItHint}
            </p>
          )}
        </div>

        {/* Non-Functional Requirements */}
        <div className="space-y-3 pt-2">
          <h3 className="font-serif-body text-[20px] font-bold text-[var(--ink)]">Non-functional requirements</h3>
          <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section1.nfrIntro}</p>
          <ul className="space-y-2.5 list-disc pl-5 font-serif-body text-[16px] leading-[1.58] text-[var(--ink)]">
            {lesson.section1.nonFunctionalReqs.map((nfr, i) => (
              <li key={i}>
                <strong className="font-bold">{nfr.title}:</strong> {nfr.detail}
              </li>
            ))}
          </ul>

          <div className="border border-[var(--primary)] bg-[var(--canvas-soft)] p-4 rounded-[4px]">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-[1px] text-[var(--primary)] mb-1">
              KEY ARCHITECTURAL TENSION · {lesson.section1.tensionTipTitle}
            </p>
            <p className="font-serif-body text-[15px] leading-[1.58] text-[var(--ink)]">{lesson.section1.tensionTipBody}</p>
          </div>
        </div>

        <WhiteboardStrip title="On the whiteboard · Section 01" points={lesson.section1.whiteboardPoints} />
      </section>

      {/* SECTION 02: THE SET UP */}
      <section id="sec-2" className="scroll-mt-28 space-y-5">
        <ChapterHeading kicker="CHAPTER 02 / ENTITIES, API & ESTIMATES" title="02. The set up" />

        <div className="space-y-2.5">
          <h3 className="font-serif-body text-[20px] font-bold text-[var(--ink)]">Plan the approach</h3>
          <ol className="space-y-1.5 list-decimal pl-5 font-serif-body text-[16px] leading-[1.58] text-[var(--ink)]">
            {lesson.section2.planApproach.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ol>
        </div>

        <div className="space-y-3">
          <h3 className="font-serif-body text-[20px] font-bold text-[var(--ink)]">Core entities</h3>
          <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section2.coreEntitiesIntro}</p>
          <ul className="space-y-2 list-disc pl-5 font-serif-body text-[16px] leading-[1.58] text-[var(--ink)]">
            {lesson.section2.coreEntities.map((e, i) => (
              <li key={i}>
                <strong className="font-bold">{e.title}:</strong> {e.detail}
              </li>
            ))}
          </ul>
          <p className="font-serif-body text-[16px] italic text-[var(--body)]">{lesson.section2.entityInsight}</p>
          <FigureFrame
            figNum="FIG. 02"
            title={lesson.section2.entityFigureTitle}
            caption={lesson.section2.entityCaption}
            diagramId={lesson.section2.entityDiagramId}
          />
        </div>

        {/* Black Terminal API Block */}
        <div className="space-y-3">
          <h3 className="font-serif-body text-[20px] font-bold text-[var(--ink)]">API contract</h3>
          <p className="font-serif-body text-[16px] text-[var(--body)]">{lesson.section2.apiIntro}</p>
          <div className="border border-[var(--hairline)] rounded-[4px] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-[var(--surface-card)] border-b border-[var(--hairline)]">
              <span className="font-mono-tech text-[11px] font-bold uppercase text-[var(--ink)]">
                RPC · {lesson.section2.apiTitle}
              </span>
              <button
                type="button"
                onClick={handleCopyApi}
                className="btn-bevel-light px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedCode ? 'COPIED' : 'COPY'}
              </button>
            </div>
            <pre className="p-4 bg-[var(--terminal-bg)] text-[var(--terminal-text)] font-mono-tech text-[13px] leading-[1.55] overflow-x-auto max-w-full">
              <code>{lesson.section2.apiCode}</code>
            </pre>
          </div>
          <p className="font-serif-body text-[16px] leading-[1.6] text-[var(--ink)]">{lesson.section2.apiChoices}</p>

          <div className="border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 rounded-[4px]">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-[1px] text-[var(--primary)] mb-1">
              WATCH OUT · SECURITY & QUOTAS
            </p>
            <p className="font-serif-body text-[15px] leading-[1.58] text-[var(--ink)]">{lesson.section2.securityWatchOut}</p>
          </div>
        </div>

        <WhiteboardStrip title="On the whiteboard · Section 02" points={lesson.section2.whiteboardPoints} />

        {/* Back of Envelope */}
        <div className="space-y-3 pt-2">
          <h3 className="font-serif-body text-[20px] font-bold text-[var(--ink)]">Back-of-envelope estimates</h3>
          <p className="font-serif-body text-[17px] text-[var(--body)]">{lesson.section2.boeIntro}</p>
          <ul className="space-y-2 list-disc pl-5 font-serif-body text-[16px] leading-[1.58] text-[var(--ink)]">
            {lesson.section2.boeBullets.map((b, i) => (
              <li key={i}>
                <strong className="font-bold">{b.title}:</strong> {b.detail}
              </li>
            ))}
          </ul>
          <FigureFrame
            figNum="FIG. 03"
            title={lesson.section2.boeFigureTitle}
            caption={lesson.section2.boeCaption}
            diagramId={lesson.section2.boeDiagramId}
          />
          {lesson.section2.boeSimulatorId && <InteractiveSimulator simulatorId={lesson.section2.boeSimulatorId} />}
          <p className="font-serif-body text-[16px] leading-[1.6] text-[var(--ink)]">{lesson.section2.boeInsight}</p>
        </div>
      </section>

      {/* SECTION 03: HIGH-LEVEL DESIGN */}
      <section id="sec-3" className="scroll-mt-28 space-y-6">
        <ChapterHeading kicker="CHAPTER 03 / PROGRESSIVE ARCHITECTURE" title="03. High-level design" />
        <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section3.intro}</p>

        {lesson.section3.steps.map((step) => (
          <div key={step.stepNumber} className="space-y-4 pt-3 border-t border-[var(--hairline-soft)]">
            <h3 className="font-serif-body text-[21px] font-bold text-[var(--ink)]">
              {step.stepNumber}) {step.title}
            </h3>
            <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--ink)]">{step.intro}</p>
            <ul className="space-y-2 list-disc pl-5 font-serif-body text-[16px] leading-[1.58] text-[var(--ink)]">
              {step.bullets.map((b, i) => (
                <li key={i}>
                  <strong className="font-bold">{b.title}:</strong> {b.detail}
                </li>
              ))}
            </ul>
            <FigureFrame
              figNum={step.figureNumber.toUpperCase()}
              title={step.figureTitle}
              caption={step.figureCaption}
              diagramId={step.diagramId}
            />
            <ol className="space-y-1.5 list-decimal pl-5 font-serif-body text-[15px] leading-[1.55] text-[var(--body)]">
              {step.walkthroughSteps.map((ws, i) => (
                <li key={i}>{ws}</li>
              ))}
            </ol>
            <p className="font-serif-body text-[15px] italic text-[var(--muted)]">{step.transitionLine}</p>
          </div>
        ))}
      </section>

      {/* SECTION 04: DEEP DIVES (COMPLETELY UNLOCKED!) */}
      <section id="sec-4" className="scroll-mt-28 space-y-6">
        <ChapterHeading kicker="CHAPTER 04 / UNLOCKED DEEP DIVES" title="04. Deep dives" />
        <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section4.intro}</p>

        {lesson.section4.deepDives.map((dd) => (
          <div key={dd.id} className="space-y-4 pt-4 border-t border-[var(--hairline-soft)]">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono-tech text-[12px] font-bold text-[var(--primary)]">{dd.number}</span>
              <h3 className="font-serif-body text-[21px] font-bold text-[var(--ink)]">{dd.title}</h3>
            </div>

            <div className="border border-[var(--hairline)] bg-[var(--canvas-soft)] px-4 py-3 rounded-[4px]">
              <p className="font-mono-tech text-[10px] font-bold uppercase text-[var(--link)]">{dd.coreQuestion}</p>
              <p className="mt-1 font-serif-body text-[16px] font-bold text-[var(--ink)]">{dd.keyTakeaway}</p>
            </div>

            {dd.paragraphs.map((p, idx) => (
              <p key={idx} className="font-serif-body text-[17px] leading-[1.62] text-[var(--ink)]">
                {p}
              </p>
            ))}

            {dd.bullets && (
              <ul className="space-y-2 list-disc pl-5 font-serif-body text-[16px] leading-[1.58] text-[var(--ink)]">
                {dd.bullets.map((b, i) => (
                  <li key={i}>
                    <strong className="font-bold">{b.title}:</strong> {b.detail}
                  </li>
                ))}
              </ul>
            )}

            {dd.comparisonHeaders && dd.comparisonRows && (
              <div className="w-full max-w-full overflow-x-auto border border-[var(--hairline)] rounded-[4px]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--surface-card)] border-b border-[var(--hairline)]">
                      {dd.comparisonHeaders.map((h) => (
                        <th key={h} className="px-3 py-2 font-mono-tech text-[10px] font-bold uppercase text-[var(--ink)]">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline-soft)] bg-[var(--canvas)]">
                    {dd.comparisonRows.map((row) => (
                      <tr key={row.option}>
                        <td className="px-3 py-2.5 font-mono-tech text-[11px] font-bold text-[var(--primary)] whitespace-nowrap">
                          {row.option}
                        </td>
                        <td className="px-3 py-2.5 font-serif-body text-[14px] text-[var(--ink)]">{row.howItWorks}</td>
                        <td className="px-3 py-2.5 font-serif-body text-[14px] text-[var(--body)]">{row.pros}</td>
                        <td className="px-3 py-2.5 font-serif-body text-[14px] text-[var(--body)]">{row.cons}</td>
                        <td className="px-3 py-2.5 font-mono-tech text-[11px] text-[var(--ink)]">{row.verdict}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {dd.diagramId && dd.figureTitle && (
              <FigureFrame
                figNum={dd.figureNumber || 'FIG.'}
                title={dd.figureTitle}
                caption={dd.figureCaption || ''}
                diagramId={dd.diagramId}
              />
            )}

            {dd.simulatorId && <InteractiveSimulator simulatorId={dd.simulatorId} />}

            {dd.watchOut && (
              <div className="border border-[var(--hairline)] bg-[var(--canvas-soft)] p-3.5 rounded-[4px]">
                <p className="font-mono-tech text-[10px] font-bold uppercase text-[var(--primary)] mb-1">WATCH OUT</p>
                <p className="font-serif-body text-[15px] leading-[1.55] text-[var(--ink)]">{dd.watchOut}</p>
              </div>
            )}
          </div>
        ))}
      </section>

      {/* SECTION 05: THE FINAL DESIGN */}
      <section id="sec-5" className="scroll-mt-28 space-y-5">
        <ChapterHeading kicker="CHAPTER 05 / COMPLETE SYSTEM" title="05. The final design" />
        <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section5.intro}</p>

        <FigureFrame
          figNum="FINAL BOARD"
          title={lesson.section5.figureTitle}
          caption={lesson.section5.figureCaption}
          diagramId={lesson.section5.diagramId}
        />

        <div className="w-full max-w-full overflow-x-auto border border-[var(--hairline)] rounded-[4px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--surface-card)] border-b border-[var(--hairline)]">
                <th className="px-3 py-2 font-mono-tech text-[10px] font-bold uppercase text-[var(--ink)]">Layer</th>
                <th className="px-3 py-2 font-mono-tech text-[10px] font-bold uppercase text-[var(--ink)]">Component</th>
                <th className="px-3 py-2 font-mono-tech text-[10px] font-bold uppercase text-[var(--ink)]">Responsibility</th>
                <th className="px-3 py-2 font-mono-tech text-[10px] font-bold uppercase text-[var(--ink)]">Failure Handling</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-soft)] bg-[var(--canvas)]">
              {lesson.section5.stackLayers.map((sl) => (
                <tr key={sl.layer}>
                  <td className="px-3 py-2.5 font-mono-tech text-[11px] font-bold text-[var(--primary)] whitespace-nowrap">{sl.layer}</td>
                  <td className="px-3 py-2.5 font-mono-tech text-[11px] text-[var(--ink)]">{sl.component}</td>
                  <td className="px-3 py-2.5 font-serif-body text-[14px] text-[var(--ink)]">{sl.responsibility}</td>
                  <td className="px-3 py-2.5 font-serif-body text-[14px] text-[var(--body)]">{sl.failureModeHandling}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 rounded-[4px]">
          <p className="font-mono-tech text-[10px] font-bold uppercase tracking-[1px] text-[var(--ink)] mb-2">
            PRODUCTION INVARIANTS CHECKLIST
          </p>
          <ul className="space-y-1.5 list-disc pl-5 font-serif-body text-[15px] text-[var(--ink)]">
            {lesson.section5.finalChecklist.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* SECTION 06: WHAT INTERVIEWERS LOOK FOR BY LEVEL */}
      <section id="sec-6" className="scroll-mt-28 space-y-5">
        <ChapterHeading kicker="CHAPTER 06 / EVALUATION RUBRIC" title="06. What interviewers look for by level" />
        <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section6.intro}</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {lesson.section6.levels.map((lvl) => (
            <div key={lvl.level} className="task-card p-4 bg-[var(--canvas)] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-[var(--hairline-soft)] pb-2 mb-2.5">
                  <span className="font-serif-body text-[18px] font-bold text-[var(--ink)]">{lvl.level}</span>
                  <span className="font-mono-tech text-[10px] font-bold uppercase text-[var(--primary)]">{lvl.roleTag}</span>
                </div>
                <p className="font-mono-tech text-[10px] uppercase text-[var(--link)] mb-2">{lvl.focus}</p>
                <ul className="space-y-1.5 list-disc pl-4 font-serif-body text-[14px] leading-[1.45] text-[var(--body)]">
                  {lvl.mustCover.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
              <p className="mt-3 pt-2 border-t border-[var(--hairline-soft)] font-serif-body text-[13px] italic text-[var(--ink)]">
                Edge: {lvl.differentiator}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 07: FOLLOW-UP QUESTIONS */}
      <section id="sec-7" className="scroll-mt-28 space-y-5">
        <ChapterHeading kicker="CHAPTER 07 / CURVEBALLS" title="07. Follow-up questions" />
        <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section7.intro}</p>

        <div className="space-y-4">
          {lesson.section7.followUps.map((fq, idx) => (
            <div key={idx} className="border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 rounded-[4px] space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-serif-body text-[18px] font-bold text-[var(--ink)]">{fq.question}</h3>
                <span className="font-mono-tech text-[10px] uppercase text-[var(--muted)] shrink-0">Q0{idx + 1}</span>
              </div>
              <p className="font-mono-tech text-[10px] uppercase text-[var(--link)]">WHY ASKED: {fq.whyAsked}</p>
              <p className="font-serif-body text-[16px] leading-[1.58] text-[var(--ink)]">{fq.answer}</p>
              <p className="font-mono-tech text-[11px] text-[var(--primary)] font-bold">TRADE-OFF: {fq.keyTradeOff}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 08: HOW TO SAY IT IN THE INTERVIEW */}
      <section id="sec-8" className="scroll-mt-28 space-y-5">
        <ChapterHeading kicker="CHAPTER 08 / INTERVIEW PACING" title="08. How to say it in the interview" />
        <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section8.intro}</p>

        <div className="divide-y divide-[var(--hairline)] border border-[var(--hairline)] rounded-[4px] overflow-hidden">
          {lesson.section8.timePlan.map((tp) => (
            <div key={tp.window} className="p-4 bg-[var(--canvas)] grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3">
              <div>
                <div className="font-mono-tech text-[11px] font-bold text-[var(--primary)] tabular-nums">{tp.window}</div>
                <div className="font-mono-tech text-[10px] uppercase text-[var(--muted)]">{tp.phase}</div>
              </div>
              <p className="font-serif-body text-[15px] leading-[1.55] text-[var(--ink)]">{tp.whatToSay}</p>
            </div>
          ))}
        </div>

        <WhiteboardStrip title="Final Whiteboard Summary" points={lesson.section8.whiteboardChecklist} />
      </section>

      {/* SECTION 09: TEST YOURSELF */}
      <section id="sec-9" className="scroll-mt-28 space-y-5">
        <ChapterHeading kicker="CHAPTER 09 / ACTIVE RECALL" title="09. Test yourself" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-serif-body text-[17px] leading-[1.62] text-[var(--body)]">{lesson.section9.intro}</p>
          <div className="flex items-center gap-3">
            <span className="font-mono-tech text-[12px] font-bold text-[var(--primary)] tabular-nums">
              {answeredCount} OF {questions.length} ANSWERED · {rightCount} RIGHT
            </span>
            {answeredCount > 0 && (
              <button type="button" onClick={onResetQuiz} className="btn-bevel-light px-2.5 py-1 cursor-pointer">
                RESET QUIZ
              </button>
            )}
          </div>
        </div>

        <div className="space-y-5">
          {questions.map((q, qIdx) => {
            const chosen = quizAnswers[q.id];
            const isAnswered = chosen !== undefined;
            const isCorrect = chosen === q.correctIndex;
            const showExp = !!openQuizExp[q.id] || isAnswered;

            return (
              <div key={q.id} className="border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 rounded-[4px] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[1px] text-[var(--muted)]">
                    QUESTION 0{qIdx + 1}
                  </span>
                  {isAnswered && (
                    <span
                      className={`font-mono-tech text-[11px] font-bold uppercase ${
                        isCorrect ? 'text-[var(--link)]' : 'text-[var(--primary)]'
                      }`}
                    >
                      {isCorrect ? '✓ CORRECT' : `✗ CHECK OPTION ${q.options[q.correctIndex].label}`}
                    </span>
                  )}
                </div>

                <p className="font-serif-body text-[17px] font-bold text-[var(--ink)]">{q.prompt}</p>

                <div className="space-y-2">
                  {q.options.map((opt, oIdx) => {
                    const selected = chosen === oIdx;
                    const rightOpt = oIdx === q.correctIndex;
                    let borderClass = 'border-[var(--hairline-soft)] bg-[var(--canvas)]';
                    if (isAnswered) {
                      if (rightOpt) borderClass = 'border-[var(--link)] bg-[var(--canvas)]';
                      else if (selected) borderClass = 'border-[var(--primary)] bg-[var(--canvas)]';
                    }

                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => onSelectQuizOption(q.id, oIdx)}
                        className={`w-full text-left px-3.5 py-2.5 border rounded-[2px] flex items-start gap-3 cursor-pointer transition-colors hover:bg-[var(--surface-card)] ${borderClass}`}
                      >
                        <span
                          className={`w-6 h-6 shrink-0 grid place-items-center font-mono-tech text-[11px] font-bold border border-[var(--hairline)] rounded-[2px] ${
                            selected ? 'bg-[var(--ink)] text-[var(--canvas)]' : 'bg-[var(--surface-card)] text-[var(--ink)]'
                          }`}
                        >
                          {opt.label}
                        </span>
                        <span className="font-serif-body text-[15px] leading-[1.45] text-[var(--ink)]">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setOpenQuizExp((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                    className="font-mono-tech text-[11px] uppercase text-[var(--link)] underline underline-offset-4 cursor-pointer"
                  >
                    {showExp ? 'HIDE EXPLANATION' : 'SHOW EXPLANATION'}
                  </button>
                  {showExp && (
                    <p className="mt-2 pt-2 border-t border-[var(--hairline-soft)] font-serif-body text-[15px] leading-[1.55] text-[var(--ink)]">
                      {q.explanation}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Completion & Prev/Next Footer */}
      <footer className="pt-6 border-t border-[var(--hairline)] space-y-6">
        <div className="border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 rounded-[4px] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-serif-body text-[18px] font-bold text-[var(--ink)]">
              {isCompleted ? 'Lesson marked complete!' : 'Finished studying this architecture?'}
            </p>
            <p className="font-mono-tech text-[11px] uppercase text-[var(--muted)]">
              SAVED LOCALLY IN YOUR BROWSER · FREE FOR ALL STUDENTS
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleComplete}
            className={`${isCompleted ? 'btn-bevel-light' : 'btn-bevel-dark'} px-4 py-2 cursor-pointer whitespace-nowrap shrink-0`}
          >
            {isCompleted ? '✓ COMPLETED' : 'MARK AS COMPLETE'}
          </button>
        </div>

        <nav aria-label="Lesson navigation" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {prevLesson ? (
            <button
              type="button"
              onClick={() => onSelectLesson(prevLesson.id)}
              className="task-card p-3.5 text-left cursor-pointer hover:bg-[var(--canvas)]"
            >
              <div className="font-mono-tech text-[10px] uppercase text-[var(--muted)]">← PREVIOUS</div>
              <div className="mt-1 font-serif-body text-[16px] font-bold text-[var(--ink)]">{prevLesson.title}</div>
            </button>
          ) : (
            <div />
          )}
          {nextLesson && (
            <button
              type="button"
              onClick={() => onSelectLesson(nextLesson.id)}
              className="task-card p-3.5 text-right cursor-pointer hover:bg-[var(--canvas)]"
            >
              <div className="font-mono-tech text-[10px] uppercase text-[var(--primary)]">NEXT LESSON →</div>
              <div className="mt-1 font-serif-body text-[16px] font-bold text-[var(--ink)]">{nextLesson.title}</div>
            </button>
          )}
        </nav>
      </footer>
    </article>
  );
}

function ChapterHeading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="pt-4">
      <p className="font-mono-tech text-[11px] font-medium tracking-[1.1px] uppercase text-[var(--muted)]">{kicker}</p>
      <h2 className="mt-1 pb-2 border-b border-[var(--hairline)] font-serif-body text-[26px] font-bold tracking-[-0.3px] text-[var(--ink)]">
        {title}
      </h2>
    </div>
  );
}

function FigureFrame({
  figNum,
  title,
  caption,
  diagramId,
}: {
  figNum: string;
  title: string;
  caption: string;
  diagramId: string;
}) {
  return (
    <figure className="border border-[var(--hairline)] bg-[var(--canvas)] rounded-[4px] overflow-hidden">
      <div className="px-4 py-2 bg-[var(--surface-card)] border-b border-[var(--hairline)] flex flex-wrap items-center gap-2">
        <span className="font-mono-tech text-[10px] font-bold uppercase text-[var(--primary)]">{figNum}</span>
        <span className="font-mono-tech text-[11px] font-bold text-[var(--ink)]">{title}</span>
      </div>
      <LessonDiagram diagramId={diagramId} />
      {caption && (
        <figcaption className="px-4 py-2.5 border-t border-[var(--hairline-soft)] font-serif-body text-[14px] leading-[1.5] text-[var(--body)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function WhiteboardStrip({ title, points }: { title: string; points: WhiteboardPoint[] }) {
  return (
    <div className="border border-[var(--hairline)] bg-[var(--canvas-soft)] rounded-[4px] overflow-hidden">
      <div className="px-4 py-2 bg-[var(--surface-card)] border-b border-[var(--hairline)] flex items-center justify-between">
        <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.8px] text-[var(--ink)]">
          {title}
        </span>
        <span className="font-mono-tech text-[10px] uppercase text-[var(--muted)]">{points.length} POINTS</span>
      </div>
      <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {points.map((pt) => (
          <div key={pt.index} className="border border-[var(--hairline)] bg-[var(--canvas)] p-2.5 rounded-[2px]">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono-tech text-[10px] font-bold text-[var(--primary)]">{pt.index}</span>
              {pt.label && (
                <span className="font-mono-tech text-[10px] font-bold uppercase text-[var(--link)]">{pt.label}</span>
              )}
            </div>
            <p className="font-mono-tech text-[11px] leading-[1.45] text-[var(--ink)]">{pt.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
