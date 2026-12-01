import { useState } from "react";
import "../css/auth.css";

/**
 * Page de connexion.
 * `onLogin(email, password)` doit être une fonction async qui lance une Error
 * si la connexion échoue : son message est affiché sous le formulaire.
 */
export function LoginPage({ onLogin }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await onLogin(email.trim(), password);
        } catch (err) {
            setError(err.message || "Connexion impossible. Réessayez.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="auth-page">
            <form className="auth-card" onSubmit={handleSubmit} noValidate={false}>
                <h1 className="auth-title">Connexion</h1>
                <p className="auth-sub">Accédez à la gestion de vos clients.</p>

                <label className="auth-field">
                    <span>Email</span>
                    <input
                        type="email"
                        name="email"
                        autoComplete="username"
                        inputMode="email"
                        autoCapitalize="none"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoFocus
                    />
                </label>

                <label className="auth-field">
                    <span>Mot de passe</span>
                    <div className="auth-password">
                        <input
                            type={showPassword ? "text" : "password"}
                            name="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                        <button
                            type="button"
                            className="auth-toggle"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-pressed={showPassword}
                        >
                            {showPassword ? "Masquer" : "Afficher"}
                        </button>
                    </div>
                </label>

                {error && (
                    <p className="auth-error" role="alert">
                        {error}
                    </p>
                )}

                <button type="submit" className="auth-submit" disabled={loading}>
                    {loading ? "Connexion…" : "Se connecter"}
                </button>
            </form>
        </main>
    );
}