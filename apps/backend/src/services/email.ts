import { readFileSync } from "fs";
import path from "path";
import { randomBytes } from "crypto";

/**
 * Brevo (Sendinblue) transactional email — used to invite Region Admins.
 * No SDK: Brevo's SMTP API is a single POST with an `api-key` header.
 */

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

/** 6 characters, letters + digits (always contains at least one of each). */
export function generateDefaultPassword(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz";
  const digits = "23456789";
  const all = letters + digits;
  const bytes = randomBytes(6);
  const chars: string[] = [letters[bytes[0]! % letters.length]!, digits[bytes[1]! % digits.length]!];
  for (let i = 2; i < 6; i++) chars.push(all[bytes[i]! % all.length]!);
  // Shuffle so the letter/digit aren't always in fixed positions.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = bytes[i]! % (i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join("");
}

function logoAsBase64(): string {
  const logoPath = path.join(__dirname, "..", "..", "assets", "escom-logo.png");
  return readFileSync(logoPath).toString("base64");
}

function invitationHtml(opts: {
  email: string;
  password: string;
  portalUrl: string;
  region: string;
}): string {
  const regionLabel = opts.region.charAt(0) + opts.region.slice(1).toLowerCase();
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f4f6f5;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f5;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e3e8e5;">
            <tr>
              <td style="background:#063d22;padding:24px 32px;text-align:center;">
                <img src="cid:escom-logo.png" alt="ESCOM" width="72" style="display:block;margin:0 auto 12px;border-radius:50%;background:#ffffff;padding:6px;" />
                <h1 style="margin:0;color:#ffffff;font-size:20px;letter-spacing:0.5px;">ESCOM Prepaid Admin</h1>
                <p style="margin:6px 0 0;color:#9fd4b5;font-size:13px;font-style:italic;">Power All Day, Every Day</p>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h2 style="margin:0 0 12px;font-size:18px;color:#111827;">Your admin account is ready</h2>
                <p style="margin:0 0 16px;font-size:14px;color:#4b5563;line-height:1.6;">
                  A <strong>${regionLabel} Region Admin</strong> account has been created for you.
                  Sign in with the credentials below.
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f7f3;border:1px solid #d3e7dc;border-radius:8px;margin-bottom:16px;">
                  <tr>
                    <td style="padding:16px 20px;">
                      <p style="margin:0 0 4px;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;">Email</p>
                      <p style="margin:0 0 12px;font-size:15px;color:#111827;font-weight:bold;">${opts.email}</p>
                      <p style="margin:0 0 4px;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;">Default password</p>
                      <p style="margin:0;font-size:20px;color:#0b6b3a;font-weight:bold;letter-spacing:2px;font-family:monospace;">${opts.password}</p>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 20px;font-size:14px;color:#4b5563;line-height:1.6;">
                  You will be asked to change this password the first time you sign in.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                  <tr>
                    <td style="background:#0b6b3a;border-radius:8px;">
                      <a href="${opts.portalUrl}" style="display:inline-block;padding:12px 28px;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;">
                        Sign in to the portal
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 0;font-size:12px;color:#9ca3af;text-align:center;">
                  If the button doesn't work, open this link:<br/>${opts.portalUrl}
                </p>
              </td>
            </tr>
            <tr>
              <td style="background:#f9fafb;padding:16px 32px;border-top:1px solid #e3e8e5;">
                <p style="margin:0;font-size:11px;color:#9ca3af;text-align:center;">
                  ESCOM Prepaid App &middot; Prototype Phase &middot; Sandbox mode
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export interface InviteEmailResult {
  sent: boolean;
  error?: string;
}

/** Send the Region Admin invitation (login link + default password) via Brevo. */
export async function sendAdminInvitation(opts: {
  to: string;
  password: string;
  region: string;
}): Promise<InviteEmailResult> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !senderEmail) {
    return { sent: false, error: "Brevo is not configured (BREVO_API_KEY / BREVO_SENDER_EMAIL)" };
  }

  const portalUrl = process.env.ADMIN_PORTAL_URL || "http://localhost:5173";

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: process.env.BREVO_SENDER_NAME || "ESCOM Prepaid",
          email: senderEmail,
        },
        to: [{ email: opts.to }],
        subject: "Your ESCOM Prepaid Admin account",
        htmlContent: invitationHtml({
          email: opts.to,
          password: opts.password,
          region: opts.region,
          portalUrl,
        }),
        // Brevo has no Content-ID field: it links a cid: reference in the
        // HTML to the attachment whose `name` matches exactly (extension
        // included). A cid that doesn't match the filename renders blank.
        attachment: [
          {
            name: "escom-logo.png",
            content: logoAsBase64(),
          },
        ],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error("Brevo send failed:", res.status, body);
      return { sent: false, error: `Brevo error ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error("Brevo send failed:", err);
    return { sent: false, error: err instanceof Error ? err.message : "Network error" };
  }
}
