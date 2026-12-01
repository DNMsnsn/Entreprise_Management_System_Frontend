// Proxy Cloudflare Pages : transmet /api/* au backend hébergé sur Render.
//
// Pourquoi : le navigateur ne parle plus qu'à un seul site (xxx.pages.dev).
// Le cookie de refresh reste donc "first-party" (il fonctionne même sur
// Safari/iOS) et il n'y a plus de CORS à gérer.
//
// Variable à définir dans Cloudflare Pages (environnement Production) :
//   API_URL = https://xxx.onrender.com

function json(status, error) {
    return new Response(JSON.stringify({ error }), {
        status,
        headers: { "Content-Type": "application/json" },
    });
}

export async function onRequest({ request, env }) {
    let base = String(env.API_URL ?? "").trim();

    if (!base) {
        return json(500, "Proxy : la variable API_URL n'est pas définie dans Cloudflare Pages (environnement Production).");
    }
    if (!/^https?:\/\//i.test(base)) {
        base = `https://${base}`; // tolère une URL saisie sans "https://"
    }

    let target;
    try {
        const url = new URL(request.url);
        target = new URL(url.pathname + url.search, base);
    } catch {
        return json(500, "Proxy : la variable API_URL n'est pas une URL valide.");
    }

    try {
        return await fetch(new Request(target, request));
    } catch {
        return json(502, "Le backend est injoignable. Il est peut-être en train de démarrer : réessayez dans une minute.");
    }
}
