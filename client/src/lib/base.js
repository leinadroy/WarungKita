// Folder tempat aplikasi dipasang. Versi PHP mengisi window.__PASARCATAT_BASE__
// (mis. "/app-tanpa-nodejs/"); versi Node tidak mengisinya, jadi "/".
const raw = (typeof window !== "undefined" && window.__PASARCATAT_BASE__) || "/";

export const BASE = raw.endsWith("/") ? raw : raw + "/";
export const ROUTER_BASENAME = BASE === "/" ? "/" : BASE.slice(0, -1);
