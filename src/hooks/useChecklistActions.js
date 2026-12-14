// Checklist Tata Kelola: ubah, tambah, hapus item
export function useChecklistActions({ setChecklists, showToast, setConfirmDialog }) {
  const handleUpdateChecklist = (id, field, value) => {
    setChecklists((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleAddChecklist = () => {
    setChecklists((prev) => [
      ...prev,
      {
        id: `chk-${Date.now()}`,
        itemName: 'Item Infrastruktur Baru',
        status: 'Belum Ada',
        docReference: '',
        notes: '',
      },
    ]);
    showToast('Item checklist baru ditambahkan.');
  };

  const handleDeleteChecklist = (id, name) => {
    setConfirmDialog({
      title: 'Hapus Item Checklist?',
      message: `Item "${name}" akan dihapus dari daftar periksa infrastruktur.`,
      confirmLabel: 'Hapus Item',
      onConfirm: () => {
        setChecklists((prev) => prev.filter((item) => item.id !== id));
        setConfirmDialog(null);
        showToast('Item checklist dihapus.');
      },
    });
  };

  return { handleUpdateChecklist, handleAddChecklist, handleDeleteChecklist };
}
