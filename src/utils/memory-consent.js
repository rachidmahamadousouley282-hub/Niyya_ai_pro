function extractExplicitMemoryRequest(message) {
    if (typeof message !== "string") return null;
    const match = message.trim().match(/^(?:s['’]il te plaît[, ]*)?(?:souviens-toi que|souviens-toi de|n['’]oublie pas que|garde en mémoire que|remember that|remember this)\s+([\s\S]{8,500})$/i);
    if (!match) return null;
    const content = match[1].trim().replace(/[.!?]+$/, "");
    if (content.length < 8) return null;
    const sensitive = /(mot de passe|password|passcode|code secret|carte bancaire|credit card|bank account|numéro de carte|adresse exacte|adresse personnelle|exact home address|home address|street address|diagnostic|medical record|medical history|dossier médical|médicament|medication|religion|politique|politics|orientation sexuelle|sexual orientation|vie sexuelle|numéro de téléphone|phone number|téléphone personnel|date de naissance|date of birth|passport number|national id|mon âge|my age|j['’]ai \d+ ans)/i;
    if (sensitive.test(content)) return null;
    const memoryType = /^(j'aime|je préfère|je n'aime pas|i like|i prefer)\b/i.test(content) ? "preference" : "fact";
    return { content: content.slice(0, 500), memoryType };
}

module.exports = { extractExplicitMemoryRequest };
