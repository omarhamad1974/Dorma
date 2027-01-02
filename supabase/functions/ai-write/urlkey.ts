/** The same web page, whatever its protocol, www or last slash (used by the function and the studio's reference finder). */
export const urlKey = (u: string): string => { try { const x = new URL(u); return x.hostname.replace(/^www\./, '').toLowerCase() + x.pathname.replace(/\/+$/, '') + x.search; } catch { return u; } };
