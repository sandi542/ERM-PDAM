import { DEFAULT_SETTINGS } from '../constants/defaults';
import { getMatrixScore, getRiskLevel, getDeadlineStatus } from './riskHelpers';

// Ringkasan metrik dasbor & checklist (fungsi murni, tanpa React)
export function computeMetrics(risks, checklists, settings) {
  const isHighLevel = (prob, impact) => {
    const sc = getMatrixScore(settings.matrix, prob, impact);
    const lvl = getRiskLevel(sc, settings.thresholds, settings.levelLabels).key;
    return lvl === 'high' || lvl === 'veryHigh';
  };

  const totalRisks = risks.length;
  const aboveAppetite = risks.filter(
    (r) =>
      getMatrixScore(settings.matrix, r.inherentProb, r.inherentImpact) >=
      Number(settings.riskAppetite)
  ).length;

  const highInherentCount = risks.filter((r) => isHighLevel(r.inherentProb, r.inherentImpact)).length;
  const highResidualCount = risks.filter((r) => isHighLevel(r.residualProb, r.residualImpact)).length;

  const evaluatedActualRisks = risks.filter(
    (r) => r.actualResidualProb && r.actualResidualImpact
  );
  const evaluatedActualCount = evaluatedActualRisks.length;
  const highActualCount = evaluatedActualRisks.filter((r) =>
    isHighLevel(r.actualResidualProb, r.actualResidualImpact)
  ).length;

  const totalLossEvents = risks.reduce(
    (acc, r) => acc + (Array.isArray(r.lossEvents) ? r.lossEvents.length : 0),
    0
  );
  const totalFinancialLoss = risks.reduce(
    (acc, r) =>
      acc + (r.lossEvents || []).reduce((sum, ev) => sum + (Number(ev.financialLoss) || 0), 0),
    0
  );

  const weights = settings.checklistWeights || DEFAULT_SETTINGS.checklistWeights;
  const checklistScore =
    checklists.length === 0
      ? 0
      : Math.round(
          checklists.reduce((acc, item) => acc + Number(weights[item.status] ?? 0), 0) /
            checklists.length
        );

  const risksWithRtp = risks.filter((r) => r.rtp && r.rtp.trim() !== '');
  const rtpTotal = risksWithRtp.length;
  const rtpDone = risksWithRtp.filter((r) => r.rtpStatus === 'Selesai').length;
  const rtpProgress = rtpTotal === 0 ? 0 : Math.round((rtpDone / rtpTotal) * 100);

  const overdueCount = risksWithRtp.filter(
    (r) => getDeadlineStatus(r.deadline, r.rtpStatus).key === 'overdue'
  ).length;
  const dueSoonCount = risksWithRtp.filter(
    (r) => getDeadlineStatus(r.deadline, r.rtpStatus).key === 'due_soon'
  ).length;

  const categoryCounts = (settings.categories || []).map((cat) => ({
    name: cat.name,
    code: cat.code,
    count: risks.filter((r) => r.category === cat.name).length,
  }));

  return {
    totalRisks,
    aboveAppetite,
    highInherentCount,
    highResidualCount,
    evaluatedActualCount,
    highActualCount,
    totalLossEvents,
    totalFinancialLoss,
    overdueCount,
    dueSoonCount,
    checklistScore,
    rtpTotal,
    rtpDone,
    rtpProgress,
    categoryCounts,
  };
}
