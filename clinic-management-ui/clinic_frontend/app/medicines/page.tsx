"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity,
  CalendarDays,
  FileText,
  LayoutDashboard,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  Trash2,
  Users
} from "lucide-react";
import { api, type Medicine, type MedicinePayload } from "../../lib/api";
import { notifyAction } from "../components/action-toast";
import styles from "./page.module.css";

type FormState = {
  medicine_name: string;
  generic_name: string;
  form: string;
  strength: string;
  manufacturer: string;
  notes: string;
};

const emptyForm: FormState = {
  medicine_name: "",
  generic_name: "",
  form: "",
  strength: "",
  manufacturer: "",
  notes: ""
};

export default function MedicinesPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingMedicineId, setDeletingMedicineId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  async function loadMedicines() {
    setLoading(true);
    setError("");
    try {
      setMedicines(await api.getMedicines());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load the medicine library.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMedicines();
  }, []);

  const filteredMedicines = useMemo(() => {
    const query = search.trim().toLowerCase();
    return medicines
      .filter((medicine) => {
        const matchesStatus = statusFilter === "all" ||
          (statusFilter === "active" ? medicine.is_active === 1 : medicine.is_active === 0);
        const searchableText = [
          medicine.medicine_name,
          medicine.generic_name,
          medicine.form,
          medicine.strength,
          medicine.manufacturer
        ].filter(Boolean).join(" ").toLowerCase();
        return matchesStatus && (!query || searchableText.includes(query));
      })
      .sort((left, right) => left.medicine_name.localeCompare(right.medicine_name));
  }, [medicines, search, statusFilter]);

  const counts = useMemo(() => ({
    total: medicines.length,
    active: medicines.filter((medicine) => medicine.is_active === 1).length,
    inactive: medicines.filter((medicine) => medicine.is_active === 0).length
  }), [medicines]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEdit(medicine: Medicine) {
    setEditingId(medicine.medicine_id);
    setForm({
      medicine_name: medicine.medicine_name || "",
      generic_name: medicine.generic_name || "",
      form: medicine.form || "",
      strength: medicine.strength || "",
      manufacturer: medicine.manufacturer || "",
      notes: medicine.notes || ""
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.medicine_name.trim()) {
      setError("Medicine name is required.");
      return;
    }

    const payload: MedicinePayload = {
      medicine_name: form.medicine_name.trim(),
      generic_name: form.generic_name.trim() || null,
      form: form.form.trim() || null,
      strength: form.strength.trim() || null,
      manufacturer: form.manufacturer.trim() || null,
      notes: form.notes.trim() || null
    };

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (editingId === null) {
        await api.createMedicine(payload);
      } else {
        await api.updateMedicine(editingId, payload);
      }
      setModalOpen(false);
      setForm(emptyForm);
      await loadMedicines();
      const successMessage = editingId === null ? "Medicine added to the library." : "Medicine details updated.";
      setSuccess(successMessage);
      notifyAction(editingId === null ? "Medicine added" : "Medicine updated", successMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save medicine.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(medicine: Medicine) {
    const nextStatus = medicine.is_active === 1 ? 0 : 1;
    const action = nextStatus === 1 ? "activate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${action} ${medicine.medicine_name}?`)) return;

    setError("");
    setSuccess("");
    try {
      if (nextStatus === 0) {
        await api.deactivateMedicine(medicine.medicine_id);
      } else {
        await api.activateMedicine(medicine.medicine_id);
      }
      await loadMedicines();
      const statusMessage = `${medicine.medicine_name} ${nextStatus === 1 ? "activated" : "deactivated"}.`;
      setSuccess(statusMessage);
      notifyAction(nextStatus === 1 ? "Medicine activated" : "Medicine deactivated", statusMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to ${action} medicine.`);
    }
  }

  async function permanentlyDeleteMedicine(medicine: Medicine) {
    const confirmed = window.confirm(
      `Permanently delete ${medicine.medicine_name}? This cannot be undone. Existing prescriptions will keep their saved medicine details.`
    );
    if (!confirmed) return;

    setError("");
    setSuccess("");
    setDeletingMedicineId(medicine.medicine_id);
    try {
      await api.deleteMedicine(medicine.medicine_id);
      await loadMedicines();
      const message = `${medicine.medicine_name} was permanently deleted from the library.`;
      setSuccess(message);
      notifyAction("Medicine deleted", message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete medicine.");
    } finally {
      setDeletingMedicineId(null);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">A</div>
          <div>
            <strong>Dr. ADNAN&apos;S CLINIC</strong>
            <span>LOCAL CLINIC MANAGEMENT</span>
          </div>
        </div>
        <nav>
          <div className="nav-section">WORKSPACE</div>
          <a className="nav-item" href="/" aria-label="Dashboard" data-nav-label="Dashboard"><LayoutDashboard size={17} /> Dashboard</a>
          <a className="nav-item" href="/appointments" aria-label="Appointments" data-nav-label="Appointments"><CalendarDays size={17} /> Appointments</a>
          <a className="nav-item" href="/patients" aria-label="Patients" data-nav-label="Patients"><Users size={17} /> Patients</a>
          <a className="nav-item" href="/consultations" aria-label="Consultations" data-nav-label="Consultations"><Stethoscope size={17} /> Consultations</a>
          <div className="nav-section">CLINICAL</div>
          <a className="nav-item" href="/treatments" aria-label="Treatments" data-nav-label="Treatments"><Activity size={17} /> Treatments</a>
          <a className="nav-item" href="/prescriptions" aria-label="Prescriptions" data-nav-label="Prescriptions"><FileText size={17} /> Prescriptions</a>
          <a className="nav-item active" href="/medicines" aria-label="Medicine Library" aria-current="page" data-nav-label="Medicine Library"><Pill size={17} /> Medicine Library</a>
          <div className="nav-section">ADMINISTRATION</div>
          <a className="nav-item" href="/doctors" aria-label="Doctors Catalog" data-nav-label="Doctors Catalog"><Stethoscope size={17} /> Doctors Catalog</a>
        </nav>
        <div className="sidebar-footer">
          <span className="online-dot" /> FastAPI · SQLite online
          <small>Local network application</small>
        </div>
      </aside>

      <main className={`main ${styles.content}`}>
        <div className={styles.topline}>
          <div>
            <div className={styles.eyebrow}>CLINICAL CATALOGUE</div>
            <h1>Medicine Library</h1>
            <p>Manage medicines available to add to patient prescriptions.</p>
          </div>
          <button className={styles.primaryButton} onClick={openCreate}>
            <Plus size={16} /> Add Medicine
          </button>
        </div>

        {error && <div className={styles.alertError} role="alert">{error}</div>}
        {success && <div className={styles.alertSuccess} role="status">{success}</div>}

        <section className={styles.stats} aria-label="Medicine counts">
          {([
            ["all", "All medicines", counts.total],
            ["active", "Active", counts.active],
            ["inactive", "Inactive", counts.inactive]
          ] as const).map(([filter, label, count]) => (
            <button
              key={filter}
              className={`${styles.stat} ${statusFilter === filter ? styles.statSelected : ""}`}
              onClick={() => setStatusFilter(filter)}
              type="button"
            >
              <span>{label}</span><strong>{count}</strong>
            </button>
          ))}
        </section>

        <section className={styles.panel}>
          <div className={styles.toolbar}>
            <label className={styles.searchWrap}>
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search medicine, generic name, form, strength or manufacturer"
                aria-label="Search medicines"
              />
            </label>
            <button className={styles.secondaryButton} onClick={() => void loadMedicines()} disabled={loading} type="button">
              <RefreshCw size={15} /> Refresh
            </button>
          </div>

          {loading ? <div className={styles.empty}>Loading medicine library…</div> :
            filteredMedicines.length === 0 ? <div className={styles.empty}>No medicines match your search.</div> :
              <div className={styles.tableScroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Medicine</th><th>Generic name</th><th>Form</th><th>Strength</th>
                      <th>Manufacturer</th><th>Status</th><th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMedicines.map((medicine) => (
                      <tr key={medicine.medicine_id}>
                        <td><strong>{medicine.medicine_name}</strong><small>MED-{String(medicine.medicine_id).padStart(4, "0")}</small></td>
                        <td>{medicine.generic_name || "—"}</td>
                        <td>{medicine.form || "—"}</td>
                        <td>{medicine.strength || "—"}</td>
                        <td>{medicine.manufacturer || "—"}</td>
                        <td><span className={medicine.is_active === 1 ? styles.activeBadge : styles.inactiveBadge}>{medicine.is_active === 1 ? "Active" : "Inactive"}</span></td>
                        <td>
                          <div className={styles.rowActions}>
                            <button type="button" onClick={() => openEdit(medicine)}>Edit</button>
                            <button
                              type="button"
                              className={medicine.is_active === 1 ? styles.deactivate : styles.activate}
                              onClick={() => void toggleStatus(medicine)}
                              disabled={deletingMedicineId === medicine.medicine_id}
                            >
                              {medicine.is_active === 1 ? "Deactivate" : "Activate"}
                            </button>
                            <button
                              type="button"
                              className={styles.delete}
                              onClick={() => void permanentlyDeleteMedicine(medicine)}
                              disabled={deletingMedicineId === medicine.medicine_id}
                            >
                              <Trash2 size={13} />
                              {deletingMedicineId === medicine.medicine_id ? "Deleting…" : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>}
          <div className={styles.tableFooter}>Showing {filteredMedicines.length} of {medicines.length} medicines</div>
        </section>

        {modalOpen && (
          <div className={styles.overlay} onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModalOpen(false); }}>
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="medicine-modal-title">
              <div className={styles.modalHeader}>
                <div>
                  <div className={styles.eyebrow}>{editingId === null ? "NEW CATALOGUE ENTRY" : `MEDICINE #${editingId}`}</div>
                  <h2 id="medicine-modal-title">{editingId === null ? "Add Medicine" : "Edit Medicine"}</h2>
                </div>
                <button className={styles.closeButton} type="button" onClick={() => setModalOpen(false)} disabled={saving} aria-label="Close">×</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className={styles.formGrid}>
                  <label className={styles.full}>Medicine name <span>*</span>
                    <input autoFocus value={form.medicine_name} onChange={(event) => setForm({ ...form, medicine_name: event.target.value })} required maxLength={200} />
                  </label>
                  <label>Generic name
                    <input value={form.generic_name} onChange={(event) => setForm({ ...form, generic_name: event.target.value })} maxLength={200} />
                  </label>
                  <label>Dosage form
                    <input value={form.form} onChange={(event) => setForm({ ...form, form: event.target.value })} maxLength={100} placeholder="Tablet, cream, capsule…" />
                  </label>
                  <label>Strength
                    <input value={form.strength} onChange={(event) => setForm({ ...form, strength: event.target.value })} maxLength={100} placeholder="e.g. 500 mg" />
                  </label>
                  <label>Manufacturer
                    <input value={form.manufacturer} onChange={(event) => setForm({ ...form, manufacturer: event.target.value })} maxLength={200} />
                  </label>
                  <label className={styles.full}>Notes
                    <textarea rows={3} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} maxLength={2000} />
                  </label>
                </div>
                <div className={styles.modalFooter}>
                  <button type="button" className={styles.secondaryButton} onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
                  <button type="submit" className={styles.primaryButton} disabled={saving}>
                    {saving ? "Saving…" : editingId === null ? "Add to Library" : "Save Changes"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
