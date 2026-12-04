/** Route remote photos through our proxy (hotlink-safe). Unsplash / YouTube / Sketchfab load directly. */
export const proxied = (u?: string | null) => (!u ? "" : /^(https:\/\/(images\.unsplash\.com|i\.ytimg\.com|media\.sketchfab\.com))|^\//.test(u) ? u : `/api/img?u=${encodeURIComponent(u)}`);
