export const API = import.meta.env.VITE_API_URL ?? "https://entreprise-management-system-backend.onrender.com/api";

let accessToken = null;
let refreshing = null; // requête de refresh en cours, partagée entre les appelants

export function setAccessToken(token) {
    accessToken = token;
}

export function clearAccessToken() {
    accessToken = null;
}

/**
 * Renouvelle l'access token via le cookie de refresh.
 * Le refresh token est tourné côté serveur : deux appels simultanés avec le
 * même cookie feraient échouer le second. On partage donc une seule requête.
 * Renvoie le nouvel access token, ou null si la session est expirée.
 */
export function refreshAccessToken() {
    if (!refreshing) {
        refreshing = fetch(`${API}/refresh`, {
            method: "POST",
            credentials: "include",
        })
            .then(async (res) => {
                if (!res.ok) return null;
                const data = await res.json();
                accessToken = data.accessToken;
                return accessToken;
            })
            .catch(() => null)
            .finally(() => {
                refreshing = null;
            });
    }
    return refreshing;
}

export async function apiFetch(endpoint, options = {}) {
    const send = (token) =>
        fetch(`${API}${endpoint}`, {
            ...options,
            headers: {
                ...options.headers,
                ...(token && { Authorization: `Bearer ${token}` }),
            },
            credentials: "include",
        });

    let response = await send(accessToken);

    // Access Token expiré : renouveler puis rejouer la requête
    // (pas pour /login, où un 401 signifie "mauvais identifiants").
    const canRefresh = endpoint !== "/login" && endpoint !== "/refresh";

    if (response.status === 401 && canRefresh) {
        const token = await refreshAccessToken();

        if (!token) {
            clearAccessToken();
            window.dispatchEvent(new Event("auth-expired"));
            return response;
        }

        response = await send(token);
    }

    return response;
}

/**
 * Appel JSON simplifié : sérialise `body`, renvoie les données décodées
 * (null pour un 204) et lance une Error avec le message du serveur si !ok.
 */
export async function apiJson(endpoint, { method = "GET", body } = {}) {
    const hasBody = body !== undefined;

    const res = await apiFetch(endpoint, {
        method,
        headers: hasBody ? { "Content-Type": "application/json" } : undefined,
        body: hasBody ? JSON.stringify(body) : undefined,
    });

    const data = res.status === 204 ? null : await res.json().catch(() => null);

    if (!res.ok) {
        throw new Error(data?.error || "Une erreur est survenue. Réessayez.");
    }

    return data;
}
