import { useState, useMemo } from 'react';
import { generateNextRiskCode } from '../utils/riskHelpers';

// Risk Register: form tambah/edit, hapus, update inline, impor massal,
// evaluasi residual aktual & kejadian risiko (loss event)
export function useRiskActions({
  profile,
  settings,
  risks,
  setRisks,
  currentUser,
  permissions,
  showToast,
  setConfirmDialog,
}) {
  const [riskModalOpen, setRiskModalOpen] = useState(false);
  const [editingRiskId, setEditingRiskId] = useState(null);
  const [riskForm, setRiskForm] = useState(null);
  const [evalModalRiskId, setEvalModalRiskId] = useState(null);

  const evalModalRisk = useMemo(
    () => risks.find((r) => r.id === evalModalRiskId) || null,
    [risks, evalModalRiskId]
  );

  const openAddRiskModal = () => {
    const defaultCat = settings.categories?.[0]?.name || 'Operasional';
    const defaultPic =
      permissions.isUnit && currentUser?.unit && currentUser.unit !== 'Semua Unit'
        ? currentUser.unit
        : settings.units?.[0] || '';
    setEditingRiskId(null);
    setRiskForm({
      code: generateNextRiskCode(risks, settings, defaultCat),
      objective: profile.strategicObjectives?.[0] || '',
      category: defaultCat,
      statement: '',
      cause: '',
      impact: '',
      inherentProb: 3,
      inherentImpact: 3,
      existingControl: '',
      rtp: '',
      pic: defaultPic,
      deadline: `${profile.period}-12-31`,
      residualProb: 2,
      residualImpact: 2,
      rtpStatus: 'Belum Jalan',
      rtpEvidence: '',
      reviewNotes: '',
    });
    setRiskModalOpen(true);
  };

  const openEditRiskModal = (risk) => {
    setEditingRiskId(risk.id);
    setRiskForm({ ...risk });
    setRiskModalOpen(true);
  };

  const handleSaveRisk = (e) => {
    e.preventDefault();
    if (!riskForm.statement.trim()) {
      showToast('Pernyataan risiko wajib diisi.', 'error');
      return;
    }
    if (editingRiskId) {
      setRisks((prev) =>
        prev.map((r) => (r.id === editingRiskId ? { ...riskForm, id: editingRiskId } : r))
      );
      showToast(`Risiko ${riskForm.code} berhasil diperbarui.`);
    } else {
      setRisks((prev) => [...prev, { ...riskForm, id: `rsk-${Date.now()}` }]);
      showToast(`Risiko ${riskForm.code} berhasil ditambahkan.`);
    }
    setRiskModalOpen(false);
  };

  const handleDeleteRisk = (id, code) => {
    setConfirmDialog({
      title: `Hapus Risiko ${code}?`,
      message: 'Data risiko beserta rencana mitigasi dan catatan reviunya akan dihapus permanen.',
      confirmLabel: 'Hapus Risiko',
      onConfirm: () => {
        setRisks((prev) => prev.filter((r) => r.id !== id));
        setConfirmDialog(null);
        showToast(`Risiko ${code} dihapus.`);
      },
    });
  };

  const handleUpdateRiskInline = (id, field, value) => {
    setRisks((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleSaveBulkRisks = (toInsert) => {
    setRisks((prev) => [...prev, ...toInsert]);
    showToast(`Berhasil menambahkan ${toInsert.length} risiko sekaligus ke Risk Register.`);
  };

  const handleUpdateActualResidual = (riskId, prob, impact) => {
    setRisks((prev) =>
      prev.map((r) =>
        r.id === riskId
          ? {
              ...r,
              actualResidualProb: prob ? Number(prob) : null,
              actualResidualImpact: impact ? Number(impact) : null,
            }
          : r
      )
    );
  };

  const handleAddLossEvent = (riskId, riskCode, lossEventForm) => {
    if (!lossEventForm.description.trim()) {
      showToast('Uraian/kronologi kejadian risiko wajib diisi.', 'error');
      return false;
    }
    const createdEvent = {
      id: `lev-${Date.now()}`,
      date: lossEventForm.date || new Date().toISOString().slice(0, 10),
      description: lossEventForm.description.trim(),
      financialLoss: Number(String(lossEventForm.financialLoss || '0').replace(/[^0-9]/g, '')) || 0,
      nonFinancialImpact: lossEventForm.nonFinancialImpact.trim(),
      actionTaken: lossEventForm.actionTaken.trim(),
    };
    setRisks((prev) =>
      prev.map((r) =>
        r.id === riskId ? { ...r, lossEvents: [createdEvent, ...(r.lossEvents || [])] } : r
      )
    );
    showToast(`Kejadian risiko berhasil dicatat pada ${riskCode}.`);
    return true;
  };

  const handleDeleteLossEvent = (riskId, eventId) => {
    setRisks((prev) =>
      prev.map((r) =>
        r.id === riskId
          ? { ...r, lossEvents: (r.lossEvents || []).filter((ev) => ev.id !== eventId) }
          : r
      )
    );
    showToast('Catatan kejadian risiko dihapus.');
  };

  return {
    riskModalOpen,
    setRiskModalOpen,
    editingRiskId,
    riskForm,
    setRiskForm,
    evalModalRisk,
    setEvalModalRiskId,
    openAddRiskModal,
    openEditRiskModal,
    handleSaveRisk,
    handleDeleteRisk,
    handleUpdateRiskInline,
    handleSaveBulkRisks,
    handleUpdateActualResidual,
    handleAddLossEvent,
    handleDeleteLossEvent,
  };
}
