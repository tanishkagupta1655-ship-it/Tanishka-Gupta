import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  TrendingUp,
  UserMinus,
  Users,
} from 'lucide-react';
import { DashboardAnalytics } from '../types/hr';

interface OverviewSectionProps {
  analytics: DashboardAnalytics;
  observationPeriod: string;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  analytics,
  observationPeriod,
}) => {
  const activePct =
    analytics.totalHeadcount > 0
      ? Math.round((analytics.activeEmployees / analytics.totalHeadcount) * 100)
      : 0;
  const volPct = analytics.voluntarySharePct;
  const rateScalePct = Math.min(100, (analytics.overallAttritionRate / 50) * 100);
  const leaverTenureRatio =
    analytics.avgTenureLeavers !== null && analytics.avgTenureStayers
      ? Math.min(
          100,
          (analytics.avgTenureLeavers /
            Math.max(analytics.avgTenureStayers, analytics.avgTenureLeavers, 1)) *
            100
        )
      : 0;

  const isElevatedAttrition = analytics.overallAttritionRate >= 20;
  const isLowAttrition =
    analytics.overallAttritionRate > 0 && analytics.overallAttritionRate < 12;

  const cards = [
    {
      label: 'Total Headcount',
      value: analytics.totalHeadcount.toLocaleString(),
      detail: `${analytics.activeEmployees.toLocaleString()} active · ${analytics.totalExits.toLocaleString()} exited`,
      barPct: activePct,
      barColor: '#60A5FA',
      icon: Users,
      iconBg: 'bg-[#3563F6]/20 text-[#60A5FA] border border-[#60A5FA]/25',
      valueTone: 'text-white',
      statusLabel: `${activePct}% retained`,
      statusTone: 'text-[#2DD4BF]',
      StatusIcon: CheckCircle2,
    },
    {
      label: 'Total Employee Exits',
      value: analytics.totalExits.toLocaleString(),
      detail: `${analytics.voluntaryExits.toLocaleString()} voluntary (${analytics.voluntarySharePct}%) · ${analytics.involuntaryExits.toLocaleString()} involuntary`,
      barPct: volPct,
      barColor: '#A78BFA',
      icon: UserMinus,
      iconBg: 'bg-[#8B5CF6]/20 text-[#A78BFA] border border-[#A78BFA]/25',
      valueTone: 'text-[#E8E9FF]',
      statusLabel:
        analytics.totalExits > 0
          ? `${analytics.voluntarySharePct.toFixed(1)}% voluntary share`
          : 'Zero exits recorded',
      statusTone: analytics.totalExits > 0 ? 'text-[#CBD5E1]' : 'text-[#2DD4BF]',
      StatusIcon: analytics.totalExits === 0 ? CheckCircle2 : null,
    },
    {
      label: 'Overall Attrition Rate',
      value: `${analytics.overallAttritionRate.toFixed(1)}%`,
      detail: `Exits / headcount · ${observationPeriod}`,
      barPct: rateScalePct,
      barColor: isElevatedAttrition
        ? '#FB7185'
        : isLowAttrition
          ? '#2DD4BF'
          : '#60A5FA',
      icon: TrendingUp,
      iconBg: isElevatedAttrition
        ? 'bg-[#FB7185]/18 text-[#FB7185] border border-[#FB7185]/30'
        : 'bg-[#3563F6]/20 text-[#60A5FA] border border-[#60A5FA]/25',
      valueTone: isElevatedAttrition
        ? 'text-[#FB7185]'
        : isLowAttrition
          ? 'text-[#2DD4BF]'
          : 'text-[#60A5FA]',
      statusLabel: isElevatedAttrition
        ? 'Elevated turnover (>20%)'
        : analytics.overallAttritionRate === 0
          ? 'Full retention'
          : 'Moderate range',
      statusTone: isElevatedAttrition
        ? 'text-[#FB7185]'
        : isLowAttrition || analytics.overallAttritionRate === 0
          ? 'text-[#2DD4BF]'
          : 'text-[#60A5FA]',
      StatusIcon: isElevatedAttrition ? AlertCircle : CheckCircle2,
    },
    {
      label: 'Average Tenure of Leavers',
      value:
        analytics.avgTenureLeavers !== null
          ? `${analytics.avgTenureLeavers.toFixed(1)} yrs`
          : 'N/A',
      detail:
        analytics.avgTenureStayers !== null
          ? `Active stayers average ${analytics.avgTenureStayers.toFixed(1)} yrs`
          : 'No active employees in selection',
      barPct: leaverTenureRatio,
      barColor: '#2DD4BF',
      icon: Clock,
      iconBg: 'bg-[#14B8A6]/18 text-[#2DD4BF] border border-[#2DD4BF]/25',
      valueTone: 'text-[#2DD4BF]',
      statusLabel:
        analytics.avgTenureLeavers !== null && analytics.avgTenureStayers !== null
          ? analytics.avgTenureLeavers < analytics.avgTenureStayers
            ? 'Shorter than active staff'
            : 'Matches active staff'
          : 'Tenure baseline',
      statusTone: 'text-[#94A3B8]',
      StatusIcon: null,
    },
  ];

  return (
    <section
      id="overview"
      aria-labelledby="overview-heading"
      className="scroll-mt-24 space-y-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="overview-heading"
            className="text-lg sm:text-[19px] font-bold tracking-[-0.015em] text-white"
          >
            Executive Overview
          </h2>
          <p className="text-[13px] text-[#94A3B8]">
            Headcount volume, exits, attrition rate, and tenure metrics across the selected slice.
          </p>
        </div>
        <span className="text-xs font-medium text-[#94A3B8] tabular-nums">
          Observation period · {observationPeriod}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          const StatusIcon = card.StatusIcon;
          return (
            <div
              key={card.label}
              className="glass-kpi p-5 sm:p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#CBD5E1]">
                    {card.label}
                  </span>
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <div
                  className={`mt-3 font-mono text-[28px] sm:text-[30px] font-bold tracking-tight tabular-nums leading-none ${card.valueTone}`}
                >
                  {card.value}
                </div>

                <div
                  className={`mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium tabular-nums ${card.statusTone}`}
                >
                  {StatusIcon && <StatusIcon className="w-3.5 h-3.5 shrink-0" />}
                  <span>{card.statusLabel}</span>
                </div>
              </div>

              <div className="mt-4 space-y-2 pt-3 border-t border-white/[0.08]">
                <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(card.barPct, card.barPct > 0 ? 4 : 0)}%`,
                      backgroundColor: card.barColor,
                    }}
                  />
                </div>
                <div className="text-[11px] text-[#94A3B8] tabular-nums leading-snug">
                  {card.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
