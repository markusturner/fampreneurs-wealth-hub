// Keep new sales paused until the replacement prices and checkout are verified.
// Existing subscriptions continue through the unchanged webhook and portal.
export function pausedMarkusCheckout(headers: Record<string, string>): Response {
  return new Response(JSON.stringify({
    code: "markus_checkout_paused",
    error: "New Markus AI payments are paused while checkout is verified. No payment was taken.",
  }), {
    status: 503,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}