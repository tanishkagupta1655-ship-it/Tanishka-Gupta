import React from 'react';
import { Award } from 'lucide-react';
import { DashboardAnalytics } from '../types/hr';
import { ExitReasonsBarChart } from './Charts';

interface HighPerformerSectionProps {
  analytics: DashboardAnalytics;
}

export const HighPerformerSection: React.FC<HighPerformerSectionProps> = ({
  analytics,
}) => {
  const hp = analytics.highPerformers;
  const diffPts =
    Math.round((hp.highPerformerAttritionRate - hp.otherPerformersAttritionRate) * 10) / 10;

  return (
    <section
      id="high-performers"
      aria-labelledby="hp-heading"
      className="scroll-mt-24 space-y-5"
    >
      <div>
        <h2
          id="hp-heading"
          className="text-lg sm:text-[19px] font-bold tracking-[-0.015em] text-white"
        >
          High Performer Retention Analysis
        </h2>
        <p className="text-[13px] text-[#94A3B8]">
          Tracking attrition among strong performers (Performance Rating 4 or 5) and their recorded exit reasons.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left summary card */}
        <div className="lg:col-span-5 glass-panel glass-panel-interactive p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/[0.08]">
            <div>
              <div className="text-xs font-semibold text-[#CBD5E1]">
                High Performers (Rating 4 & 5)
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {hp.totalHighPerformers.toLocaleString()} employees
              </div>
              <div className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                {hp.shareOfWorkforcePct.toFixed(1)}% of selected workforce
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#8B5CF6]/20 border border-[#A78BFA]/30 text-[#A78BFA] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-[#3563F6]/15 border border-[#60A5FA]/20 p-4">
              <div className="text-xs font-medium text-[#CBD5E1]">High Performers Left</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                {hp.highPerformerExits}
              </div>
              <div className="mt-1 text-[11px] text-[#94A3B8] tabular-nums">
                {hp.voluntaryExits} vol · {hp.involuntaryExits} invol
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.05] border border-white/[0.08] p-4">
              <div className="text-xs font-medium text-[#CBD5E1]">HP Attrition Rate</div>
              <div
                className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                  diffPts > 0 ? 'text-[#FB7185]' : 'text-[#2DD4BF]'
                }`}
              >
                {hp.highPerformerAttritionRate.toFixed(1)}%
              </div>
              <div
                className={`mt-1 text-[11px] font-medium tabular-nums ${
                  diffPts > 0
                    ? 'text-[#FB7185]'
                    : diffPts < 0
                      ? 'text-[#2DD4BF]'
                      : 'text-[#94A3B8]'
                }`}
              >
                {diffPts === 0
                  ? 'Matches ratings 1–3'
                  : diffPts > 0
                    ? `+${diffPts} pts vs ratings 1–3 (${hp.otherPerformersAttritionRate}%)`
                    : `${diffPts} pts vs ratings 1–3 (${hp.otherPerformersAttritionRate}%)`}
              </div>
            </div>
          </div>

          <div className="divide-y divide-white/[0.08] text-xs tabular-nums">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-[#94A3B8] font-medium">Performance Rating 4</span>
              <span className="font-mono font-semibold text-white">
                {hp.rating4Exits}/{hp.rating4Headcount} exited ({hp.rating4Rate.toFixed(1)}%)
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-[#94A3B8] font-medium">Performance Rating 5</span>
              <span className="font-mono font-semibold text-white">
                {hp.rating5Exits}/{hp.rating5Headcount} exited ({hp.rating5Rate.toFixed(1)}%)
              </span>
            </div>
            {hp.topHotspotDept && (
              <div className="flex items-center justify-between pt-2.5">
                <span className="text-[#94A3B8] font-medium">Top High-Performer Hotspot</span>
                <span className="font-mono font-semibold text-[#FB7185]">
                  {hp.topHotspotDept.label} ({hp.topHotspotDept.attritionRate.toFixed(1)}%)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Exit Reasons */}
        <div className="lg:col-span-7 glass-panel glass-panel-interactive p-6 flex flex-col justify-between">
          <div>
            <div className="mb-5">
              <h3 className="text-[15px] font-bold text-white">
                Recorded Exit Reasons Among High Performers
              </h3>
              <p className="text-xs text-[#94A3B8] mt-1">
                {hp.exitReasons[0]
                  ? `Top reason cited: "${hp.exitReasons[0].reason}" (${hp.exitReasons[0].count} of ${hp.highPerformerExits} high-performer exits)`
                  : 'No high-performer departures in the active selection'}
              </p>
            </div>
            <ExitReasonsBarChart reasons={hp.exitReasons} accentColor="#A78BFA" />
          </div>

          {hp.highPerformerExits > 0 && (
            <div className="mt-6 pt-3.5 border-t border-white/[0.08] text-xs text-[#94A3B8] leading-relaxed">
              Retaining Rating 4–5 contributors preserves critical team capability. Review these exit themes at the department or role-band level rather than profiling individuals.
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
