/** Lets the installed app open from this device instead of downloading itself each time. */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: "none" })
      .catch((error: unknown) => console.warn("[Clarity] offline copy unavailable:", error));
  });
}
