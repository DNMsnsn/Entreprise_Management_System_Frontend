// Proxy Cloudflare Pages : transmet /api/* au backend hébergé sur Render.
//
// Pourquoi : le navigateur ne parle plus qu'à un seul site (xxx.pages.dev).
// Le cookie de refresh reste donc "first-party" (il fonctionne même sur
// Safari/iOS) et il n'y a plus de CORS à gérer.
//
// Variable à définir dans Cloudflare Pages : API_URL = https://xxx.onrender.com
export async function onRequest({ request, env }) {
    if (!env.API_URL) {
        return new Response(JSON.stringify({ error: "API_URL n'est pas configurée" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }

    const url = new URL(request.url);
    const target = new URL(url.pathname + url.search, env.API_URL);

    return fetch(new Request(target, request));
}
