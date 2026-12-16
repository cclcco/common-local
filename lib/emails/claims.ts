import { escapeHtml } from "@/lib/email";

const font = "font-family:Arial,sans-serif;";
const wrap = (body: string) => `
<div style="${font}color:#1D2A31;max-width:560px">
${body}
<p style="${font}color:#8A857A;font-size:13px;margin-top:32px">Common Local. Word of mouth, all in one place.</p>
</div>`;
const button = (href: string, label: string) =>
  `<p><a href="${href}" style="display:inline-block;background:#1A3A5C;color:#ffffff;padding:12px 20px;border-radius:6px;${font}text-decoration:none">${label}</a></p>`;

export function claimApprovedEmail(p: {
  name: string | null;
  listingName: string;
  tierName: string | null;
  manageUrl: string;
  listingUrl: string | null;
}) {
  const hi = p.name ? `Hi ${escapeHtml(p.name)},` : "Hi,";
  const listing = escapeHtml(p.listingName);
  return {
    subject: `${p.listingName} is now owner approved on Common Local`,
    html: wrap(`
<h2 style="${font}color:#1A3A5C">You're approved</h2>
<p>${hi}</p>
<p>Your claim for <strong>${listing}</strong> is approved. Your listing now shows the ◎ Owner approved halo${
      p.tierName
        ? ` and the <strong>${escapeHtml(p.tierName)}</strong> tier`
        : ""
    }, and it sits higher in search.</p>
<p>Check your details are right, and add a description, opening hours and links:</p>
${button(p.manageUrl, "Manage your listing")}
${p.listingUrl ? `<p><a href="${p.listingUrl}" style="color:#1A3A5C">See your listing</a></p>` : ""}`),
  };
}

export function claimRejectedEmail(p: {
  name: string | null;
  listingName: string;
  note: string | null;
}) {
  const hi = p.name ? `Hi ${escapeHtml(p.name)},` : "Hi,";
  return {
    subject: `About your claim for ${p.listingName}`,
    html: wrap(`
<h2 style="${font}color:#1A3A5C">We couldn't approve your claim</h2>
<p>${hi}</p>
<p>We weren't able to confirm your claim for <strong>${escapeHtml(p.listingName)}</strong> this time.</p>
${p.note ? `<p><strong>Why:</strong> ${escapeHtml(p.note)}</p>` : ""}
<p>If you do own or manage this business, reply to this email and we'll sort it out with you.</p>`),
  };
}
