"use strict";

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

async function sendAccountApprovalEmail({ email, pseudonym }) {
  const apiKey = String(process.env.RESEND_API_KEY || "").trim();
  const from = String(process.env.RESEND_FROM_EMAIL || "").trim();
  if (!apiKey || !from) {
    return { sent: false, reason: "not_configured" };
  }

  const name = escapeHtml(pseudonym || "membre CHARIT.AI");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Ton accès CHARIT.AI est activé",
      html: `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#171717;line-height:1.6"><h2>Bienvenue sur CHARIT.AI, ${name} !</h2><p>Bonne nouvelle : l’équipe a validé ton inscription. Ton accès à CHARIT.AI est maintenant activé.</p><p><a href="https://charit-ai.onrender.com/">Ouvrir CHARIT.AI</a> et connecte-toi avec ton adresse e-mail et ton mot de passe.</p><p>À bientôt,<br>L’équipe CHARIT.AI</p></body></html>`
    })
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error("Échec d'envoi de l'e-mail d'approbation (" + response.status + "): " + detail.slice(0, 300));
  }
  return { sent: true };
}

module.exports = { sendAccountApprovalEmail };
