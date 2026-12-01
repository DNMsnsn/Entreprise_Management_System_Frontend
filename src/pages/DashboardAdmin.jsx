import { useEffect, useState } from "react";
import { apiJson } from "../api";
import "../css/dashboard.css";

/* Modèle d'un nouveau client (l'id est attribué par le serveur) */
const EMPTY_CLIENT = {
    entreprise: "",
    adresse: "",
    tel: "",
    mail: "",
    pcharger: "",
    dns: "",
    dns_dt_buy: "",
    dns_dt_exp: "",
    plan: "",
    srv_dt_buy: "",
    srv_dt_exp: "",
    host: "",
    cpanel_unm: "",
    cpanel_psw: "",
    wp_unm: "",
    wp_psw: "",
    eng_nm: "",
    eng_tel: "",
    eng_mail: "",
    not1: "pas encore",
    not2: "pas encore",
    not3: "pas encore",
    observ: "",
};

/* Champ de formulaire contrôlé : le <label> enveloppe l'input,
   ce qui le rend cliquable et accessible sans id/htmlFor. */
function Field({ label, name, value, onChange, type = "text", readOnly = false, inputMode, required = false }) {
    return (
        <label className="form-group">
            <span>{label}</span>
            <input
                type={type}
                name={name}
                value={value ?? ""}
                onChange={onChange}
                readOnly={readOnly}
                inputMode={inputMode}
                required={required}
            />
        </label>
    );
}

function NotifField({ label, name, value, onChange }) {
    return (
        <label className="form-group">
            <span>{label}</span>
            <select name={name} value={value ?? ""} onChange={onChange}>
                <option value="fait">Fait</option>
                <option value="pas encore">Pas encore</option>
            </select>
        </label>
    );
}

/* Modal + formulaire, partagés par "Modifier" et "Ajouter un client" */
function ClientModal({ title, submitLabel, formData, error, saving, onChange, onSubmit, onClose }) {
    // Fermeture avec la touche Échap
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div className="modal-overlay">
            <div className="edit-panel" role="dialog" aria-modal="true" aria-labelledby="edit-title">
                <h2 id="edit-title">{title}</h2>

                <form onSubmit={onSubmit}>
                    <div className="form-grid">
                        <div className="form-section">
                            <h3>Informations générales</h3>
                            {formData.id && <Field label="ID" name="id" value={formData.id} readOnly />}
                            <Field label="Raison sociale" name="entreprise" value={formData.entreprise} onChange={onChange} required />
                            <Field label="Adresse" name="adresse" value={formData.adresse} onChange={onChange} />
                            <Field label="Email" name="mail" type="email" value={formData.mail} onChange={onChange} />
                            <Field label="Téléphone" name="tel" type="tel" inputMode="tel" value={formData.tel} onChange={onChange} />
                            <Field label="Personne chargée" name="pcharger" value={formData.pcharger} onChange={onChange} />
                        </div>

                        <div className="form-section">
                            <h3>Informations techniques</h3>
                            <Field label="DNS" name="dns" value={formData.dns} onChange={onChange} />
                            <Field label="DNS - Date d'achat" name="dns_dt_buy" value={formData.dns_dt_buy} onChange={onChange} />
                            <Field label="DNS - Date d'expiration" name="dns_dt_exp" value={formData.dns_dt_exp} onChange={onChange} />
                            <Field label="Plan" name="plan" value={formData.plan} onChange={onChange} />
                            <Field label="Service - Date d'achat" name="srv_dt_buy" value={formData.srv_dt_buy} onChange={onChange} />
                            <Field label="Service - Date d'expiration" name="srv_dt_exp" value={formData.srv_dt_exp} onChange={onChange} />
                            <Field label="Hébergement" name="host" value={formData.host} onChange={onChange} />
                            <Field label="Cpanel - Username" name="cpanel_unm" value={formData.cpanel_unm} onChange={onChange} />
                            <Field label="Cpanel - Password" name="cpanel_psw" value={formData.cpanel_psw} onChange={onChange} />
                            <Field label="WP - Username" name="wp_unm" value={formData.wp_unm} onChange={onChange} />
                            <Field label="WP - Password" name="wp_psw" value={formData.wp_psw} onChange={onChange} />
                        </div>

                        <div className="form-section">
                            <h3>Ingénieur</h3>
                            <Field label="Ingénieur" name="eng_nm" value={formData.eng_nm} onChange={onChange} />
                            <Field label="Téléphone" name="eng_tel" type="tel" inputMode="tel" value={formData.eng_tel} onChange={onChange} />
                            <Field label="Email" name="eng_mail" type="email" value={formData.eng_mail} onChange={onChange} />
                        </div>

                        <div className="form-section">
                            <h3>Notifications</h3>
                            <NotifField label="Notification 1" name="not1" value={formData.not1} onChange={onChange} />
                            <NotifField label="Notification 2" name="not2" value={formData.not2} onChange={onChange} />
                            <NotifField label="Notification 3" name="not3" value={formData.not3} onChange={onChange} />
                            <label className="form-group">
                                <span>Observation</span>
                                <textarea name="observ" value={formData.observ ?? ""} onChange={onChange} />
                            </label>
                        </div>
                    </div>

                    {error && (
                        <p className="form-error" role="alert">
                            {error}
                        </p>
                    )}

                    <div className="form-actions">
                        <button type="button" onClick={onClose}>
                            Annuler
                        </button>
                        <button type="submit" disabled={saving}>
                            {saving ? "Enregistrement…" : submitLabel}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export function DashbordAdmin({ user, onLogout, onOpenUsers }) {
    const isAdmin = user?.role === "admin";

    const [clients, setClients] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [modal, setModal] = useState(null); // null | "edit" | "add"
    const [formData, setFormData] = useState({});
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);

    const selectedClient = clients.find((c) => c.id === selectedId) ?? null;

    // Chargement initial de la liste des clients
    useEffect(() => {
        let cancelled = false;

        apiJson("/clients")
            .then((data) => {
                if (cancelled) return;
                setClients(data);
                setSelectedId(data[0]?.id ?? null);
            })
            .catch((err) => !cancelled && setError(err.message))
            .finally(() => !cancelled && setLoading(false));

        return () => {
            cancelled = true;
        };
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const closeModal = () => setModal(null);

    const openEdit = () => {
        setFormData({ ...selectedClient });
        setFormError("");
        setModal("edit");
    };

    const openAdd = () => {
        setFormData({ ...EMPTY_CLIENT });
        setFormError("");
        setModal("add");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError("");
        setSaving(true);

        try {
            if (modal === "add") {
                const created = await apiJson("/clients", { method: "POST", body: formData });
                setClients((prev) => [...prev, created]);
                setSelectedId(created.id); // le client créé devient la fiche affichée
            } else {
                const updated = await apiJson(`/clients/${formData.id}`, { method: "PUT", body: formData });
                setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
            }

            closeModal();
        } catch (err) {
            setFormError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedClient) return;
        if (!window.confirm(`Supprimer le client « ${selectedClient.entreprise} » ? Cette action est définitive.`)) return;

        setError("");

        try {
            await apiJson(`/clients/${selectedClient.id}`, { method: "DELETE" });

            const remaining = clients.filter((c) => c.id !== selectedClient.id);
            setClients(remaining);
            setSelectedId(remaining[0]?.id ?? null);
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="dashboard">
            <aside className="sidebar">
                <button className="addbut" onClick={openAdd}>
                    + Ajouter un client
                </button>

                {clients.map((client) => (
                    <button
                        key={client.id}
                        className={selectedId === client.id ? "clientbut active" : "clientbut"}
                        onClick={() => setSelectedId(client.id)}
                    >
                        {client.entreprise} - {client.id}
                    </button>
                ))}

                {isAdmin && onOpenUsers && (
                    <button className="usersbut" onClick={onOpenUsers}>
                        Utilisateurs
                    </button>
                )}

                {onLogout && (
                    <button className="logoutbut" onClick={onLogout}>
                        Déconnexion
                    </button>
                )}
            </aside>

            <main className="infodash">
                {error && (
                    <p className="form-error" role="alert">
                        {error}
                    </p>
                )}

                {loading && <p className="empty-state">Chargement…</p>}

                {!loading && !selectedClient && (
                    <p className="empty-state">Aucun client pour le moment. Utilisez « + Ajouter un client » pour créer le premier.</p>
                )}

                {selectedClient && (
                    <>
                        <h2 className="title">
                            {selectedClient.entreprise} - ID : {selectedClient.id}
                        </h2>

                        <section className="infoent">
                            <h3>Informations générales</h3>
                            <div>Adresse : {selectedClient.adresse}</div>
                            <div>Tel : {selectedClient.tel}</div>
                            <div>Email : {selectedClient.mail}</div>
                            <div>Personne chargée : {selectedClient.pcharger}</div>
                        </section>

                        <section className="infotech">
                            <h3>Informations techniques</h3>
                            <div>DNS : {selectedClient.dns}</div>
                            <div>Date DNS : {selectedClient.dns_dt_buy} - {selectedClient.dns_dt_exp}</div>
                            <div>Plan : {selectedClient.plan}</div>
                            <div>Date service : {selectedClient.srv_dt_buy} - {selectedClient.srv_dt_exp}</div>
                            <div>Hébergeur : {selectedClient.host}</div>
                            <div>Cpanel : {selectedClient.cpanel_unm} - {selectedClient.cpanel_psw}</div>
                            <div>WP-admin : {selectedClient.wp_unm} - {selectedClient.wp_psw}</div>
                        </section>

                        <section className="infonot">
                            <h3>Ingénieur</h3>
                            <div>Ingénieur : {selectedClient.eng_nm}</div>
                            <div>Téléphone : {selectedClient.eng_tel}</div>
                            <div>Email : {selectedClient.eng_mail}</div>
                            <h3>Notifications</h3>
                            <div>Notif 01 : {selectedClient.not1}</div>
                            <div>Notif 02 : {selectedClient.not2}</div>
                            <div>Notif 03 : {selectedClient.not3}</div>
                            <h3>Observation</h3>
                            <div>{selectedClient.observ}</div>
                        </section>
                    </>
                )}
            </main>

            {selectedClient && (
                <div className="fab-actions">
                    {isAdmin && (
                        <button className="butdel" onClick={handleDelete}>
                            Supprimer
                        </button>
                    )}
                    <button className="butedit" onClick={openEdit}>
                        Modifier
                    </button>
                </div>
            )}

            {modal && (
                <ClientModal
                    title={modal === "add" ? "Ajouter un client" : "Modifier le client"}
                    submitLabel={modal === "add" ? "Ajouter" : "Enregistrer"}
                    formData={formData}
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
