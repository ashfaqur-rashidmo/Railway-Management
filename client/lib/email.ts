/**
 * Server-only email sending via Resend's HTTP API (no extra SDK needed).
 * Throws when delivery can't be attempted (missing key, API failure) so
 * callers never report a successful send that did not happen. In
 * non-production without a key it logs the message instead — for local
 * development only (the verification/invite links are printed to the
 * server console so flows stay testable).
 */
export async function sendEmail({
  to,
  subject,
  text,
}: {
  to: string;
  subject: string;
  text: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "RailBondhu <onboarding@resend.dev>";

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not configured (RESEND_API_KEY is missing).");
    }
    console.info(
      `[dev email] To: ${to}\nSubject: ${subject}\n${text}`,
    );
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Resend failed with ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`,
    );
  }
}
