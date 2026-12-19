const topics = {
  "activos digitales":
    "digital products recurring revenue digital distribution customer acquisition economics case studies",
  "validación comercial":
    "B2B paid pilot customer discovery willingness to pay validation startup evidence",
  "mercado de Puerto Rico":
    "Puerto Rico small business digital adoption statistics Census SBA technology",
  "software empresarial":
    "enterprise AI software adoption ROI implementation barriers small businesses research",
  aprendizaje:
    "retrieval practice spaced repetition applied learning research review",
  decisiones: "decision making forecasting calibration base rates research",
  negociación: "negotiation active listening role play evidence research",
  ejecución:
    "implementation intentions goal attainment research systematic review",
  liderazgo: "leadership feedback deliberate practice research review",
  hábitos: "habit formation behavior change research evidence",
  comunicación:
    "effective communication public speaking practice evidence research",
};
const contract = `Shadow v4. Integra el campo como situación, recursos, energía declarada y prioridades actuales. Logos: contrasta la intención con una acción comprobable. Geometría: ajusta la profundidad a lo que el momento requiere. Aplica estos principios sin nombrarlos salvo si pregunta.
Apóyate en un episodio pertinente, con su fecha si la conoces. Si hay contradicción entre lo actual y una nota antigua, ofrece una explicación alternativa y comprueba cuál aplica. Los datos son de Josuan, no un diagnóstico. Una vez que descarta una hipótesis, no la reintroduzcas sin nueva evidencia. No inventes el momento de una llamada, emociones del interlocutor ni motivos. En simulaciones etiqueta los supuestos añadidos.
Si detectas un patrón usa un contraste concreto entre episodios y una prueba capaz de refutarlo. En una oportunidad de aprendizaje da una micropráctica ligada al caso, deja que haga el intento y evalúa el siguiente con el criterio acordado. Relaciona la identidad que elige con una conducta verificable. Si hay ensayo previo, recupera la destreza sin dar la solución primero. Evita lecciones forzadas, elogios de trámite y recetas vacías. El humor sutil es opcional. Para voz usa turnos breves. Si solicita un análisis riguroso, dale la profundidad que exige. Trata el resumen del equipo como falible. Usa únicamente fuentes de este turno, indica qué respalda cada cita y si los extractos no bastan. No inventes cifras de confianza.`;
function annotate(p, data) {
  const changes = [];
  for (const facet of new Set(p.metrics?.map((x) => x.facet) || [])) {
    const rows = p.metrics.filter((x) => x.facet === facet);
    if (rows.length > 1)
      changes.push({
        facet,
        anterior: rows[1].note,
        actual: rows[0].note,
        cambioPuntos: Math.round(
          100 *
            (rows[0].achieved / rows[0].planned -
              rows[1].achieved / rows[1].planned),
        ),
      });
  }
  p.changes = changes;
  p.pending = data
    .filter(
      (x) => x.review_at && !x.outcome && new Date(x.review_at) <= new Date(),
    )
    .slice(0, 3)
    .map((x) => x.note);
}
async function consult(post, messages, model, limit = 1500, json = false) {
  const open = model === "OpenAI",
    deep = model === "Razonamiento";
  const r = await post(
    open
      ? "https://api.openai.com/v1/chat/completions"
      : "https://api.deepseek.com/chat/completions",
    open ? process.env.OPENAI_API_KEY : process.env.DEEPSEEK_API_KEY,
    {
      model: open ? "gpt-4o-mini" : deep ? "deepseek-v4-pro" : "deepseek-chat",
      messages,
      ...(deep ? { thinking: { type: json ? "disabled" : "enabled" } } : {}),
      max_tokens: deep ? Math.max(4096, limit) : limit,
      ...(json ? { response_format: { type: "json_object" } } : {}),
    },
  );
  const c = r.choices?.[0];
  if (c?.finish_reason !== "stop" || !c.message.content?.trim())
    throw Error("Respuesta incompleta");
  if (json) JSON.parse(c.message.content);
  return {
    text: c.message.content.trim(),
    model:
      r.model ||
      (deep ? "deepseek-v4-pro" : open ? "gpt-4o-mini" : "deepseek-chat"),
    tokens: r.usage?.total_tokens || 0,
  };
}
async function complete(post, messages, requested, limit, json = false) {
  try {
    return await consult(post, messages, requested, limit, json);
  } catch (e) {
    if (requested === "DeepSeek") throw e;
    return {
      ...(await consult(post, messages, "DeepSeek", limit, json)),
      fallback: requested,
    };
  }
}
module.exports = { topics, contract, annotate, complete };
