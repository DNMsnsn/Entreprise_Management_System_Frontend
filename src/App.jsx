import { useEffect, useState } from "react";
import { LoginPage } from "./pages/LoginPage";
import { DashbordAdmin } from "./pages/DashboardAdmin";
import { UsersPage } from "./pages/UsersPage";
import { apiFetch, apiJson, setAccessToken, clearAccessToken, refreshAccessToken } from "./api";

export default function App() {
    const [user, setUser] = useState(null);
    const [checking, setChecking] = useState(true);
    const [view, setView] = useState("clients"); // "clients" | "users"

    useEffect(() => {
        const checkSession = async () => {
            try {
                const token = await refreshAccessToken();
                if (!token) return;

                const res = await apiFetch("/me");

                if (res.ok) {
                    setUser(await res.json());
                }
            } catch (error) {
                console.error(error);
            } finally {
                setChecking(false);
            }
        };

        checkSession();

        const handleExpired = () => {
            clearAccessToken();
            setUser(null);
            setView("clients");
        };

        window.addEventListener("auth-expired", handleExpired);

        return () => {
            window.removeEventListener("auth-expired", handleExpired);
        };
    }, []);

    const handleLogin = async (email, password) => {
        const data = await apiJson("/login", {
            method: "POST",
            body: { email, password },
        });

        setAccessToken(data.accessToken);
        setUser(data.user);
    };

    const handleLogout = async () => {
        try {
            await apiFetch("/logout", { method: "POST" });
        } finally {
            clearAccessToken();
            setUser(null);
            setView("clients");
        }
    };

    if (checking) return null;

    if (!user) return <LoginPage onLogin={handleLogin} />;

    if (view === "users" && user.role === "admin") {
        return <UsersPage currentUser={user} onBack={() => setView("clients")} />;
    }

    return (
        <DashbordAdmin
            user={user}
            onLogout={handleLogout}
            onOpenUsers={() => setView("users")}
        />
    );
}
