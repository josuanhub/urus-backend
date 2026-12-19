(() => {
  function open(title) {
    panel.className = "growth";
    panel.replaceChildren(el("h3", title));
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function text(t) {
    panel.append(el("p", t));
  }
  function title(t) {
    panel.append(el("h3", t));
  }
  function action(t, fn) {
    panel.append(button(t, fn));
  }
  $("#research").onclick = async () => {
    const s = await api("follow");
    open("Investigación automática");
    text(
      "Cuando haga falta evidencia, Shadow podrá elegir una consulta pública predefinida sobre aprendizaje, decisiones, negociación, ejecución, liderazgo, hábitos, comunicación, activos digitales, validación comercial, software empresarial o el mercado de Puerto Rico. Tavily recibe solo esa consulta. Para otros temas puedes escribir tú la búsqueda desde Web.",
    );
    const on = localStorage.autoWeb === "yes";
    action(
      on ? "Desactivar en este dispositivo" : "Activar en este dispositivo",
      () => {
        localStorage.autoWeb = on ? "no" : "yes";
        dialog.close();
      },
    );
    title("Lectura semanal");
    text(
      "Opcional. Si activas los avisos internos, el domingo por la mañana Shadow consultará en Tavily un tema público y dejará enlaces en Seguimiento. Se aplican los períodos de silencio y el consumo del proveedor.",
    );
    const topic = select(["Desactivada", ...s.topics]);
    topic.value = s.policy.research_topic || "Desactivada";
    action("Guardar tema semanal", async () => {
      await api("follow", {
        op: "research",
        note: topic.value === "Desactivada" ? null : topic.value,
      });
      dialog.close();
    });
  };
  window.offerGrowth = (log, t) => {
    if (t.remember && !t.reflection)
      log.append(
        button("Revisar recuerdo", async () => {
          const s = await api("state");
          open("Posible recuerdo");
          text(
            "Fragmento de tu mensaje. Puedes corregirlo o cerrar sin guardar.",
          );
          const kind = select(s.types),
            note = input("Recuerdo");
          note.value = t.remember;
          note.maxLength = 800;
          action("Confirmar y guardar", async () => {
            if (!note.value.trim()) return;
            if (!s.memory.some((m) => m.note === note.value.trim()))
              await api("memory", {
                kind: kind.value,
                note: note.value.trim(),
              });
            dialog.close();
          });
          if (t.mode === "identity")
            action("Añadir a mi identidad", async () => {
              await growth("identity");
              panel.querySelector("textarea").value = note.value;
            });
        }),
      );
    if (t.practice?.note)
      log.append(
        button("Revisar práctica", () =>
          growth("train", { ...t.practice, facet: t.facet }),
        ),
      );
  };
  const pct = (n) => (n == null ? "sin datos" : Math.round(n * 100) + " %");
  async function balance(days = 7) {
    const r = await api("report/" + days);
    open("Balance personal");
    const windows = el("div", "");
    windows.className = "windows";
    for (const n of [1, 7, 30, 90, 365]) {
      const b = button(n + " d", () => balance(n));
      b.disabled = n === days;
      windows.append(b);
    }
    panel.append(windows);
    text(
      "Últimos " +
        days +
        " días · " +
        (r.summary || "Todavía no hay registros para este período."),
    );
    for (const x of r.changes) {
      title(x.facet);
      text(
        x.achieved +
          " de " +
          x.planned +
          " · " +
          x.count +
          " mediciones · " +
          (x.diff === null
            ? "Línea base"
            : x.diff + " puntos porcentuales desde el inicio"),
      );
      text(x.evidence + (x.effort != null ? " · " + x.effort + " min" : ""));
      if (x.flat)
        text(
          "Tres resultados iguales. Comprueba si los períodos y las metas son comparables antes de cambiar el método.",
        );
    }
    if (r.identity.length) title("Identidad y contexto");
    for (const x of r.identity) text(x.facet + " · " + x.note);
    if (r.practice.length) title("Prácticas");
    for (const [facet, status, note] of r.practice)
      text(
        facet +
          " · " +
          (status === "completed" ? "Completada" : "Repetir") +
          " · " +
          note,
      );
    if (r.commitments.length) title("Compromisos");
    for (const x of r.commitments)
      text(x.note + "\n" + (x.outcome || "Sin resultado registrado"));
    title("Predicciones");
    if (!r.calibration.length)
      text("Registra una hipótesis con plazo y criterio para contrastarla.");
    for (const g of r.calibration) {
      text(
        "Versión · nivel · área\n" +
          g.key +
          "\n" +
          g.correct +
          " confirmadas, " +
          g.wrong +
          " refutadas, " +
          g.open +
          " abiertas, " +
          g.expired +
          " vencidas y " +
          g.inconclusive +
          " inciertas.",
      );
      text("Confirmadas entre las resueltas · " + pct(g.rate));
      if (g.forecast)
        text(
          "Probabilidad media " +
            pct(g.confidence) +
            " · frecuencia observada " +
            pct(g.actual) +
            " · Brier " +
            g.brier.toFixed(3) +
            " (0 es mejor, " +
            g.forecast +
            " casos).",
        );
      if (g.correct + g.wrong < 5)
        text("Muestra pequeña. Evita sacar conclusiones todavía.");
    }
    title("Cómo te ayudó Shadow");
    for (const x of r.comparisons)
      text(
        "v" +
          x.id +
          " · " +
          x.good +
          " útiles, " +
          x.bad +
          " fallidos" +
          (x.good + x.bad >= 5 && x.bad / (x.good + x.bad) > 0.6
            ? " · Conviene revisar este estilo."
            : ""),
      );
    for (const x of r.lessons)
      text(x.lesson + "\nPróxima prueba · " + x.experiment);
    if (!r.lessons.length) text("No hay consejos evaluados en este período.");
    action("Analizar este balance con Shadow", () =>
      launch(
        "auto",
        "",
        "Contrasta mi progreso y tus recomendaciones en este balance. Identifica un patrón solo si lo respalda la evidencia, un límite y una prueba para el próximo período. Datos: " +
          JSON.stringify(r).slice(0, 4500),
      ),
    );
    action("Comparar estrategias", () => $("#reviews").click());
  }
  $("#balance").onclick = () => balance();
})();
