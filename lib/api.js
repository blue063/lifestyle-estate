// Public client configuration. All data access is authorized in the Edge Function.
export const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://lgooionfhaomhvdmhhro.supabase.co";
export const publishable =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_7NDp15U2MaRaBHAWGak_Tw_w4pieltz";
const endpoint = supabaseUrl + "/functions/v1/estate";
export async function estateApi(body, token) {
  const response = await fetch(endpoint, {
    method: body ? "POST" : "GET",
    headers: {
      apikey: publishable,
      "x-region": "ap-southeast-1",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(body ? 25000 : 6000),
    cache: "no-store",
    keepalive: body?.action === "event",
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "service");
  return data;
}
export function track(site, event, lang, villa = "") {
  if (site.analytics)
    estateApi({ action: "event", event, lang, villa }).catch(() => {});
}
