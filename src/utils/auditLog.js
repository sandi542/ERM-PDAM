// Audit trail perubahan risiko: selisih (diff) daftar risiko lama vs baru menjadi entri log.

export const AUDIT_FIELD_LABELS = {
  code: 'Kode',
  objective: 'Sasaran',
  category: 'Kategori',
  statement: 'Pernyataan Risiko',
  cause: 'Penyebab',
  impact: 'Dampak',
  inherentProb: 'Kemungkinan Inheren',
  inherentImpact: 'Dampak Inheren',
  existingControl: 'Pengendalian yang Ada',
  rtp: 'Rencana Tindak Pengendalian',
  pic: 'PIC',
  deadline: 'Tenggat',
  residualProb: 'Kemungkinan Residual',
  residualImpact: 'Dampak Residual',
  rtpStatus: 'Status RTP',
  rtpEvidence: 'Bukti/Progres RTP',
  reviewNotes: 'Catatan Reviu',
  actualResidualProb: 'Kemungkinan Residual Aktual',
  actualResidualImpact: 'Dampak Residual Aktual',
  lossEvents: 'Kejadian Risiko',
};

// Entri "ubah" berturut-turut oleh user yang sama pada field yang sama digabung (mis. mengetik catatan)
const MERGE_WINDOW_MS = 2 * 60 * 1000;

// Nilai kosong (null/undefined/'') dianggap sama; angka & teks angka dianggap sama
const normalize = (v) => {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

const display = (v) => (Array.isArray(v) ? `${v.length} item` : normalize(v));

export function diffRisks(prevRisks = [], nextRisks = []) {
  const prevById = new Map(prevRisks.map((r) => [r.id, r]));
  const nextIds = new Set(nextRisks.map((r) => r.id));
  const entries = [];

  for (const next of nextRisks) {
    const prev = prevById.get(next.id);
    if (!prev) {
      entries.push({ action: 'tambah', riskId: next.id, riskCode: next.code, statement: next.statement, changes: [] });
      continue;
    }
    if (prev === next) continue;
    const fields = new Set([...Object.keys(prev), ...Object.keys(next)]);
    fields.delete('id');
    const changes = [...fields]
      .filter((f) => normalize(prev[f]) !== normalize(next[f]))
      .map((f) => ({ field: f, from: display(prev[f]), to: display(next[f]) }));
    if (changes.length > 0) {
      entries.push({ action: 'ubah', riskId: next.id, riskCode: next.code, statement: next.statement, changes });
    }
  }

  for (const prev of prevRisks) {
    if (!nextIds.has(prev.id)) {
      entries.push({ action: 'hapus', riskId: prev.id, riskCode: prev.code, statement: prev.statement, changes: [] });
    }
  }
  return entries;
}

const sameFields = (a, b) =>
  a.length === b.length && a.every((c) => b.some((d) => d.field === c.field));

// shortcut: log tidak dibatasi jumlahnya (~300 byte/entri), batasi bila data.json mulai terlalu besar
export function appendAudit(log = [], entries, actor, at) {
  if (entries.length === 0) return log;
  const result = [...log];
  entries.forEach((entry, i) => {
    const full = {
      id: `aud-${Date.parse(at)}-${i}`,
      at,
      user: actor?.username || 'sistem',
      userName: actor?.fullName || 'Sistem',
      ...entry,
    };
    const last = result[result.length - 1];
    const canMerge =
      last &&
      last.action === 'ubah' &&
      full.action === 'ubah' &&
      last.riskId === full.riskId &&
      last.user === full.user &&
      Date.parse(at) - Date.parse(last.at) < MERGE_WINDOW_MS &&
      sameFields(last.changes, full.changes);
    if (!canMerge) {
      result.push(full);
      return;
    }
    const changes = full.changes
      .map((c) => ({ ...c, from: last.changes.find((d) => d.field === c.field).from }))
      .filter((c) => c.from !== c.to);
    result.pop();
    // Jika perubahan kembali ke nilai awal, entri hilang (tidak ada perubahan bersih)
    if (changes.length > 0) result.push({ ...full, id: last.id, changes });
  });
  return result;
}

export const AUDIT_ACTION_LABELS = {
  tambah: 'Tambah',
  ubah: 'Ubah',
  hapus: 'Hapus',
};

const formatActor = (entry) => {
  const name = String(entry?.userName || '').trim();
  const user = String(entry?.user || '').trim();
  if (name && user) return `${name} (@${user})`;
  if (name) return name;
  if (user) return `@${user}`;
  return '-';
};

// Ubah daftar entri audit menjadi baris datar siap ekspor Excel (terbaru di atas, 1 baris per field)
export function buildAuditExportRows(entries = []) {
  if (!Array.isArray(entries) || entries.length === 0) return [];

  const sorted = [...entries].sort((a, b) => {
    const ta = Date.parse(a?.at);
    const tb = Date.parse(b?.at);
    const va = Number.isNaN(ta) ? 0 : ta;
    const vb = Number.isNaN(tb) ? 0 : tb;
    return vb - va;
  });

  const rows = [];
  let no = 1;

  for (const entry of sorted) {
    const parsedTime = entry?.at ? new Date(entry.at) : null;
    const time = parsedTime && !Number.isNaN(parsedTime.getTime()) ? parsedTime : null;
    const baseRow = {
      time,
      user: formatActor(entry),
      action: AUDIT_ACTION_LABELS[entry?.action] || String(entry?.action || ''),
      riskCode: String(entry?.riskCode || ''),
      statement: String(entry?.statement || ''),
    };

    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    if (changes.length === 0) {
      rows.push({
        no: no++,
        ...baseRow,
        field: '',
        from: '',
        to: '',
      });
    } else {
      for (const c of changes) {
        rows.push({
          no: no++,
          ...baseRow,
          field: AUDIT_FIELD_LABELS[c.field] || String(c.field || ''),
          from: String(c.from ?? ''),
          to: String(c.to ?? ''),
        });
      }
    }
  }

  return rows;
}
