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
const replies = [];
function fresh() {
  replies.length = 0;
  $("#replay").hidden = true;
  showTranscript(false);
  $("#turns").replaceChildren();
  resetMode();
  currentTurn = null;
  latest = "";
  $("#figure").replaceChildren();
  refreshGuide();
  $("#chat h2").textContent = "Contrapunto";
  switchDraft(crypto.randomUUID());
  sessionStorage.shadowThread = "new";
  $("#log").replaceChildren();
  $("#listen").hidden = true;
  screenView("home");
  $("#decision").reset();
  $("#compose").reset();
  $("#status").textContent = "";
  $("#query").hidden = true;
}
function restore(id, rows, view) {
  fresh();
  switchDraft(id);
  sessionStorage.shadowThread = id;
  for (const x of rows) render({ ...x.body, id: x.id }, true, true);
  if (view === "chat") screenView("chat");
  else if (view === "panel") showTranscript(true);
  $("#log").scrollTop = $("#log").scrollHeight;
  refreshGuide();
}
async function start() {
  const state = await api("state");
  if (localStorage.founderActivation !== "47") {
    localStorage.autoWeb = "yes";
    localStorage.shadowAcross = "yes";
    localStorage.founderActivation = "47";
  }
  const saved = sessionStorage.shadowThread;
  const id =
    saved === "new"
      ? null
      : state.threads.find((t) => t.thread === saved)?.thread ||
        state.threads[0]?.thread;
  if (id) {
    const rows = await api("thread/" + id);
    restore(id, rows, "home");
    $("#status").textContent =
      "Conversación recuperada · " +
      rows.length +
      " intercambios · Di «abre el chat» o pulsa Chat";
  } else fresh();
  $("#login").hidden = true;
  $("main").hidden = false;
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
  sessionStorage.removeItem("shadowThread");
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
function render(t, spoken = false, restoring = false) {
  if (!spoken) screenView("chat");
  $("#listen").hidden = false;
  latest = t.reply;
  replies.push(t.reply);
  $("#replay").hidden = false;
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
    if (spoken && !restoring) openMap(t.visual);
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
  (t.sources || []).forEach((s, i) => {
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
  if (
    (side || (!$("#file").files.length && !$("#query").value)) &&
    chatCommand(message, source)
  ) {
    source.value = "";
    sideControls();
    window.syncTyping?.();
    return;
  }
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
    sessionStorage.shadowThread = thread;
    render(out, spoken || side);
    if (out.projectUpdated) {
      const label = "Cartera actualizada · " + out.projectUpdated;
      $("#turns").append(button(label, portfolio));
      $("#log").append(button(label, portfolio));
      if (spoken || side) bottomChat();
    }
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
  filter.placeholder = memory
    ? "Buscar recuerdos"
    : "Buscar en mensajes y respuestas";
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
    filter.maxLength = 160;
    let timer,
      seq = 0;
    const hint = el("p", "");
    panel.append(hint);
    filter.oninput = () => {
      clearTimeout(timer);
      const key = ++seq,
        term = filter.value.trim();
      const apply = (matches) => {
        if (key !== seq || !filter.isConnected) return;
        const buttons = panel.querySelectorAll("button");
        data.threads.forEach((t, i) => {
          const a = buttons[i * 2];
          if (a)
            a.hidden =
              a.nextElementSibling.hidden =
              a.nextElementSibling.nextElementSibling.hidden =
                !!matches && !matches.has(t.thread);
        });
        hint.textContent = matches && !matches.size ? "Sin coincidencias." : "";
      };
      if (!term) return apply(null);
      timer = setTimeout(async () => {
        try {
          apply(
            new Set(
              (await api("history/search", { term })).map((x) => x.thread),
            ),
          );
        } catch {
          if (key === seq) hint.textContent = "No se pudo buscar.";
        }
      }, 240);
    };
    for (const t of data.threads)
      panel.append(
        button(
          t.title +
            " · " +
            new Date(t.last_at).toLocaleString("es-PR", {
              timeZone: "America/Puerto_Rico",
              dateStyle: "short",
              timeStyle: "short",
            }),
          async () => {
            let rows = await api("thread/" + t.thread);
            restore(t.thread, rows, "chat");
            dialog.close();
          },
        ),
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
  $("#menu").setAttribute("aria-expanded", "false");
}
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
async function recoverEarlier() {
  if (busy) return;
  if ($("#msg").value || $("#file").files.length || $("#query").value) {
    $("#sideHint").textContent =
      "Termina primero el borrador del chat principal.";
    return;
  }
  busy = true;
  window.endVoice?.();
  $("main").inert = true;
  try {
    const { threads } = await api("state");
    const prev = threads[threads.findIndex((t) => t.thread === thread) + 1];
    if (!prev) {
      $("#status").textContent = "No hay otra conversación anterior.";
      return;
    }
    const rows = await api("thread/" + prev.thread);
    if (rows.length && !$("main").hidden) {
      restore(prev.thread, rows, "panel");
      if (window.handsFree) $("#home p").textContent = "Manos libres";
    }
  } catch {
    $("#status").textContent =
      "No pude recuperar el hilo. Vuelve a intentarlo.";
  } finally {
    busy = false;
    $("main").inert = false;
    sideControls();
    window.syncTyping?.();
  }
}
function chatCommand(text, source) {
  const command = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f.,¿?¡!]/g, "")
    .trim()
    .replace(/^shadow +/, "")
    .replace(/ por favor$/, "");
  const normalized = command
    .replace(/\s+/g, " ")
    .replace(/^(?:(?:me )?puedes |podrias |por favor |quiero que )/, "");
  if (
    /^(?:(?:vuelve a |vuelveme a )?(?:repite|repetir|repiteme|repetirme|dime|decirme|decir|dimelo|lee|leeme|leerme|leer|escuchar|quiero escuchar|quiero oir|quiero volver a escuchar|escribeme|reproduce|reproducir|otra vez)(?: otra vez| de nuevo)?(?: (?:exactamente |literalmente )?(?:eso|lo ultimo|lo anterior|lo que (?:me )?(?:acabas de decir|dijiste|estabas diciendo|me estabas diciendo|dijiste antes)|(?:tu |la |el )?(?:ultima |ultimo |anterior |penultima )?(?:respuesta|mensaje)(?: anterior)?))?(?: otra vez| desde el principio| completo| completa| en voz alta| dimelo| por favor)?)$/.test(
      normalized,
    ) &&
    !["leer", "decir", "escuchar", "otra vez", "repetir", "dime"].includes(
      normalized,
    )
  ) {
    const target = replies.at(
      /penultima|respuesta anterior|mensaje anterior|lo anterior/.test(
        normalized,
      )
        ? -2
        : -1,
    );
    if (!target) {
      $("#status").textContent =
        "No hay una respuesta guardada en esa posición.";
      return true;
    }
    if (normalized.startsWith("escribeme") && !$("#home").hidden)
      showTranscript(true);
    window.readShadow(target);
    return true;
  }
  const action =
    /^(?:trae(?:me|rme|r)?|traigas|recupera(?:me|rme|r)?|retoma(?:r)?|abre(?:me)?|abrir|vuelve a abrir|muestra(?:me)?|mostrar(?:me)?|ensena(?:me)?|ver|quiero ver|pon(?:me)?|devuelveme|regresa a|volvamos a|vuelve a|que aparezca) (?:otra vez |de nuevo )?(?:(?:el|la|mi) )?(?:(ultima|ultimo|anterior) )?(chat|panel|conversacion|transcripcion|hilo|lo que (?:estabamos hablando|hablabamos|hablamos))(?: (anterior|de antes|pasada|pasado|de vuelta|de nuevo|otra vez|actual|completa|completo|de lo que hablabamos|de vuelta de lo que hablabamos|que teniamos|que estabamos teniendo))?$/.exec(
      normalized,
    );
  if (action) {
    const earlier =
      action[1] === "anterior" ||
      /^(anterior|de antes|pasada|pasado)$/.test(action[3] || "") ||
      !currentTurn;
    if (!$("#home").hidden || source) {
      if ($("#home").hidden) screenView("home");
      showTranscript(true);
      if (earlier) {
        if (source) source.value = "";
        recoverEarlier();
      }
      return true;
    }
  }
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
$("#earlier").onclick = recoverEarlier;
