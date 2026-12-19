(() => {
  const post = (data) => api("follow", data);
  const notice = $("#notice");
  window.checkInbox = async () => {
    if ($("main").hidden || document.hidden) return;
    try {
      const { n } = await api("unread");
      notice.textContent = "Seguimiento · " + n + " avisos";
      notice.hidden = !Number(n);
    } catch {
      notice.hidden = true;
    }
  };
  setInterval(window.checkInbox, 90000);
  const add = (tag, text) => {
    const n = el(tag, text);
    panel.append(n);
    return n;
  };
  const act = (t, fn) => {
    const b = button(t, async () => {
      b.disabled = true;
      try {
        await fn();
      } finally {
        b.disabled = false;
      }
    });
    panel.append(b);
  };
  function open(title) {
    panel.className = "growth";
    panel.replaceChildren();
    add("h3", title);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function field(text) {
    const n = add("textarea", "");
    n.placeholder = text;
    n.maxLength = 2000;
    return n;
  }
  function pick(items) {
    const s = add("select", "");
    items.forEach((i) => s.append(new Option(i, i)));
    return s;
  }
  function back() {
    act("← Seguimiento", () => show());
  }
  async function show() {
    const s = await api("follow");
    open("Seguimiento");
    const dl = add("a", "Exportar mis datos privados · JSON");
    dl.href = "/api/export";
    dl.download = "Shadow.json";
    const current = s.stats[0];
    add("p", "Estrategia · " + current.style + " · v" + current.id);
    act("Comparar y cambiar estrategias", () => strategies(s));
    act("Avisos y silencio", () => policy(s));
    if (current.alert)
      add(
        "p",
        "Más del 60 % de los resultados concluyentes fueron negativos. Revisa esta versión.",
      );
    if (s.inbox.some((x) => !x.seen))
      act("Marcar avisos como leídos", async () => {
        await post({ op: "seen" });
        await window.checkInbox();
        show();
      });
    for (const x of s.inbox.slice(0, 10)) {
      add("p", x.slot + " · " + x.message);
      for (const item of x.sources || []) {
        const a = add("a", item.title);
        a.href = item.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        add("p", item.excerpt.slice(0, 225));
      }
    }
    add("h3", "Compromisos");
    if (!s.commitments.length)
      add("p", "Guarda una acción en Mi decisión para revisarla aquí.");
    for (const c of s.commitments) {
      add("p", c.note);
      if (c.outcome) add("p", c.outcome);
      else
        act("Anotar resultado", () => {
          open("Resultado");
          add("p", c.note);
          const n = field("¿Qué pasó?");
          act("Guardar", async () => {
            if (!n.value.trim()) return n.focus();
            await post({ op: "commit", id: c.id, note: n.value });
            show();
          });
          back();
        });
    }
    add("h3", "Consejos");
    add(
      "p",
      "Shadow registra recomendaciones concretas para revisar contigo. Al borrar el hilo se borran sus evaluaciones.",
    );
    for (const r of s.reviews)
      act((r.result || "Pendiente") + " · " + r.plan.advice.slice(0, 86), () =>
        detail(r),
      );
  }
  function detail(r) {
    open("Evaluar consejo");
    back();
    add("p", r.plan.advice);
    if (typeof r.plan.confidence === "string")
      add("p", "Confianza estimada por el modelo · " + r.plan.confidence);
    if (r.plan.assumption) add("p", "Supuesto · " + r.plan.assumption);
    add("p", "Expectativa · " + r.plan.expected);
    add(
      "p",
      "Versión " +
        r.version +
        " · Revisar el " +
        new Date(r.plan.due).toLocaleDateString("es-PR", {
          timeZone: "America/Puerto_Rico",
        }),
    );
    if (r.audit) {
      add("p", r.result + " · " + r.outcome);
      add("h3", "Revisión de Shadow");
      if (r.audit.reviewModel)
        add("p", "Modelo revisor · " + r.audit.reviewModel);
      add("p", r.audit.discrepancy);
      add("p", r.audit.lesson);
      add("p", r.audit.experiment);
    } else {
      const result = pick(["incierto", "útil", "falló", "no ejecutado"]),
        n = field("¿Qué hiciste y qué ocurrió?");
      act("Contrastar y aprender", async () => {
        if (!n.value.trim()) return n.focus();
        const p = add("p", "Contrastando el resultado…");
        try {
          await post({
            op: "resolve",
            id: r.turn_id,
            note: n.value,
            result: result.value,
          });
          await window.evaluateTurn(r.turn_id);
        } catch {
          p.textContent =
            "No se pudo completar la revisión. Puedes reintentar.";
        }
      });
    }
    act("Eliminar seguimiento", async () => {
      if (confirm("¿Borrar esta evaluación y su aprendizaje?")) {
        await post({ op: "forget", id: r.turn_id });
        show();
      }
    });
  }
  window.evaluateTurn = async (id, reply) => {
    const r = (await api("follow")).reviews.find(
      (x) => String(x.turn_id) === String(id),
    );
    if (r) return detail(r);
    open("Seguir este consejo");
    add("p", reply);
    const n = field("¿Qué resultado esperas observar?");
    act("Guardar para revisar mañana", async () => {
      if (!n.value.trim()) return n.focus();
      await post({ op: "track", id, note: n.value });
      window.evaluateTurn(id, reply);
    });
  };
  function strategies(s) {
    open("Estrategias");
    back();
    add(
      "p",
      "Cada nueva versión comienza con su propio historial. Restaurar recupera el estilo y permite usar hasta cuatro lecciones recientes de esa versión y la nueva. Los casos inciertos y sin ejecución se cuentan aparte.",
    );
    for (const v of s.stats) {
      add("h3", "v" + v.id + " · " + v.style);
      add(
        "p",
        v.reason +
          " · Útiles " +
          v.good +
          " · Fallos " +
          v.bad +
          " · Otros " +
          v.unknown,
      );
      if (v !== s.stats[0])
        act("Restaurar v" + v.id, async () => {
          if (confirm("¿Recuperar este estilo como versión nueva?")) {
            await post({
              op: "restore",
              id: v.id,
              note: "Restaurada desde v" + v.id,
            });
            show();
          }
        });
    }
    const style = pick(Object.keys(s.styles)),
      p = add("p", "");
    style.onchange = () => (p.textContent = s.styles[style.value]);
    style.onchange();
    const note = field("¿Qué quieres comprobar al cambiar de estrategia?");
    act("Activar nueva versión", async () => {
      if (!note.value.trim()) return note.focus();
      await post({ op: "style", style: style.value, note: note.value });
      show();
    });
  }
  function policy(s) {
    open("Avisos internos");
    back();
    const p = s.policy;
    add(
      "p",
      (p.enabled ? "Activados" : "Desactivados") +
        (p.muted && Date.parse(p.muted) > Date.now()
          ? " · Silencio hasta " + new Date(p.muted).toLocaleString()
          : ""),
    );
    add(
      "p",
      "Dentro de Shadow, de 7:00 a 10:30 y de 20:30 a 23:30 en Puerto Rico. Se respetan 90 minutos de actividad reciente y 10 horas entre avisos. Sin correo ni notificaciones externas.",
    );
    for (const [label, hours, enabled] of [
      ["Activar avisos", 0, true],
      ["Silenciar 24 horas", 24, true],
      ["Silenciar una semana", 168, true],
      ["Desactivar", 0, false],
    ])
      act(label, async () => {
        await post({ op: "policy", hours, enabled });
        policy(await api("follow"));
      });
    for (const x of s.cadence) add("p", x.slot + " · " + x.reason);
  }
  notice.onclick = $("#reviews").onclick = show;
})();
