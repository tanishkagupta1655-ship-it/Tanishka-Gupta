import React from 'react';
import { FileDown, Target } from 'lucide-react';
import { DashboardAnalytics } from '../types/hr';

interface BusinessStorySectionProps {
  analytics: DashboardAnalytics;
  onExportPdf: () => void;
}

export const BusinessStorySection: React.FC<BusinessStorySectionProps> = ({
  analytics,
  onExportPdf,
}) => {
  const { story } = analytics;

  return (
    <section
      id="business-story"
      aria-labelledby="story-heading"
      className="scroll-mt-24 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="story-heading"
            className="text-lg sm:text-[19px] font-bold tracking-[-0.015em] text-white"
          >
            Business Story · Context, Insight & Recommended Action
          </h2>
          <p className="text-[13px] text-[#94A3B8]">
            Executive narrative synthesized live from your filtered dataset numbers.
          </p>
        </div>

        <button
          type="button"
          onClick={onExportPdf}
          className="inline-flex items-center gap-2 rounded-xl bg-[#3563F6] px-4 py-2 text-xs sm:text-[13px] font-semibold text-white hover:bg-[#4672FF] shadow-[0_4px_16px_rgba(53,99,246,0.35)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileDown className="w-4 h-4" />
          Export Story as PDF
        </button>
      </div>

      {/* Headline Finding Banner — Layered Luminous Navy-Indigo Glass */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1C2854]/85 via-[#182348]/85 to-[#252D64]/85 backdrop-blur-xl border border-[#818CF8]/25 text-white p-6 sm:p-7 shadow-[0_14px_38px_rgba(6,10,24,0.45)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-[-6%] w-72 h-72 rounded-full blur-[80px] opacity-30"
          style={{
            background: 'radial-gradient(circle, #60A5FA 0%, rgba(96,165,250,0) 70%)',
          }}
        />
        <div className="relative">
          <div className="text-xs font-semibold text-[#2DD4BF]">Headline Finding</div>
          <p className="mt-2 font-display text-lg sm:text-[22px] font-bold leading-snug text-white max-w-4xl">
            {story.headline}
          </p>
          <div className="mt-5 pt-4 border-t border-white/[0.12] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#CBD5E1] tabular-nums">
            <span>
              Headcount:{' '}
              <strong className="font-mono text-white">
                {analytics.totalHeadcount.toLocaleString()}
              </strong>
            </span>
            <span>
              Total Exits:{' '}
              <strong className="font-mono text-white">
                {analytics.totalExits.toLocaleString()}
              </strong>
            </span>
            <span>
              Attrition Rate:{' '}
              <strong className="font-mono text-[#60A5FA]">
                {analytics.overallAttritionRate.toFixed(1)}%
              </strong>
            </span>
            <span>
              Voluntary Share:{' '}
              <strong className="font-mono text-[#2DD4BF]">
                {analytics.voluntarySharePct.toFixed(1)}%
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Context + Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel glass-panel-interactive p-6 space-y-3.5">
          <div className="pb-3 border-b border-white/[0.08]">
            <div className="text-xs font-semibold text-[#60A5FA]">01. Context</div>
            <h3 className="mt-1 text-[15px] font-bold text-white">
              {story.contextHeadline}
            </h3>
          </div>
          <p className="text-sm text-[#CBD5E1] leading-relaxed tabular-nums">
            {story.context}
          </p>
          {story.contextHighlights.length > 0 && (
            <ul className="space-y-2 pt-1 text-xs text-[#94A3B8] tabular-nums">
              {story.contextHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#60A5FA] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="glass-panel glass-panel-interactive p-6 space-y-3.5">
          <div className="pb-3 border-b border-white/[0.08]">
            <div className="text-xs font-semibold text-[#A78BFA]">
              02. Insight · Observed Associations
            </div>
            <h3 className="mt-1 text-[15px] font-bold text-white">
              {story.insightHeadline}
            </h3>
          </div>
          <p className="text-sm text-[#CBD5E1] leading-relaxed tabular-nums">
            {story.insight}
          </p>
          {story.insightHighlights.length > 0 && (
            <ul className="space-y-2 pt-1 text-xs text-[#94A3B8] tabular-nums">
              {story.insightHighlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#2DD4BF] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="pt-2.5 border-t border-white/[0.08] text-[11px] text-[#94A3B8] leading-relaxed">
            {story.associationNote}
          </div>
        </div>
      </div>

      {/* Three Practical HR Recommendations */}
      {story.recommendations.length > 0 && (
        <div className="glass-panel p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-white/[0.08]">
            <div>
              <div className="text-xs font-semibold text-[#2DD4BF]">
                03. Recommended Action
              </div>
              <h3 className="mt-0.5 text-[15px] font-bold text-white">
                Three Practical HR Priorities & Evaluation KPIs
              </h3>
            </div>
            <span className="text-xs text-[#94A3B8]">
              Team-level operational actions (no individual scoring, age, or gender criteria)
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {story.recommendations.map((rec, idx) => (
              <div
                key={rec.title}
                className="rounded-xl bg-white/[0.05] border border-white/[0.08] p-5 flex flex-col justify-between space-y-4 transition-all duration-150 hover:bg-white/[0.08] hover:border-[#60A5FA]/35"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#3563F6]/25 border border-[#60A5FA]/35 text-[#E8E9FF] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      0{idx + 1}
                    </span>
                    <span className="text-[11px] font-semibold text-[#A78BFA] text-right">
                      {rec.priority}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white leading-snug pt-0.5">
                    {rec.title}
                  </h4>
                  <div className="text-xs text-[#94A3B8] font-medium">
                    Target group: {rec.targetGroup}
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed tabular-nums">
                    {rec.rationale}
                  </p>
                  <p className="text-xs text-white leading-relaxed">
                    <span className="font-semibold text-[#60A5FA]">HR Action: </span>
                    {rec.actionSteps}
                  </p>
                </div>

                <div className="text-[11px] font-medium text-[#E8E9FF] bg-[#3563F6]/18 border border-[#60A5FA]/20 px-3 py-2 rounded-lg tabular-nums">
                  {rec.measurableKpi}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Measurable KPI Scorecard */}
      {story.measures.length > 0 && (
        <div className="glass-panel p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-[#2DD4BF]" />
            <h3 className="text-[15px] font-bold text-white">
              04. Measurable KPIs for Evaluating Recommended Actions
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.10] text-[#94A3B8] text-xs">
                  <th className="py-2.5 pr-4 font-semibold">Evaluation KPI</th>
                  <th className="py-2.5 px-4 font-semibold">Linked Action</th>
                  <th className="py-2.5 px-4 font-semibold">Current Baseline</th>
                  <th className="py-2.5 px-4 font-semibold">Success Target</th>
                  <th className="py-2.5 pl-4 font-semibold text-right">Cadence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] tabular-nums">
                {story.measures.map((m) => (
                  <tr key={m.metric} className="hover:bg-white/[0.04] transition-colors">
                    <td className="py-3 pr-4 font-semibold text-white">
                      {m.metric}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#A78BFA] whitespace-nowrap">
                      {m.linkedAction}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#2DD4BF]">
                      {m.currentBaseline}
                    </td>
                    <td className="py-3 px-4 text-[#CBD5E1]">{m.targetDirection}</td>
                    <td className="py-3 pl-4 text-right text-[#94A3B8] whitespace-nowrap">
                      {m.cadence}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
