const $ = (s) => document.querySelector(s),
  el = (tag, t) => {
    const n = document.createElement(tag);
    n.textContent = t;
    return n;
  };
let thread,
  busy = false;
async function api(path, data, method = data ? "POST" : "GET") {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (r.status === 401) {
    $("#login").hidden = false;
    $("main").hidden = true;
    throw Error("Acceso pendiente");
  }
  if (!r.ok)
    throw Error(
      r.status === 429
        ? "Demasiados intentos. Espera unos minutos."
        : "No se pudo completar la operación. Inténtalo nuevamente.",
    );
  return r.json();
}
function fresh() {
  thread = crypto.randomUUID();
  $("#log").innerHTML =
    '<div id="intro"><div class="orb">Ω</div><small>MS-Ω　 /　 SESIÓN PRIVADA</small><h1>¿Qué tienes en mente, Josuan?</h1><p>Podemos explorar una idea, practicar una conversación o analizar una decisión.</p></div>';
  $("#compose").reset();
  $("#status").textContent = "";
  $("#query").hidden = true;
}
async function start() {
  await api("state");
  $("#login").hidden = true;
  $("main").hidden = false;
  fresh();
}
start().catch(() => {});
$("#login").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("login", { password: $("#key").value });
    $("#key").value = "";
    await start();
  } catch {
    $("#error").textContent =
      "Revisa la clave o vuelve a intentarlo más tarde.";
  }
};
$("#exit").onclick = async () => {
  await api("logout", {});
  location.reload();
};
$("#fresh").onclick = () => {
  if (!busy) fresh();
};
$("#web").onclick = () => {
  let q = $("#query");
  q.hidden = !q.hidden;
  q.value = "";
  q.focus();
};
$("#file").onchange = () =>
  ($("#status").textContent = $("#file").files[0]?.name || "");
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
$("#voice").hidden = !Speech;
$("#voice").onclick = () => {
  const r = new Speech();
  r.lang = "es-PR";
  r.onresult = (e) => ($("#msg").value += e.results[0][0].transcript);
  r.onerror = () => ($("#status").textContent = "Dictado no disponible");
  r.start();
};
function render(t) {
  $("#intro")?.remove();
  let a = el("article", t.message);
  a.className = "me";
  const log = $("#log");
  log.append(a, el("small", "Ω   /   " + t.model), el("article", t.reply));
  t.sources.forEach((s, i) => {
    let l = el("a", "[" + (i + 1) + "] " + s.title);
    l.href = s.url;
    l.target = "_blank";
    l.rel = "noopener noreferrer";
    log.append(l);
  });
  log.scrollTop = log.scrollHeight;
}
$("#compose").onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  busy = true;
  $("#send").disabled = true;
  $("#status").textContent = "Consultando…";
  try {
    let f = $("#file").files[0];
    if (f && (f.size > 18000 || !/[.](txt|md|csv|json)$/i.test(f.name)))
      throw Error("Usa un archivo de texto de hasta 18 KB.");
    const out = await api("chat", {
      message: $("#msg").value,
      query: $("#query").value,
      model: $("#model").value,
      file: f ? await f.text() : "",
      thread,
    });
    render(out);
    $("#msg").value =
      $("#query").value =
      $("#file").value =
      $("#status").textContent =
        "";
    $("#query").hidden = true;
  } catch (err) {
    $("#status").textContent = err.message;
  } finally {
    busy = false;
    $("#send").disabled = false;
  }
};
const panel = $("#panel"),
  dialog = $("dialog"),
  button = (t, fn) => {
    let b = el("button", t);
    b.onclick = fn;
    return b;
  };
$("#close").onclick = () => dialog.close();
async function show(memory) {
  if (busy) return;
  const data = await api("state");
  panel.replaceChildren(el("h2", memory ? "Memoria" : "Conversaciones"));
  if (memory) {
    const kind = el("select", ""),
      note = el("textarea", "");
    let id;
    note.maxLength = 800;
    note.placeholder = "¿Qué quieres que recuerde?";
    data.types.forEach((t) => kind.append(el("option", t)));
    panel.append(
      el(
        "p",
        "Solo se guardan aquí las notas que eliges. El modelo recibe las 25 más recientes. Borrar una nota conserva los chats anteriores.",
      ),
      kind,
      note,
      button("Guardar", async () => {
        if (note.value.trim()) {
          await api("memory", { kind: kind.value, note: note.value, id });
          show(true);
        }
      }),
    );
    for (const m of data.memory)
      panel.append(
        el("article", m.kind + " · " + m.note),
        button("Editar", () => {
          id = m.id;
          kind.value = m.kind;
          note.value = m.note;
          note.focus();
        }),
        button("Eliminar", async () => {
          if (confirm("¿Eliminar este recuerdo?")) {
            await api("memory/" + m.id, {}, "DELETE");
            show(true);
          }
        }),
      );
  } else {
    if (!data.threads.length)
      panel.append(el("p", "Todavía no hay conversaciones."));
    for (const t of data.threads)
      panel.append(
        button(t.title, async () => {
          let rows = await api("thread/" + t.thread);
          fresh();
          thread = t.thread;
          rows.forEach((x) => render(x.body));
          dialog.close();
        }),
        button("Eliminar", async () => {
          if (confirm("¿Eliminar esta conversación?")) {
            await api("thread/" + t.thread, {}, "DELETE");
            if (thread === t.thread) fresh();
            show(false);
          }
        }),
        el("br", ""),
      );
  }
  if (!dialog.open) dialog.showModal();
}
$("#mem").onclick = () => show(true);
$("#past").onclick = () => show(false);
window.onunhandledrejection = (e) => alert(e.reason.message);
