/** N'accepte que les chemins internes ("/famille"), jamais une adresse externe ("//site.com", "https://..."). */
export function safeInternalPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
