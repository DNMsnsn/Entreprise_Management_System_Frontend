import { useEffect, useState } from "react";
import { apiJson } from "../api";
import "../css/dashboard.css";
import "../css/users.css";

const ROLE_LABELS = { admin: "Administrateur", user: "Utilisateur" };

const EMPTY_USER = { name: "", email: "", password: "", role: "user", active: true };

/* Modal de création / modification (réutilise les styles de dashboard.css) */
function UserModal({ mode, formData, isSelf, error, saving, onChange, onSubmit, onClose }) {
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const isAdd = mode === "add";

    return (
        <div className="modal-overlay">
            <div className="edit-panel user-panel" role="dialog" aria-modal="true" aria-labelledby="user-title">
                <h2 id="user-title">{isAdd ? "Ajouter un utilisateur" : "Modifier l'utilisateur"}</h2>

                <form onSubmit={onSubmit}>
                    <div className="form-grid">
                        <div className="form-section">
                            <label className="form-group">
                                <span>Nom</span>
                                <input name="name" value={formData.name} onChange={onChange} required maxLength={100} autoFocus />
                            </label>

                            <label className="form-group">
                                <span>Email</span>
                                <input name="email" type="email" value={formData.email} onChange={onChange} required />
                            </label>

                            <label className="form-group">
                                <span>{isAdd ? "Mot de passe" : "Nouveau mot de passe"}</span>
                                <input
                                    name="password"
                                    type="password"
                                    autoComplete="new-password"
                                    value={formData.password}
                                    onChange={onChange}
                                    required={isAdd}
                                    minLength={8}
                                    maxLength={72}
                                    placeholder={isAdd ? "8 caractères minimum" : "Laisser vide pour ne pas changer"}
                                />
                            </label>

                            <label className="form-group">
                                <span>Rôle</span>
                                <select name="role" value={formData.role} onChange={onChange} disabled={isSelf}>
                                    <option value="user">Utilisateur</option>
                                    <option value="admin">Administrateur</option>
                                </select>
                            </label>

                            {!isAdd && (
                                <label className="form-check">
                                    <input
                                        name="active"
                                        type="checkbox"
                                        checked={formData.active}
                                        onChange={onChange}
                                        disabled={isSelf}
                                    />
                                    <span>Compte actif</span>
                                </label>
                            )}

                            {isSelf && (
                                <p className="users-hint">
                                    Vous ne pouvez pas modifier votre propre rôle ni désactiver votre compte.
                                </p>
                            )}

                            {error && (
                                <p className="users-error" role="alert">
                                    {error}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="form-actions">
                        <button type="button" onClick={onClose}>
                            Annuler
                        </button>
                        <button type="submit" disabled={saving}>
                            {saving ? "Enregistrement…" : isAdd ? "Ajouter" : "Enregistrer"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export function UsersPage({ currentUser, onBack }) {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [modal, setModal] = useState(null); // null | "add" | "edit"
    const [formData, setFormData] = useState(EMPTY_USER);
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let cancelled = false;

        apiJson("/users")
            .then((data) => !cancelled && setUsers(data))
            .catch((err) => !cancelled && setError(err.message))
            .finally(() => !cancelled && setLoading(false));

        return () => {
            cancelled = true;
        };
    }, []);

    const closeModal = () => setModal(null);

    const openAdd = () => {
        setFormData(EMPTY_USER);
        setFormError("");
        setModal("add");
    };

    const openEdit = (user) => {
        setFormData({ id: user.id, name: user.name, email: user.email, role: user.role, active: user.active, password: "" });
        setFormError("");
        setModal("edit");
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError("");
        setSaving(true);

        try {
            const { id, name, email, password, role, active } = formData;

            if (modal === "add") {
                const created = await apiJson("/users", {
                    method: "POST",
                    body: { name, email, password, role },
                });
                setUsers((prev) => [...prev, created]);
            } else {
                const body = { name, email, role, active };
                if (password) body.password = password;

                const updated = await apiJson(`/users/${id}`, { method: "PUT", body });
                setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
            }

            closeModal();
        } catch (err) {
            setFormError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (user) => {
        if (!window.confirm(`Supprimer l'utilisateur « ${user.name} » ? Cette action est définitive.`)) return;

        setError("");
        try {
            await apiJson(`/users/${user.id}`, { method: "DELETE" });
            setUsers((prev) => prev.filter((u) => u.id !== user.id));
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="users-page">
            <header className="users-header">
                <button className="users-back" onClick={onBack}>
                    ← Retour
                </button>
                <h1>Utilisateurs</h1>
                <button className="users-add" onClick={openAdd}>
                    + Ajouter
                </button>
            </header>

            <main className="users-content">
                {error && (
                    <p className="users-error" role="alert">
                        {error}
                    </p>
                )}

                {loading ? (
                    <p className="users-empty">Chargement…</p>
                ) : (
                    <ul className="users-list">
                        {users.map((user) => {
                            const isSelf = user.id === currentUser.id;

                            return (
                                <li key={user.id} className="user-card">
                                    <div className="user-info">
                                        <strong>
                                            {user.name}
                                            {isSelf && " (vous)"}
                                        </strong>
                                        <span>{user.email}</span>
                                    </div>

                                    <div className="user-badges">
                                        <span className={`badge badge-${user.role}`}>{ROLE_LABELS[user.role]}</span>
                                        {!user.active && <span className="badge badge-off">Désactivé</span>}
                                    </div>

                                    <div className="user-actions">
                                        <button onClick={() => openEdit(user)}>Modifier</button>
                                        <button className="danger" onClick={() => handleDelete(user)} disabled={isSelf}>
                                            Supprimer
                                        </button>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </main>

            {modal && (
                <UserModal
                    mode={modal}
                    formData={formData}
                    isSelf={modal === "edit" && formData.id === currentUser.id}
                    error={formError}
                    saving={saving}
                    onChange={handleChange}
                    onSubmit={handleSubmit}
                    onClose={closeModal}
                />
            )}
        </div>
    );
}
