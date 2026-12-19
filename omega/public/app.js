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
const sideDrafts = new Map();
function switchDraft(id) {
  if (thread && $("#sideText").value)
    sideDrafts.set(thread, $("#sideText").value);
  else sideDrafts.delete(thread);
  thread = id;
  $("#sideText").value = sideDrafts.get(id) || "";
  sideControls();
}
function fresh() {
  showTranscript(false);
  $("#turns").replaceChildren();
  resetMode();
  currentTurn = null;
  latest = "";
  $("#figure").replaceChildren();
  refreshGuide();
  $("#chat h2").textContent = "Contrapunto";
  switchDraft(crypto.randomUUID());
  $("#log").replaceChildren();
  $("#listen").hidden = true;
  screenView("home");
  $("#decision").reset();
  $("#compose").reset();
  $("#status").textContent = "";
  $("#query").hidden = true;
}
async function start() {
  await api("state");
  $("#login").hidden = true;
  $("main").hidden = false;
  fresh();
  window.checkInbox?.();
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
  window.endVoice?.();
  await api("logout", {});
  location.reload();
};
$("#fresh").onclick = () => {
  if (!busy) fresh();
};
$("#web").onclick = () => {
  screenView("chat");
  let q = $("#query");
  q.hidden = !q.hidden;
  q.value = "";
  q.focus();
};
$("#file").onchange = () => {
  screenView("chat");
  $("#status").textContent = $("#file").files[0]?.name || "";
};
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
function render(t, spoken = false) {
  if (!spoken) screenView("chat");
  $("#listen").hidden = false;
  latest = t.reply;
  currentTurn = t;
  $("#chat h2").textContent =
    {
      calibration: "Calibración",
      train: "Entrenamiento",
      simulate: "Mi decisión",
      identity: "Identidad",
    }[t.mode] || "Contrapunto";
  let a = el("article", t.message);
  a.className = "me";
  const log = $("#log");
  const answer = el("article", "");
  t.reply
    .split(/(\*\*[^*]+\*\*)/g)
    .forEach((part, i) =>
      answer.append(
        i % 2 ? el("b", part.slice(2, -2)) : document.createTextNode(part),
      ),
    );
  log.append(a, answer);
  if (t.visual) log.append(drawMap(t.visual));
  const follow = nearEnd();
  $("#turns").append(
    el("small", "TÚ"),
    el("div", t.message),
    el("small", "SHADOW"),
    answer.cloneNode(true),
  );
  if (t.visual) {
    $("#turns").append(drawMap(t.visual));
    if (spoken) openMap(t.visual);
  }
  draft("");
  if (follow) bottomChat();
  else $("#bottomChat").hidden = false;
  window.offerGrowth?.(log, t);
  if (t.reflection)
    log.append(
      button("Revisar mi reflexión", () => growth("calibration", t.reflection)),
    );

  if (t.id && t.mode !== "calibration")
    log.append(
      button("Evaluar consejo", () => window.evaluateTurn(t.id, t.reply)),
    );
  addActions(log, t);
  t.sources.forEach((s, i) => {
    let l = el("a", "[" + (i + 1) + "] " + s.title);
    l.href = s.url;
    l.target = "_blank";
    l.rel = "noopener noreferrer";
    log.append(l);
  });
  log.scrollTop = log.scrollHeight;
  if (answer.offsetHeight > log.clientHeight * 0.7)
    log.scrollTop +=
      answer.getBoundingClientRect().top - log.getBoundingClientRect().top - 12;
}
const sideText = $("#sideText");
function sideControls(hint = "") {
  $("#sideSend").disabled = busy || !sideText.value.trim();
  sideText.style.height = "auto";
  sideText.style.height = Math.min(140, sideText.scrollHeight) + "px";
  $("#sideHint").textContent =
    hint ||
    (busy
      ? "Shadow está pensando…"
      : sideText.value && window.handsFree
        ? "Micrófono en pausa · envía o borra para continuar"
        : "");
}
sideText.oninput = () => {
  sideControls();
  window.syncTyping?.();
};
sideText.onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    if (!e.repeat && !$("#sideSend").disabled) $("#sideForm").requestSubmit();
  }
};
$("#sideForm").onsubmit = $("#compose").onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  const side = e.currentTarget.id === "sideForm",
    source = side ? sideText : $("#msg");
  const message = source.value;
  if (!message.trim()) return;
  if (side) {
    showTranscript(true);
    bottomChat();
  }
  window.endVoice?.();
  const spoken = !!window.handsFree;
  if (spoken || side) draft(message);
  busy = true;
  sideText.readOnly = side;
  sideControls();
  $("#msg").readOnly = true;
  $("#send").disabled = true;
  $("#status").textContent = $("#query").value
    ? "Buscando fuentes…"
    : $("#model").value === "Razonamiento"
      ? "Analizando a fondo…"
      : "Consultando…";
  try {
    let f = side ? null : $("#file").files[0];
    if (f && (f.size > 18000 || !/[.](txt|md|csv|json)$/i.test(f.name)))
      throw Error("Usa un archivo de texto de hasta 18 KB.");
    const out = await api("chat", {
      message,
      query: side ? "" : $("#query").value,
      model: $("#model").value,
      across: localStorage.shadowAcross === "yes",
      research: localStorage.autoWeb === "yes",
      file: f ? await f.text() : "",
      thread,
      mode: sessionMode,
      facet: sessionFacet,
    });
    render(out, spoken || side);
    refreshGuide();
    if (side) {
      sideText.value = "";
      sideDrafts.delete(thread);
      $("#status").textContent = "";
    } else
      $("#msg").value =
        $("#query").value =
        $("#file").value =
        $("#status").textContent =
          "";
    $("#query").hidden = true;
    if (
      !document.hidden &&
      !dialog.open &&
      (spoken ? window.handsFree : localStorage.readOut === "yes")
    )
      window.readShadow(out.reply);
  } catch (err) {
    window.leaveHands?.();
    draft("");
    $("#status").textContent = err.message;
  } finally {
    busy = false;
    sideText.readOnly = false;
    sideControls(
      side && sideText.value ? "No se envió. Tu borrador sigue aquí." : "",
    );
    $("#msg").readOnly = false;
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
  panel.className = "";
  if (busy) return;
  const data = await api("state");
  panel.replaceChildren(el("h2", memory ? "Memoria" : "Conversaciones"));
  const filter = el("input", "");
  filter.placeholder = memory ? "Buscar recuerdos" : "Buscar por título";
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
        "Solo se guardan aquí las notas que eliges. El modelo recibe hasta 25 notas recientes o relacionadas con el tema. Borrar una nota conserva los chats anteriores.",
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
    panel.append(filter);
    filter.oninput = () =>
      panel.querySelectorAll("article").forEach((a) => {
        const hide = !a.textContent
          .toLowerCase()
          .includes(filter.value.toLowerCase());
        a.hidden =
          a.nextElementSibling.hidden =
          a.nextElementSibling.nextElementSibling.hidden =
            hide;
      });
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
    panel.append(filter);
    filter.oninput = () =>
      Array.from(panel.querySelectorAll("button"))
        .filter((_, i) => i % 2 === 0)
        .forEach(
          (a) =>
            (a.hidden =
              a.nextElementSibling.hidden =
              a.nextElementSibling.nextElementSibling.hidden =
                !a.textContent
                  .toLowerCase()
                  .includes(filter.value.toLowerCase())),
        );
    for (const t of data.threads)
      panel.append(
        button(t.title, async () => {
          let rows = await api("thread/" + t.thread);
          fresh();
          switchDraft(t.thread);
          rows.forEach((x) => render({ ...x.body, id: x.id }));
          dialog.close();
        }),
        button("Eliminar", async () => {
          if (confirm("¿Eliminar esta conversación?")) {
            await api("thread/" + t.thread, {}, "DELETE");
            if (thread === t.thread) fresh();
            sideDrafts.delete(t.thread);
            show(false);
          }
        }),
        el("br", ""),
      );
  }
  if (!memory) {
    const label = el(
      "label",
      " Usar fragmentos relevantes de otros chats en este dispositivo",
    );
    const box = el("input", "");
    box.type = "checkbox";
    box.checked = localStorage.shadowAcross === "yes";
    box.onchange = () =>
      (localStorage.shadowAcross = box.checked ? "yes" : "no");
    label.prepend(box);
    panel.append(
      label,
      el(
        "p",
        "Si lo activas, Shadow podrá enviar al modelo fragmentos de conversaciones anteriores, incluso si borraste una nota y conservaste su chat.",
      ),
    );
  }
  if (!dialog.open) dialog.showModal();
}
$("#mem").onclick = () => show(true);
$("#past").onclick = () => show(false);
window.onunhandledrejection = (e) => alert(e.reason.message);
let latest = "",
  recognition,
  playing = false;
function screenView(id) {
  window.endVoice?.();
  for (const v of ["chat", "decision", "home"]) $("#" + v).hidden = v !== id;
  $("nav").hidden = true;
}
$("#menu").onclick = () => ($("nav").hidden = !$("nav").hidden);
$("nav").onclick = (e) => {
  if (e.target.matches("button,label")) $("nav").hidden = true;
};
$("#keyboard").onclick = () => {
  if (window.handsFree || sideText.value) {
    showTranscript(true);
    sideText.focus();
    return;
  }
  screenView("chat");
  $("#log").scrollTop = $("#log").scrollHeight;
  $("#msg").focus();
};
for (const wave of document.querySelectorAll(".wave")) {
  [
    6, 13, 22, 32, 16, 30, 45, 65, 33, 12, 33, 71, 98, 88, 57, 24, 13, 26, 45,
    69, 42, 26, 17, 32, 16, 8,
  ].forEach((h, i) => {
    const b = el("b", "");
    b.style.height = h + "%";
    b.style.animationDelay = -(i % 7) * 0.11 + "s";
    wave.append(b);
  });
}
$("#decide").onclick = () => {
  if (!busy) {
    screenView("decision");
    $("#status").textContent = "";
  }
};
$("#back").onclick = () => screenView("chat");
$("#decision").onsubmit = async (e) => {
  e.preventDefault();
  const action = $("#action").value.trim(),
    proof = $("#proof").value.trim(),
    review = $("#review").value;
  if (!action || !proof || Date.parse(review + ":00-04:00") <= Date.now()) {
    $("#status").textContent =
      "Completa la acción, la evidencia y una fecha futura.";
    return;
  }
  const btn = $("#decision .accent");
  btn.disabled = true;
  try {
    await api("memory", {
      kind: "Estratégica",
      reviewAt: review + ":00-04:00",
      note:
        "Mi decisión · " +
        action +
        "\nEvidencia · " +
        proof +
        "\nRevisión · " +
        review.replace("T", " ") +
        " (Puerto Rico)",
    });
    screenView("chat");
    $("#decision").reset();
    $("#status").textContent =
      "Compromiso guardado en Memoria. Configura avisos en Seguimiento.";
  } finally {
    btn.disabled = false;
  }
};

function nearEnd() {
  const t = $("#turns");
  return t.scrollHeight - t.scrollTop - t.clientHeight < 48;
}
function bottomChat() {
  $("#bottomChat").hidden = true;
  $("#turns").scrollTop = $("#turns").scrollHeight;
}
function draft(text) {
  const follow = nearEnd();
  $("#draft")?.remove();
  if (text) {
    const d = el("div", text);
    d.id = "draft";
    $("#turns").append(d);
  }
  if (follow) bottomChat();
}
function showTranscript(open) {
  $("#sideTitle").textContent = "Conversación";
  $("#figure").hidden = true;
  $("#turns").hidden = false;
  $("#transcript").hidden = !open;
  $("#seeChat").setAttribute("aria-expanded", String(open));
  if (open) {
    sideControls();
    bottomChat();
  }
}
$("#seeChat").onclick = () =>
  showTranscript($("#transcript").hidden || $("#turns").hidden);
$("#hideChat").onclick = () => showTranscript(false);
$("#bottomChat").onclick = bottomChat;
$("#turns").onscroll = () => ($("#bottomChat").hidden = nearEnd());
function chatCommand(text) {
  const command = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f.,¿?¡!]/g, "")
    .trim()
    .replace(/^shadow +/, "")
    .replace(/ por favor$/, "");
  if (
    /^(oculta|cierra|quita) (la imagen|el diagrama|el panel)$/.test(command)
  ) {
    showTranscript(false);
    return true;
  }
  if (
    /^(muestra|muestrame|abre) (la imagen|el diagrama)$/.test(command) &&
    currentTurn?.visual
  ) {
    openMap(currentTurn.visual);
    return true;
  }
  const match = command.match(
    /^(abre|abrir|abreme|muestra|muestrame|ver|quiero ver|que aparezca|ensename|cierra|cerrar|oculta|ocultar|esconde|quita) (?:el |la )?(?:chat|conversacion|transcripcion)$/,
  );
  if (!match) return false;
  showTranscript(!/^(cierr|cerr|ocult|escond|quit)/.test(command));
  return true;
}

$("#guideMenu").onclick = $("#progress").onclick = showGuide;
dialog.addEventListener("close", () => {
  if (!$("main").hidden) refreshGuide();
});
