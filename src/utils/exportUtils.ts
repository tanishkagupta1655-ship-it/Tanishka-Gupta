import { jsPDF } from 'jspdf';
import {
  DashboardAnalytics,
  DatasetMetadata,
  EmployeeRecord,
  FilterState,
} from '../types/hr';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadFilteredCSV(
  records: EmployeeRecord[],
  filters: FilterState
): void {
  const headers: (keyof EmployeeRecord)[] = [
    'Employee_ID',
    'Department',
    'Job_Level',
    'Location',
    'Gender',
    'Age',
    'Tenure_Years',
    'Annual_CTC_Lakh',
    'Work_Mode',
    'Commute_Minutes',
    'Overtime',
    'Job_Satisfaction',
    'Work_Life_Balance',
    'Manager_Rating',
    'Performance_Rating',
    'Years_Since_Promotion',
    'Training_Hours',
    'Attrition',
    'Exit_Date',
    'Exit_Type',
    'Exit_Reason',
  ];

  const lines = [
    headers.join(','),
    ...records.map((rec) =>
      headers.map((h) => escapeCsvCell(rec[h])).join(',')
    ),
  ];

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const scopeSlug = [
    filters.department !== 'All' ? filters.department.replace(/\s+/g, '_') : null,
    filters.jobLevel !== 'All' ? filters.jobLevel.replace(/\s+/g, '_') : null,
    filters.location !== 'All' ? filters.location.replace(/\s+/g, '_') : null,
  ]
    .filter(Boolean)
    .join('-');

  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `AttritionLens_${scopeSlug || 'All_Employees'}_${dateStamp}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportStoryPDF(
  analytics: DashboardAnalytics,
  filters: FilterState,
  meta: DatasetMetadata
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  // Navy Executive Banner
  doc.setFillColor(11, 31, 58); // #0B1F3A
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('AttritionLens – HR Attrition Story Desk', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(186, 230, 253); // #BAE6FD
  doc.text(
    `Executive Retention Brief  |  Observation Period: ${meta.observationPeriod}`,
    margin,
    21
  );

  const filterSummary = `Filters: Dept=${filters.department} | Level=${filters.jobLevel} | Location=${filters.location} | Dataset: ${meta.sourceName}`;
  doc.setFontSize(8.5);
  doc.text(filterSummary.slice(0, 105), margin, 28);

  y = 43;

  // KPI Strip
  const kpis = [
    { label: 'Total Headcount', value: analytics.totalHeadcount.toLocaleString() },
    { label: 'Total Exits', value: analytics.totalExits.toLocaleString() },
    { label: 'Attrition Rate', value: `${analytics.overallAttritionRate}%` },
    {
      label: 'Avg Leaver Tenure',
      value:
        analytics.avgTenureLeavers !== null
          ? `${analytics.avgTenureLeavers} yrs`
          : 'N/A',
    },
  ];

  const boxGap = 4;
  const boxW = (contentWidth - boxGap * 3) / 4;
  kpis.forEach((k, idx) => {
    const x = margin + idx * (boxW + boxGap);
    doc.setFillColor(240, 247, 255);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(x, y, boxW, 18, 2, 2, 'FD');

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(k.label, x + 3, y + 6.5);

    doc.setTextColor(11, 31, 58);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.text(k.value, x + 3, y + 14);
  });

  y += 26;

  // Headline Finding
  doc.setFillColor(224, 242, 254);
  doc.setDrawColor(125, 211, 252);
  const headlineLines = doc.splitTextToSize(analytics.story.headline, contentWidth - 8);
  const headlineBoxH = 10 + headlineLines.length * 5.2;
  doc.roundedRect(margin, y, contentWidth, headlineBoxH, 2, 2, 'FD');

  doc.setTextColor(3, 105, 161);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('HEADLINE FINDING', margin + 4, y + 5.5);

  doc.setTextColor(11, 31, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(headlineLines, margin + 4, y + 11);

  y += headlineBoxH + 7;

  const writeNarrativeSection = (
    heading: string,
    subHeadline: string,
    body: string,
    highlights: string[],
    footerNote?: string
  ) => {
    const subLines = doc.splitTextToSize(subHeadline, contentWidth);
    const bodyLines = doc.splitTextToSize(body, contentWidth);
    ensureSpace(16 + subLines.length * 4.5 + bodyLines.length * 4.6);

    doc.setTextColor(11, 31, 58);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(heading, margin, y);
    y += 5;

    doc.setTextColor(3, 105, 161);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(subLines, margin, y);
    y += subLines.length * 4.4 + 1.5;

    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.3);
    doc.text(bodyLines, margin, y);
    y += bodyLines.length * 4.5 + 2.5;

    highlights.forEach((item) => {
      const itemLines = doc.splitTextToSize(`• ${item}`, contentWidth - 3);
      ensureSpace(itemLines.length * 4.3 + 1.5);
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.text(itemLines, margin + 2, y);
      y += itemLines.length * 4.2 + 1.5;
    });

    if (footerNote) {
      const noteLines = doc.splitTextToSize(footerNote, contentWidth);
      ensureSpace(noteLines.length * 4.2 + 2);
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.2);
      doc.text(noteLines, margin, y + 1);
      y += noteLines.length * 4 + 2;
    }

    y += 4;
  };

  writeNarrativeSection(
    'Context',
    analytics.story.contextHeadline,
    analytics.story.context,
    analytics.story.contextHighlights
  );
  writeNarrativeSection(
    'Insight (Observed Data Associations)',
    analytics.story.insightHeadline,
    analytics.story.insight,
    analytics.story.insightHighlights,
    analytics.story.associationNote
  );

  // High Performers Summary
  ensureSpace(24);
  doc.setTextColor(11, 31, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('High Performer Retention (Rating 4 & 5)', margin, y);
  y += 5.5;

  const hp = analytics.highPerformers;
  const hpReasonsText =
    hp.exitReasons.length > 0
      ? hp.exitReasons.map((r) => `${r.reason} (${r.count}, ${r.sharePct}%)`).join('; ')
      : 'None recorded in current selection.';
  const hpText = `High Performers: ${hp.totalHighPerformers} (${hp.shareOfWorkforcePct}% of workforce)  |  Exits: ${hp.highPerformerExits}  |  Attrition Rate: ${hp.highPerformerAttritionRate}%  |  Recorded Exit Reasons: ${hpReasonsText}`;
  const hpLines = doc.splitTextToSize(hpText, contentWidth);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(hpLines, margin, y);
  y += hpLines.length * 4.6 + 6;

  // Recommendations
  if (analytics.story.recommendations.length > 0) {
    ensureSpace(20);
    doc.setTextColor(11, 31, 58);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Three Recommended HR Actions', margin, y);
    y += 6;

    analytics.story.recommendations.forEach((rec, index) => {
      const titleLine = `${index + 1}. ${rec.title} (${rec.priority})`;
      const detailText = `Target: ${rec.targetGroup} — ${rec.rationale} Action: ${rec.actionSteps} (${rec.measurableKpi})`;
      const detailLines = doc.splitTextToSize(detailText, contentWidth - 4);
      ensureSpace(8 + detailLines.length * 4.5);

      doc.setTextColor(3, 105, 161);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.8);
      doc.text(titleLine, margin, y);
      y += 4.8;

      doc.setTextColor(51, 65, 85);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(detailLines, margin + 3, y);
      y += detailLines.length * 4.3 + 4;
    });
  }

  // Measures
  if (analytics.story.measures.length > 0) {
    ensureSpace(24);
    doc.setTextColor(11, 31, 58);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Measurable KPIs for Evaluating Recommended Actions', margin, y);
    y += 6;

    analytics.story.measures.forEach((m) => {
      const line = `• ${m.metric} (${m.linkedAction}): Baseline ${m.currentBaseline}  |  Target: ${m.targetDirection} (${m.cadence})`;
      const wrapped = doc.splitTextToSize(line, contentWidth);
      ensureSpace(wrapped.length * 4.5 + 2);
      doc.setTextColor(51, 65, 85);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 4.3 + 2;
    });
    y += 4;
  }

  // Department Summary Table
  if (analytics.departmentMetrics.length > 0) {
    ensureSpace(30);
    doc.setTextColor(11, 31, 58);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Department Attrition Breakdown', margin, y);
    y += 5.5;

    doc.setFillColor(11, 31, 58);
    doc.rect(margin, y, contentWidth, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8.5);
    doc.text('Department', margin + 3, y + 4.8);
    doc.text('Headcount', margin + 72, y + 4.8);
    doc.text('Exits', margin + 102, y + 4.8);
    doc.text('Attrition Rate', margin + 125, y + 4.8);
    doc.text('Voluntary', margin + 156, y + 4.8);
    y += 7;

    analytics.departmentMetrics.forEach((d, idx) => {
      ensureSpace(7);
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentWidth, 6.5, 'F');
      }
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(d.label, margin + 3, y + 4.5);
      doc.text(String(d.headcount), margin + 72, y + 4.5);
      doc.text(String(d.exits), margin + 102, y + 4.5);
      doc.text(`${d.attritionRate}%`, margin + 125, y + 4.5);
      doc.text(String(d.voluntaryExits), margin + 156, y + 4.5);
      y += 6.5;
    });
  }

  // Footer note
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.text(
    'Note: Statistical patterns reflect observed associations within the dataset, not proven causal claims. Generated by AttritionLens.',
    margin,
    pageHeight - 8
  );

  const dateStamp = new Date().toISOString().slice(0, 10);
  doc.save(`AttritionLens_Business_Story_${dateStamp}.pdf`);
}
