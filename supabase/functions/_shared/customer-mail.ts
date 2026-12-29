/** Email clients can strip styles. Every message also has a full plain-text part. */
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] ?? c));

export function customerMailHtml(logoUrl: string, title: string, reference: string, paragraphs: string[]) {
  if (!/^https:\/\//.test(logoUrl)) throw new Error("INVALID_LOGO_URL");
  return `<!doctype html><html lang="nl-BE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title></head>
<body style="margin:0;padding:0;background:#f0e9df;color:#172734;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffefa;text-align:left">
<tr><td bgcolor="#122633" style="padding:20px 24px 24px;color:#fcf9f4">
<img src="${escape(logoUrl)}" alt="DIMAC" width="72" height="72" style="display:block;border:0">
<h1 style="font:normal 32px/1.2 Georgia,serif;margin:14px 0 12px">${escape(title)}</h1>
<p style="margin:0;color:#ffab72;font:14px/1.5 Arial,sans-serif;overflow-wrap:anywhere">${escape(reference)}</p>
</td></tr>
<tr><td style="padding:24px 24px 8px;overflow-wrap:anywhere">
${paragraphs.map(p => `<p style="font:16px/1.55 Arial,sans-serif;margin:0 0 16px">${escape(p).replace(/\r?\n/g, "<br>")}</p>`).join("")}
</td></tr></table></td></tr></table></body></html>`;
}

export function contactConfirmation(name: string, title: string, id: string, logoUrl: string) {
  const reference = `Referentie: ${id}`;
  const paragraphs = [
    `Beste ${name},`,
    "Uw aanvraag bij DIMAC is geregistreerd.",
    "Dit is geen definitieve afspraak, overeenkomst of betalingsverplichting. Heeft u vragen? Antwoord op deze e-mail.",
    "Met vriendelijke groeten,\nTeam DIMAC\ninfo@dimac.be",
  ];
  return {
    text: [paragraphs[0], paragraphs[1], `${title}\n${reference}`, ...paragraphs.slice(2)].join("\n\n"),
    html: customerMailHtml(logoUrl, title, reference, paragraphs),
  };
}
