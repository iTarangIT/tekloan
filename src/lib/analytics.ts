declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/** Queues an event for Google Tag Manager. Harmless when GTM is not installed. */
export function trackEvent(name: string, params: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...params });
}

export const EVENTS = { connectSubmit: "connect_submit" } as const;
