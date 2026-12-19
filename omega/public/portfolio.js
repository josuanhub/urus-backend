async function portfolio() {
  if (busy) return;
  const [items, follow] = await Promise.all([api("portfolio"), api("follow")]);
  panel.className = "growth";
  panel.replaceChildren(el("h3", "Ruta del fundador"));
  const line = (t) => panel.append(el("p", t));
  line(
    "Entre chats · " +
      (localStorage.shadowAcross === "yes" ? "Activo" : "Apagado") +
      "   /   Investigación · " +
      (localStorage.autoWeb === "yes" ? "Activa" : "Apagada") +
      "   /   Avisos · " +
      (follow.policy.enabled ? "Activos" : "Apagados"),
  );
  line(
    "Cuenta en el chat qué hiciste y nombra el proyecto. Shadow puede guardar la frase como avance declarado. Registra cifras para comparar resultados. Eliminar una entrada conserva el chat.",
  );
  const ask = button("Preparar mi estrategia de hoy", () => {
    if (
      $("#msg").value ||
      $("#file").files.length ||
      $("#query").value ||
      sideText.value
    ) {
      alert("Termina tu borrador primero.");
      return;
    }
    dialog.close();
    resetMode();
    screenView("chat");
    $("#msg").value =
      "Como fundador, ¿qué ruta me conviene hoy? Compara mi cartera con la última medición, el tiempo hasta cobrar y los activos reutilizables. Recomienda una prioridad y qué pausar. Si faltan datos haz una propuesta provisional y una pregunta clave.";
    $("#compose").requestSubmit();
  });
  ask.className = "accent";
  panel.append(ask);
  const form = el("form", "");
  form.className = "assetForm";
  const fields = {};
  function field(name, label, type = "text", max = 70) {
    const l = el("label", label),
      f = el("input", "");
    f.type = type;
    f.required = true;
    f.name = name;
    fields[name] = f;
    if (type === "number") {
      f.min = name === "target" ? "0.000001" : "0";
      f.step = "any";
      f.max = "1000000000000";
    } else f.maxLength = max;
    l.append(f);
    form.append(l);
  }
  field("project", "Proyecto o activo");
  field(
    "metric",
    "Indicador y unidad, por ejemplo, pilotos pagados",
    "text",
    60,
  );
  field("amount", "Valor actual", "number");
  field("target", "Meta", "number");
  field("review", "Fecha de revisión", "date");
  field("evidence", "Qué pasó y cómo lo comprobaste", "text", 400);
  const save = el("button", "Guardar medición");
  save.className = "accent";
  form.append(save);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    save.disabled = true;
    try {
      await api("portfolio", {
        ...data,
        amount: Number(data.amount),
        target: Number(data.target),
      });
      await portfolio();
    } finally {
      save.disabled = false;
    }
  };
  const details = el("details", "");
  details.append(el("summary", "Registrar medición"), form);
  panel.append(details);
  if (!items.length)
    line(
      "Aún no hay resultados registrados. Puedes empezar con una demo mostrada, un activo publicado o dinero cobrado.",
    );
  const key = (x) =>
    JSON.stringify([x.project.toLowerCase(), x.metric?.toLowerCase()]);
  const seen = new Set();
  for (const [i, x] of items.entries()) {
    const card = el("article", "");
    card.className = "assetCard";
    panel.append(card);
    card.append(
      el("strong", x.project),
      el(
        "p",
        new Date(x.created).toLocaleDateString("es-PR", {
          timeZone: "America/Puerto_Rico",
        }) +
          " · " +
          x.evidence,
      ),
    );
    if (x.metric) {
      const prev = items.slice(i + 1).find((y) => key(y) === key(x)),
        delta = prev ? Number((x.amount - prev.amount).toFixed(6)) : null;
      const bar = el("progress", "");
      bar.max = Number(x.target);
      bar.value = Number(x.amount);
      card.append(
        el(
          "p",
          x.metric +
            " · " +
            x.amount +
            " de " +
            x.target +
            (prev
              ? " · cambio " + (delta > 0 ? "+" : "") + delta
              : " · primera medición"),
        ),
        bar,
        el(
          "p",
          (seen.has(key(x)) ? "Revisión anterior" : "Revisión") +
            " · " +
            x.review,
        ),
      );
      seen.add(key(x));
    }
    card.append(
      button("Actualizar", () => {
        form.reset();
        for (const k of ["project", "metric", "target"])
          fields[k].value = x[k] ?? "";
        details.open = true;
        fields[x.metric ? "amount" : "metric"].focus();
      }),
      button("Eliminar", async () => {
        if (confirm("¿Eliminar esta entrada de la cartera?")) {
          await api("portfolio/" + x.id, {}, "DELETE");
          await portfolio();
        }
      }),
    );
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
$("#portfolio").onclick = portfolio;
