let currentTurn,
  guideSeq = 0;
async function refreshGuide() {
  const seq = ++guideSeq;
  try {
    const s = await api("growth");
    if (seq !== guideSeq) return;
    const pending =
      (currentTurn?.reflection && !s.done) ||
      currentTurn?.remember ||
      currentTurn?.practice;
    $("#progress").textContent =
      (s.training.some((x) => x.cycle_days && x.status === "assigned")
        ? "Reto activo · "
        : "Mi avance · ") +
      s.records.filter((r) => r.kind === "calibration").length +
      "/7" +
      (pending ? " · Revisar" : "");
  } catch {
    if (seq === guideSeq) $("#progress").textContent = "Mi avance";
  }
}
async function showGuide() {
  if (busy) return;
  window.leaveHands();
  window.endVoice();
  const [s, m] = await Promise.all([api("growth"), api("state")]);
  const days = s.records.filter((r) => r.kind === "calibration");
  panel.className = "growth";
  panel.replaceChildren(el("h3", "Tu recorrido con Shadow"));
  const line = (t) => panel.append(el("p", t));
  line("Calibración · " + days.length + " de 7 días confirmados");
  const track = el("div", "");
  track.className = "track";
  for (const day of s.days) {
    const mark = el("span", "");
    if (days.some((d) => d.facet === day)) mark.className = "filled";
    track.append(mark);
  }
  panel.append(track);
  line(
    "El entrenamiento empieza durante la calibración. Shadow puede asignar una práctica automáticamente. Para cerrar el día después de escuchar el borrador, di «confirmo mi reflexión».",
  );
  line(
    s.next
      ? (s.done ? "Hoy ya confirmaste. Mañana toca " : "Próximo tema · ") +
          s.next
      : "Calibración completa. Elige una habilidad y prueba lo aprendido fuera del chat.",
  );
  const active = s.training.find(
    (x) => x.cycle_days && x.status === "assigned",
  );
  if (active) {
    line(
      "Práctica activa · " +
        active.identity_facet +
        " · " +
        active.cycle_days +
        " días",
    );
    line(active.challenge_prompt);
    line("Criterio · " + active.observable_criterion);
    line(
      "Di «Completé la práctica» o «Necesito repetir la práctica» seguido del resultado concreto. También puedes eliminarla en Entrenamiento.",
    );
  }
  if (days.length) line("Última reflexión confirmada · " + days[0].note);
  line(
    m.memory.length +
      " notas y compromisos guardados · " +
      s.records.filter((r) => r.kind === "metric").length +
      " mediciones · " +
      s.training.filter((t) => t.status === "completed").length +
      " prácticas completadas",
  );
  if (m.memory.length) line("Última nota · " + m.memory[0].note);
  if (currentTurn?.contextCount != null)
    line(
      "Última respuesta · " +
        currentTurn.contextCount +
        " intercambios previos y " +
        currentTurn.relatedCount +
        " fragmentos relacionados disponibles. El historial se conserva aparte de las notas.",
    );
  if (currentTurn?.reflection?.day === s.next && !s.done)
    line("Borrador para revisar · " + currentTurn.reflection.note);
  panel.append(
    button(
      s.done || !s.next ? "Ver mis días" : "Revisar día " + (days.length + 1),
      () => growth("calibration", currentTurn?.reflection),
    ),
  );
  if (
    currentTurn?.remember &&
    !m.memory.some((n) => n.note === currentTurn.remember)
  )
    line("Propuesta de recuerdo · " + currentTurn.remember);
  if (currentTurn) window.offerGrowth(panel, currentTurn);
  panel.append(
    button("Ver mis notas", () => show(true)),
    button("Abrir entrenamiento", () => growth("train")),
  );
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function openMap(map) {
  showTranscript(true);
  $("#turns").hidden = true;
  $("#bottomChat").hidden = true;
  $("#figure").hidden = false;
  $("#figure").replaceChildren(drawMap(map));
  $("#sideTitle").textContent = "Mapa visual";
}
function drawMap(map) {
  const canvas = el("canvas", "");
  canvas.className = "map";
  canvas.width = 900;
  canvas.height = 300 + map.steps.length * 260;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", [map.title, ...map.steps].join(". "));
  const c = canvas.getContext("2d"),
    g = c.createRadialGradient(120, 0, 0, 120, 0, 1300);
  g.addColorStop(0, "#5b1c31");
  g.addColorStop(1, "#100910");
  c.fillStyle = g;
  c.fillRect(0, 0, 900, canvas.height);
  function wrap(t, x, y, width, size) {
    c.font = size + "px Georgia";
    c.fillStyle = "#fff2e7";
    let row = "";
    for (const w of t.split(/\s+/).flatMap((w) => w.match(/.{1,19}/gu) || [])) {
      if (row && c.measureText(row + w).width > width) {
        c.fillText(row, x, y, width);
        row = "";
        y += size + 10;
      }
      row += w + " ";
    }
    c.fillText(row, x, y, width);
  }
  c.fillStyle = "#fdb39b";
  c.font = "24px system-ui";
  c.fillText("U R U S    /    S H A D O W", 54, 63);
  wrap(map.title, 54, 140, 795, 50);
  map.steps.forEach((t, i) => {
    const y = 285 + i * 260;
    c.strokeStyle = "#f79b8a";
    c.lineWidth = 3;
    if (i) {
      c.beginPath();
      c.moveTo(92, y - 205);
      c.lineTo(92, y - 18);
      c.lineTo(81, y - 34);
      c.moveTo(92, y - 18);
      c.lineTo(103, y - 34);
      c.stroke();
    }
    c.beginPath();
    c.arc(92, y + 24, 36, 0, Math.PI * 2);
    c.fillStyle = "#8a2c43";
    c.fill();
    c.stroke();
    c.fillStyle = "#fff";
    c.font = "32px Georgia";
    c.fillText(String(i + 1), 84, y + 35);
    wrap(t, 170, y + 30, 684, 38);
  });
  return canvas;
}
