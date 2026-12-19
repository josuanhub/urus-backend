let sessionMode = "auto",
  sessionFacet = "";
const labels = {
  calibration: "Calibración",
  identity: "Identidad",
  train: "Entrenamiento",
  simulate: "Simular decisión",
  blind: "Puntos ciegos",
};
function resetMode() {
  sessionMode = "auto";
  sessionFacet = "";
  $("#sessionMode").hidden = true;
}
$("#sessionMode").onclick = resetMode;
function launch(mode, facet, prompt) {
  dialog.close();
  fresh();
  sessionMode = mode;
  sessionFacet = facet;
  screenView("chat");
  $("#sessionMode").hidden = mode === "auto";
  $("#sessionMode").textContent = labels[mode] + " · Volver a libre ×";
  $("#msg").value = prompt;
  if (prompt) $("#compose").requestSubmit();
  else $("#msg").focus();
}
function addTrace(log, t) {
  const d = el("details", "");
  d.append(el("summary", "Ver participación · " + t.model));
  for (const x of t.trace)
    d.append(
      el(
        "div",
        x.agent +
          (x.ok ? " ✓" : " · sin respuesta") +
          (x.ms ? " · " + (x.ms / 1000).toFixed(1) + " s" : ""),
      ),
    );
  if (t.usage?.length)
    d.append(
      el(
        "p",
        t.usage.length +
          " llamadas registradas · " +
          t.usage.reduce((s, v) => s + v.tokens, 0) +
          " tokens parciales" +
          (t.usage.some((x) => x.fallback)
            ? " · Se usó un modelo alternativo"
            : ""),
      ),
    );
  log.append(d);
  if (
    labels[t.mode] &&
    t.mode !== "calibration" &&
    !(t.practice && t.mode === "train")
  )
    log.append(
      button(
        t.mode === "train"
          ? "Guardar reto"
          : t.mode === "simulate"
            ? "Registrar predicción"
            : "Registrar en Evolución",
        () => growth(t.mode, t.reply),
      ),
    );
}
function input(title, type = "text") {
  const wrap = el("label", title),
    field = el(type === "text" ? "textarea" : "input", "");
  if (type !== "text") field.type = type;
  field.required = true;
  field.maxLength = 2400;
  wrap.append(field);
  panel.append(wrap);
  return field;
}
function select(items) {
  const s = el("select", "");
  items.forEach((x) => s.append(el("option", x)));
  panel.append(s);
  return s;
}
async function growth(tab = "home", draft = "") {
  if (busy) return;
  const s = await api("growth");
  panel.replaceChildren();
  panel.className = "growth";
  if (tab !== "home") panel.append(button("← Evolución", () => growth()));
  const add = (tag, t) => panel.append(el(tag, t));
  const title = (t) => add("h3", t),
    info = (t) => add("p", t);
  const action = (t, fn) => panel.append(button(t, fn));
  const records = (k) => s.records.filter((r) => r.kind === k);
  const facets = Object.keys(s.metrics);
  const remove = (type, id) =>
    action("Eliminar", async () => {
      if (
        confirm("¿Eliminar este registro? Las conversaciones se conservan.")
      ) {
        await api("growth/" + type + "/" + id, {}, "DELETE");
        growth(tab);
      }
    });
  function save(t, fn) {
    const b = button(t, async () => {
      for (const field of panel.querySelectorAll("label textarea,label input"))
        if (!field.reportValidity()) return;
      b.disabled = true;
      try {
        await api("growth", fn());
        await growth(tab);
        panel.prepend(el("p", "Guardado en Evolución."));
      } finally {
        b.disabled = false;
      }
    });
    b.className = "accent";
    panel.append(b);
  }
  if (tab === "home") {
    title("Mi evolución");
    info(
      "Solo se registra lo que confirmas. Shadow usa estos datos para personalizar las conversaciones.",
    );
    action("Calibración · " + records("calibration").length + " / 7", () =>
      growth("calibration"),
    );
    action("Mi identidad", () => growth("identity"));
    action("Entrenar una habilidad", () => growth("train"));
    action("Laboratorio de decisiones", () => growth("simulate"));
    action("Explorar puntos ciegos", () => growth("blind"));
    title("Mis diez dimensiones");
    info(
      "Resultados que declaraste frente a oportunidades o metas. Elige una dimensión para registrar evidencia.",
    );
    for (const f of facets) {
      const list = records("metric").filter((x) => x.facet === f);
      const item = button(f, () => growth("metric:" + f));
      const r = list[0],
        prev = list[1];
      item.className = "dimension";
      item.append(
        el(
          "small",
          r
            ? r.achieved +
                " / " +
                r.planned +
                " · " +
                (prev
                  ? r.achieved / r.planned > prev.achieved / prev.planned
                    ? "↑"
                    : r.achieved / r.planned < prev.achieved / prev.planned
                      ? "↓"
                      : "="
                  : "Base")
            : "Sin datos",
        ),
      );
      if (r) {
        const bar = el("progress", "");
        bar.max = r.planned;
        bar.value = r.achieved;
        item.append(bar);
      }
      panel.append(item);
    }
  } else if (tab.startsWith("metric:")) {
    const f = tab.slice(7);
    title(f);
    info(
      s.metrics[f] +
        ". Usa períodos comparables. La flecha compara las dos últimas proporciones.",
    );
    const a = input("Resultado", "number"),
      p = input("Total previsto o posible", "number"),
      n = input("Evidencia, período, esfuerzo y retorno");
    const effort = input("Minutos invertidos (opcional)", "number");
    effort.required = false;
    effort.min = 0;
    a.min = 0;
    p.min = 1;
    save("Registrar medición", () => ({
      kind: "metric",
      facet: f,
      note: n.value,
      achieved: +a.value,
      effort: effort.value ? Number(effort.value) : null,
      planned: +p.value,
    }));
    const list = records("metric").filter((r) => r.facet === f);
    info(
      list.length +
        " registros · Evidencia autoinformada. " +
        (list.length < 3
          ? "Aún hay pocos datos para inferir una tendencia."
          : "La comparación es descriptiva. Los periodos y la evidencia son tuyos."),
    );
    for (const x of list) {
      info(x.local_day + " · " + x.achieved + "/" + x.planned + " · " + x.note);
      remove("record", x.id);
    }
  } else if (tab === "calibration") {
    title(s.next || "Semana completada");
    if (s.done)
      info(
        "Ya registraste tu reflexión de hoy. El día cambia a medianoche en Puerto Rico.",
      );
    if (!s.done && s.next) {
      action("Conversar con Shadow", () =>
        launch(
          tab,
          "",
          "Comencemos la calibración de hoy sobre " +
            s.next +
            ". Hazme una sola pregunta basada en lo que ya sabes.",
        ),
      );
      const n = input("Lo que quiero conservar de hoy");
      if (draft?.day === s.next) n.value = draft.note;
      save("Confirmar día " + (records(tab).length + 1), () => ({
        kind: tab,
        facet: s.next,
        note: n.value,
      }));
    }
    for (const x of records(tab)) {
      title(x.facet);
      info(x.local_day + " · " + x.note);
      remove("record", x.id);
    }
  } else if (tab === "identity") {
    title("Mi identidad");
    action("Explorar mi identidad", () =>
      launch(
        tab,
        "",
        "Ayúdame a elegir un rasgo que quiera demostrar esta semana.",
      ),
    );
    const f = select(s.facets),
      n = input("Mi descripción y un ejemplo concreto");
    save("Guardar perspectiva", () => ({
      kind: tab,
      facet: f.value,
      note: n.value,
    }));
    for (const facet of s.facets) {
      title(facet);
      const list = records(tab).filter((x) => x.facet === facet);
      if (!list.length) info("Por explorar");
      for (const x of list) {
        info(x.local_day + " · " + x.note);
        remove("record", x.id);
      }
    }
  } else {
    const train = tab === "train",
      blind = tab === "blind";
    title(
      blind
        ? "Puntos ciegos"
        : train
          ? "Entrenamiento"
          : "Laboratorio de decisiones",
    );
    const f = select(facets);
    f.value = draft?.facet || sessionFacet || facets[0];
    if (train) {
      const level = el("p", "");
      panel.append(level);
      f.onchange = () =>
        (level.textContent =
          "Dificultad " +
          s.levels[f.value] +
          " de 5 · Sube al completar un reto y baja si necesitas repetirlo.");
      f.onchange();
      action("Empezar práctica", () =>
        launch(
          tab,
          f.value,
          "Entréname en " +
            f.value +
            ". Dame un reto concreto adaptado a mi último resultado.",
        ),
      );
    } else {
      const text = el("textarea", "");
      text.placeholder = blind
        ? "Describe una situación que se repite"
        : "¿Qué opciones estás considerando?";
      panel.append(text);
      action(labels[tab], () => {
        if (text.value.trim()) launch(tab, f.value, text.value);
        else text.focus();
      });
    }
    title(train ? "Guardar reto" : "Hipótesis contrastable");
    const note = input(train ? "Reto" : "Qué espero que ocurra");
    note.value = (draft?.note || String(draft)).slice(0, 2400);
    const criterion = input(train ? "Criterio observable" : "Cómo comprobarlo");
    criterion.value = draft?.criterion || "";
    let probability, level;
    if (!train) {
      info("Nivel de aprendizaje");
      level = select([
        "1 · Comprensión personal",
        "2 · Método de práctica",
        "3 · Estrategia de Shadow",
      ]);
      probability = input(
        "Probabilidad estimada del evento (1–99 %, opcional)",
        "number",
      );
      probability.required = false;
      probability.min = 1;
      probability.max = 99;
    }
    const date = train ? null : input("Plazo en Puerto Rico", "datetime-local");
    save(train ? "Guardar reto" : "Guardar predicción", () => ({
      kind: train ? "train" : "prediction",
      facet: f.value,
      note: note.value,
      criterion: criterion.value,
      level: level ? parseInt(level.value) : 1,
      probability: probability?.value ? Number(probability.value) : null,
      until: date?.value ? date.value + ":00-04:00" : null,
    }));
    const verdicts = train
      ? { completed: "Cumplido", dismissed: "Necesito repetir" }
      : {
          verified: "Confirmada",
          falsified: "Refutada",
          inconclusive: "Sin conclusión",
        };
    for (const x of train ? s.training : s.predictions) {
      title(train ? x.identity_facet + " · Nivel " + x.difficulty : x.domain);
      info(train ? x.challenge_prompt : x.hypothesis_text);
      info(
        train
          ? x.observable_criterion
          : x.basis_evidence[0] +
              " · " +
              new Date(x.target_window_end).toLocaleString("es-PR", {
                timeZone: "America/Puerto_Rico",
              }),
      );
      if (["open", "assigned"].includes(x.status)) {
        const n = el("textarea", "");
        n.placeholder = "Resultado observado y evidencia";
        n.maxLength = 1500;
        panel.append(n);
        for (const [status, label] of Object.entries(verdicts))
          action(label, async () => {
            if (!n.value.trim()) {
              n.focus();
              return;
            }
            await api("growth/close", {
              id: x.drill_id || x.prediction_id,
              status,
              note: n.value,
            });
            growth(tab);
          });
      } else
        info(
          verdicts[x.status] + " · " + (x.user_evidence || x.observed_outcome),
        );
      remove(train ? "train" : "prediction", x.id);
    }
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
$("#growth").onclick = () => growth();
