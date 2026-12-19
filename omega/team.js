const roles = {
  Fundador:
    "Evalúa proyectos como una cartera de activos. Compara demanda demostrada, acceso a clientes, tiempo al primer cobro, coste real, potencial de reutilización y dependencia. Elige una prioridad, una renuncia y un experimento que pueda refutar la apuesta. Usa solo datos disponibles.",
  Análisis:
    "Identifica una hipótesis de comportamiento con un contraejemplo y pregunta para contrastarla. Evita etiquetas clínicas.",
  Estrategia:
    "Examina asimetrías de poder, incentivos ocultos como hipótesis, dilemas éticos y posibles contrajugadas. Compara alternativas, coste de oportunidad, reversibilidad y consecuencias indirectas.",
  Entrenamiento:
    "Diseña un ejercicio para la habilidad y dificultad indicada. Usa evidencia previa, alterna recuperación activa, debate y simulación. Define transferencia a una situación real.",
  Identidad:
    "Contrasta pasado, presente, aspiración y conducta demostrada. Propón una conducta elegida por la persona.",
  Investigación:
    "Contrasta las fuentes numeradas y su pertinencia. Sin ellas identifica evidencia faltante, nunca inventes una consulta.",
  Crítica:
    "Busca el supuesto más débil y la mejor objeción honesta, sin contradecir por deporte.",
  Realidad:
    "Distingue intención, acción y resultado. Contrasta esfuerzo y retorno con evidencia comprobable.",
  Metacognición:
    "Audita los consejos anteriores y su incertidumbre. No atribuyas causalidad sin evidencia.",
  Memoria:
    "Recupera solo antecedentes pertinentes. Detecta datos obsoletos y discrepancias, sin modificar recuerdos.",
};
const presets = {
  calibration: ["Análisis", "Memoria"],
  identity: ["Identidad", "Realidad"],
  train: ["Entrenamiento", "Realidad"],
  simulate: ["Estrategia", "Crítica", "Realidad"],
  blind: ["Análisis", "Crítica"],
};
const goals = {
  calibration:
    "Conversa sobre el día indicado y adapta una pregunta a la historia ya conocida. No repitas preguntas. En síntesis integra la semana y prioridades. Deja al usuario confirmar su aprendizaje en Evolución. Si ya registró hoy, respeta la pausa.",
  identity:
    "Explora la distancia entre identidad elegida y demostrada. Propón un experimento verificable.",
  train:
    "Entrena la dimensión indicada. Usa el nivel de 1 a 5 y resultados anteriores. Si responde al reto, da feedback específico. De lo contrario plantea un solo reto práctico y criterio observable. Espera su intento.",
  simulate:
    "Simula dos cursos de acción y el de esperar. Expón supuestos, consecuencias inmediatas y posteriores, energía o tiempo frente a retorno y una prueba pequeña. Termina con una predicción falsable con plazo y criterio, sin inventar probabilidades.",
  blind:
    "Ofrece un posible punto ciego como hipótesis, una explicación alternativa y una prueba que pueda refutarlo.",
};
async function coordinate(call, data) {
  const { profile: p, solicitud, fuentes } = data;
  const trace = [];
  async function run(agent, task, input, json = false) {
    const start = Date.now();
    try {
      const text = await call(task, input, json);
      const result = json ? JSON.parse(text) : text;
      trace.push({ agent, ms: Date.now() - start, ok: true });
      return result;
    } catch {
      trace.push({ agent, ms: Date.now() - start, ok: false });
      return null;
    }
  }
  let mode = p.mode;
  const mentor = require("./mentor");
  const plan =
    mode === "auto" || mode === "calibration" || data.topics?.length
      ? await mentor.route(run, data)
      : { extra: [] };
  if (mode === "auto" || (mode === "calibration" && data.history.length))
    mode = plan.mode;
  if (solicitud?.startsWith("Como fundador, ¿qué ruta me conviene hoy?"))
    plan.founder = true;
  if (plan.founder && !p.orientation) {
    mode = "simulate";
    plan.deep = true;
  }
  if (p.orientation) mode = "direct";
  if (plan.cycle) {
    plan.extra.unshift("Entrenamiento");
    data.practica = plan.cycle;
    if (mode === "direct") mode = "train";
  }
  data.focus = plan.focus;
  if (!fuentes.length && data.topics?.includes(plan.research) && data.search) {
    try {
      fuentes.push(...(await data.search(plan.research)));
      trace.push({ agent: "Web · " + plan.research, ok: fuentes.length > 0 });
    } catch {
      trace.push({ agent: "Web", ok: false });
    }
  }
  if (plan.practice && mode !== "calibration" && mode !== "direct")
    plan.extra.unshift("Entrenamiento");
  if (!["direct", "calibration"].includes(mode) && data.memory?.length)
    plan.extra.push("Memoria");

  const names = [
    ...new Set([
      ...(p.adaptation?.review && mode !== "direct" ? ["Metacognición"] : []),
      ...(plan.founder ? ["Fundador", "Estrategia", "Crítica"] : []),
      ...(fuentes.length ? ["Investigación"] : []),
      ...(presets[mode] ||
        (mode === "reflect" ? ["Memoria", "Metacognición"] : [])),
      ...(mode === "direct"
        ? []
        : plan.extra.filter((name) => Object.hasOwn(roles, name))),
    ]),
  ].slice(0, 4);
  const advice = {};
  await Promise.all(
    names.map(async (name) => {
      const note = await run(
        name,
        roles[name] +
          " Devuelve una recomendación breve con evidencia y límites, máximo 80 palabras.",
        data,
      );
      if (note) advice[name] = note;
    }),
  );
  if (Object.keys(advice).length >= 2) {
    const review = await run(
      "Revisión",
      'Compara los aportes. Señala un desacuerdo o un error material. JSON {"corregir":null,"observacion":"conclusión breve"}. Si hay error, corregir es la clave exacta de un solo especialista.',
      { solicitud, advice, hilo: data.history?.slice(-2), focus: plan.focus },
      true,
    );
    if (
      typeof review?.corregir === "string" &&
      Object.hasOwn(advice, review.corregir)
    ) {
      const name = review.corregir;
      const revision = await run(
        name + " · corrección",
        roles[name] +
          " Revisa tu propuesta a la luz de la objeción en 70 palabras.",
        { data, previo: advice[name], review },
      );
      if (revision) advice[name] = revision;
    }
    if (review?.observacion) advice.revision = review.observacion;
  }
  return {
    mode,
    milestone: plan.milestone,
    visual: plan.visual,
    deep: plan.deep,
    remember: plan.remember,
    cycle: plan.cycle,
    practice:
      !plan.cycle && !p.active && mode !== "calibration" ? plan.practice : null,
    trace,
    advice,
    focus: plan.focus,
    summary: mode === "calibration" && p.day && !p.done ? plan.summary : "",
    goal: p.orientation
      ? "La aplicación ya muestra el día, fase y estado de herramientas. Omite números de día y herramientas. Explica tu misión de entrenador proactivo. Distingue lo que sabes del hilo, las notas confirmadas, hipótesis y evidencia faltante. Explica cómo medirás identidad y resultados de consejos. Si hay práctica activa, retómala. Si no, inicia ahora un ensayo diagnóstico específico basado en su caso con criterio observable. Sin pedir permiso para comenzar."
      : plan.cycle
        ? "Da una breve devolución sobre el fallo, con una explicación alternativa. El servidor añadirá el ejercicio y su criterio, no los repitas ni hagas preguntas."
        : mode === "calibration" && !p.active
          ? mentor.dayGoal(p)
          : goals[mode] || "",
  };
}
module.exports = { coordinate, roles };
