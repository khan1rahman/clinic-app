"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity,
  CalendarDays,
  FileText,
  LayoutDashboard,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  Users,
  X
} from "lucide-react";
import { api, type DoctorPayload } from "../../lib/api";
import type { Doctor } from "../../lib/types";
import { notifyAction } from "../components/action-toast";
import styles from "./page.module.css";

type DoctorForm = {
  doctor_name: string;
  specialization: string;
  mobile_no: string;
  email: string;
};

const emptyForm: DoctorForm = {
  doctor_name: "",
  specialization: "",
  mobile_no: "",
  email: ""
};

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingStatusId, setChangingStatusId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<DoctorForm>(emptyForm);

  async function loadDoctors() {
    setLoading(true);
    setError("");
    try {
      setDoctors(await api.getDoctors());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load the doctor catalog.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDoctors();
  }, []);

  const filteredDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();
    return doctors
      .filter((doctor) => {
        const matchesStatus = statusFilter === "all" ||
          (statusFilter === "active" ? doctor.is_active === 1 : doctor.is_active === 0);
        const searchText = [
          doctor.doctor_name,
          doctor.specialization,
          doctor.mobile_no,
          doctor.email
        ].filter(Boolean).join(" ").toLowerCase();
        return matchesStatus && (!query || searchText.includes(query));
      })
      .sort((left, right) => left.doctor_name.localeCompare(right.doctor_name));
  }, [doctors, search, statusFilter]);

  const counts = useMemo(() => ({
    total: doctors.length,
    active: doctors.filter((doctor) => doctor.is_active === 1).length,
    inactive: doctors.filter((doctor) => doctor.is_active === 0).length
  }), [doctors]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEdit(doctor: Doctor) {
    setEditingId(doctor.doctor_id);
    setForm({
      doctor_name: doctor.doctor_name || "",
      specialization: doctor.specialization || "",
      mobile_no: doctor.mobile_no || "",
      email: doctor.email || ""
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  async function saveDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.doctor_name.trim()) {
      setError("Doctor name is required.");
      return;
    }

    const payload: DoctorPayload = {
      doctor_name: form.doctor_name.trim(),
      specialization: form.specialization.trim() || null,
      mobile_no: form.mobile_no.trim() || null,
      email: form.email.trim() || null
    };

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      if (editingId === null) {
        await api.createDoctor(payload);
      } else {
        await api.updateDoctor(editingId, payload);
      }
      setModalOpen(false);
      setForm(emptyForm);
      await loadDoctors();
      const title = editingId === null ? "Doctor added" : "Doctor updated";
      const message = editingId === null
        ? `${form.doctor_name.trim()} was added to the doctor catalog.`
        : `${form.doctor_name.trim()}'s details were saved.`;
      setSuccess(message);
      notifyAction(title, message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save doctor.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleDoctorStatus(doctor: Doctor) {
    const nextActive = doctor.is_active !== 1;
    const action = nextActive ? "activate" : "deactivate";
    if (!window.confirm(`Are you sure you want to ${action} ${doctor.doctor_name}?`)) return;

    setError("");
    setSuccess("");
    setChangingStatusId(doctor.doctor_id);
    try {
      if (nextActive) {
        await api.updateDoctor(doctor.doctor_id, { is_active: 1 });
      } else {
        await api.deactivateDoctor(doctor.doctor_id);
      }
      await loadDoctors();
      const message = `${doctor.doctor_name} ${nextActive ? "activated" : "deactivated"}.`;
      setSuccess(message);
      notifyAction(nextActive ? "Doctor activated" : "Doctor deactivated", message);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to ${action} doctor.`);
    } finally {
      setChangingStatusId(null);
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
          <a className="nav-item" href="/medicines" aria-label="Medicine Library" data-nav-label="Medicine Library"><Pill size={17} /> Medicine Library</a>
          <div className="nav-section">ADMINISTRATION</div>
          <a className="nav-item active" href="/doctors" aria-label="Doctors Catalog" aria-current="page" data-nav-label="Doctors Catalog"><Stethoscope size={17} /> Doctors Catalog</a>
        </nav>
        <div className="sidebar-footer">
          <span className="online-dot" /> FastAPI · SQLite online
          <small>Local network application</small>
        </div>
      </aside>

      <main className={`main ${styles.content}`}>
        <div className={styles.topline}>
          <div>
            <div className={styles.eyebrow}>ADMINISTRATION</div>
            <h1>Doctors Catalog</h1>
            <p>Manage clinic doctors. Active doctors appear in appointment and consultation forms.</p>
          </div>
          <button className={styles.primaryButton} onClick={openCreate} type="button">
            <Plus size={16} /> Add Doctor
          </button>
        </div>

        {error && <div className={styles.alertError} role="alert">{error}</div>}
        {success && <div className={styles.alertSuccess} role="status">{success}</div>}

        <section className={styles.stats} aria-label="Doctor counts">
          {([
            ["all", "All doctors", counts.total],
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
                placeholder="Search doctor, specialization, phone or email"
                aria-label="Search doctors"
              />
            </label>
            <button className={styles.secondaryButton} onClick={() => void loadDoctors()} disabled={loading} type="button">
              <RefreshCw size={15} /> Refresh
            </button>
          </div>

          {loading ? <div className={styles.empty}>Loading doctors…</div> :
            filteredDoctors.length === 0 ? <div className={styles.empty}>No doctors match your search.</div> :
              <div className={styles.tableScroll}>
                <table className={styles.table}>
                  <thead>
                    <tr><th>Doctor</th><th>Specialization</th><th>Phone</th><th>Email</th><th>Status</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filteredDoctors.map((doctor) => (
                      <tr key={doctor.doctor_id}>
                        <td><strong>{doctor.doctor_name}</strong><small>DOC-{String(doctor.doctor_id).padStart(4, "0")}</small></td>
                        <td>{doctor.specialization || "—"}</td>
                        <td>{doctor.mobile_no || "—"}</td>
                        <td>{doctor.email || "—"}</td>
                        <td><span className={doctor.is_active === 1 ? styles.activeBadge : styles.inactiveBadge}>{doctor.is_active === 1 ? "Active" : "Inactive"}</span></td>
                        <td>
                          <div className={styles.rowActions}>
                            <button type="button" onClick={() => openEdit(doctor)} disabled={changingStatusId === doctor.doctor_id}>
                              <Pencil size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              className={doctor.is_active === 1 ? styles.deactivate : styles.activate}
                              onClick={() => void toggleDoctorStatus(doctor)}
                              disabled={changingStatusId === doctor.doctor_id}
                            >
                              {changingStatusId === doctor.doctor_id ? "Saving…" : doctor.is_active === 1 ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>}
          <div className={styles.tableFooter}>Showing {filteredDoctors.length} of {doctors.length} doctors</div>
        </section>

        {modalOpen && (
          <div className={styles.overlay} onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModalOpen(false); }}>
            <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="doctor-modal-title">
              <div className={styles.modalHeader}>
                <div>
                  <div className={styles.eyebrow}>{editingId === null ? "NEW DOCTOR" : `DOCTOR #${editingId}`}</div>
                  <h2 id="doctor-modal-title">{editingId === null ? "Add Doctor" : "Edit Doctor"}</h2>
                </div>
                <button className={styles.closeButton} type="button" onClick={() => setModalOpen(false)} disabled={saving} aria-label="Close">×</button>
              </div>
              <form onSubmit={saveDoctor}>
                <div className={styles.formGrid}>
                  <label className={styles.full}>Doctor name <span>*</span>
                    <input autoFocus value={form.doctor_name} onChange={(event) => setForm({ ...form, doctor_name: event.target.value })} required maxLength={200} />
                  </label>
                  <label>Specialization
                    <input value={form.specialization} onChange={(event) => setForm({ ...form, specialization: event.target.value })} maxLength={200} />
                  </label>
                  <label>Phone
                    <input type="tel" value={form.mobile_no} onChange={(event) => setForm({ ...form, mobile_no: event.target.value })} maxLength={30} />
                  </label>
                  <label className={styles.full}>Email
                    <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} maxLength={254} />
                  </label>
                </div>
                <div className={styles.modalFooter}>
                  <button type="button" className={styles.secondaryButton} onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
                  <button type="submit" className={styles.primaryButton} disabled={saving}>
                    {saving ? "Saving…" : editingId === null ? "Add Doctor" : "Save Changes"}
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
