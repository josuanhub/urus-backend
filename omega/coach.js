const { days, metrics } = require("./growth");
const table = "omega_a33.ms_omega_identity_drills";
const clean = (t) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[¿?¡!.,:]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^shadow /, "");
function stage(p) {
  const i = days.indexOf(p.day);
  return i < 0
    ? "Calibración completa."
    : (p.done
        ? "Hoy ya cerraste tu reflexión. Próxima sesión, día "
        : "Calibración, día ") +
        (i + 1) +
        " de 7. " +
        p.day +
        ".";
}
function propose(p, pick, message) {
  const evidence = pick?.evidence;
  if (
    p.orientation ||
    p.active ||
    !Object.hasOwn(metrics, pick?.facet) ||
    typeof evidence !== "string" ||
    evidence.trim().length < 10 ||
    !message.includes(evidence) ||
    !["challenge", "criterion"].every(
      (k) => typeof pick[k] === "string" && pick[k].trim().length >= 8,
    )
  )
    return null;
  if (
    /(?:solo escuch|solo quiero hablar|no (?:quiero|me entrenes|guardes|registres)|pausa|sin entrenamiento|no entren|no hagas|cancelar|secreto|password|clave|contrase|token|@|\d{7})/.test(
      clean(message + " " + pick.challenge + " " + pick.criterion),
    )
  )
    return null;
  return {
    facet: pick.facet,
    note: pick.challenge.trim().slice(0, 450),
    criterion: pick.criterion.trim().slice(0, 240),
    duration: [3, 5, 7].includes(pick.duration) ? pick.duration : 3,
    level: p.levels?.[pick.facet] || 1,
  };
}
async function enrich(q, p) {
  const [active] = await q(
    "SELECT *, (now() AT TIME ZONE 'America/Puerto_Rico')::date-(created_at AT TIME ZONE 'America/Puerto_Rico')::date+1 AS cycle_day FROM " +
      table +
      " WHERE user_id='owner' AND status='assigned' AND cycle_days IS NOT NULL LIMIT 1",
  );
  p.active = active || null;
  p.etapa = stage(p);
  const [policy] = await q(
    "SELECT enabled,muted FROM omega_a33.policy LIMIT 1",
  );
  p.avisosInternos = policy;
  p.webDisponible = !!process.env.TAVILY_API_KEY;
}
function intro(p) {
  const a = p.active;
  return [
    stage(p),
    p.baseline.length +
      " días confirmados y " +
      p.totalNotas +
      " notas o compromisos guardados.",
    a
      ? "Tu práctica de " +
        a.identity_facet +
        " dura " +
        a.cycle_days +
        " días. " +
        (a.cycle_day > a.cycle_days
          ? "Toca revisar el resultado."
          : "Vas por el día " + a.cycle_day + ".")
      : "Podemos entrenar desde hoy, incluso durante la calibración.",
  ].join(" ");
}
async function command(q, p, message, thread) {
  const t = clean(message);
  const result = (reply) => ({
    reply,
    sources: [],
    mode: "direct",
    model: "Estado registrado",
  });
  if (
    /^(en que dia estamos|en que fase estamos|mi avance|como voy|cual es mi avance|donde vamos)$/.test(
      t,
    )
  )
    return result(
      intro(p) +
        (p.active
          ? " " + p.active.challenge_prompt + " ¿Qué ocurrió al intentarlo?"
          : ""),
    );
  if (
    /^(confirmo el dia|confirma el dia|confirmo mi reflexion|confirma mi reflexion)$/.test(
      t,
    )
  ) {
    if (!p.day || p.done) return result(stage(p));
    const [last] = await q(
      "SELECT body->'reflection' AS r FROM omega_a33.turns WHERE thread=$1 AND (created AT TIME ZONE 'America/Puerto_Rico')::date=(now() AT TIME ZONE 'America/Puerto_Rico')::date ORDER BY id DESC LIMIT 1",
      [thread],
    );
    if (last?.r?.day !== p.day || !last.r.note?.trim())
      return result(
        "No hay una reflexión de hoy en la última respuesta para confirmar. " +
          stage(p) +
          " Cuéntame qué hiciste y qué ocurrió.",
      );
    const added = await q(
      "INSERT INTO omega_a33.progress(kind,facet,note) VALUES('calibration',$1,$2) ON CONFLICT DO NOTHING RETURNING id",
      [p.day, last.r.note],
    );
    return result(
      added.length
        ? "Día " +
            (days.indexOf(p.day) + 1) +
            " confirmado. " +
            (p.active
              ? "Continuamos con " + p.active.challenge_prompt
              : "Puedes seguir conversando hoy.")
        : "Ese día ya está registrado.",
    );
  }
  if (
    /(tu mision|quien eres|para que (fuiste creada|sirves))/.test(t) &&
    /(entren|aprendido|fase|dia estamos|como trabaja)/.test(t)
  ) {
    p.orientation = true;
    p.overview = [
      intro(p),
      p.entreHilos
        ? "Está activa la consulta entre conversaciones."
        : "La consulta entre conversaciones está desactivada.",
      p.webDisponible
        ? p.research
          ? "La investigación temática automática está habilitada."
          : "La búsqueda web está configurada. La investigación automática está apagada."
        : "No hay proveedor web configurado.",
      p.avisosInternos?.enabled
        ? "Los avisos son internos y respetan las horas de silencio."
        : "Los avisos internos están apagados.",
    ].join(" ");
    return null;
  }
  if (
    p.active &&
    /^(hola|buenas|continuemos|sigamos|retomemos|que toca hoy|vamos a entrenar)$/.test(
      t,
    )
  )
    return result(
      intro(p) +
        " " +
        p.active.challenge_prompt +
        " El criterio es " +
        p.active.observable_criterion +
        ". ¿Qué ocurrió en tu último intento?",
    );
  const m = message
    .trim()
    .match(
      /^(?:shadow[, ]+)?(complet[ée] la pr[áa]ctica|necesito repetir la pr[áa]ctica)[,:. ]+(.{8,1500})$/iu,
    );
  if (m) {
    if (!p.active) return result("No hay una práctica automática pendiente.");
    const ok = clean(m[1]).startsWith("complete");
    const rows = await q(
      "UPDATE " +
        table +
        " SET status=$1,user_evidence=$2,completed_at=now() WHERE drill_id=$3 AND status='assigned' RETURNING id",
      [ok ? "completed" : "dismissed", m[2], p.active.drill_id],
    );
    return result(
      rows.length
        ? "Registré tu resultado declarado para " +
            p.active.identity_facet +
            ". " +
            (ok
              ? "Ahora prueba la misma habilidad en un caso diferente."
              : "Vamos a reducir la dificultad. ¿En qué paso te atascaste?")
        : "Esta práctica ya se cerró.",
    );
  }
}
module.exports = { stage, propose, enrich, intro, command };
