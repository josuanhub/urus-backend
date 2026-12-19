(() => {
  const synth = window.speechSynthesis;
  const voices = () =>
    (synth?.getVoices() || [])
      .filter((v) => /^es/i.test(v.lang))
      .sort((a, b) => score(b) - score(a));
  function score(v) {
    return (
      (/paulina/i.test(v.name) ? 15 : 0) +
      (/premium|natural|mejorada|enhanced/i.test(v.name) ? 8 : 0) +
      (/PR|MX|US/.test(v.lang) ? 4 : 0) +
      (v.localService ? 1 : 0)
    );
  }
  let serial = 0,
    paused = false,
    utter,
    autoSend = false;
  let wake = 0,
    remaining = "",
    suspended = null;
  function promptHome(active) {
    $("#home p").textContent = active ? "Manos libres" : "¿Qué pasó hoy?";
    $("#talk").setAttribute(
      "aria-label",
      active ? "Interrumpir o terminar turno" : "Iniciar manos libres",
    );
  }
  window.leaveHands = () => {
    clearTimeout(wake);
    window.handsFree = false;
    promptHome(false);
    draft("");
    $("#handsOff").hidden = true;
    sideControls();
  };
  $("#handsOff").onclick = () => {
    window.leaveHands();
    stop();
  };
  window.syncTyping = () => {
    if (!window.handsFree || busy || playing) return;
    if (sideText.value) {
      stop();
      draft("");
      status("Micrófono en pausa mientras escribes");
    } else if (!recognition) listenAgain();
  };
  function listenAgain() {
    clearTimeout(wake);
    if (!window.handsFree) return;
    if (sideText.value) {
      window.syncTyping();
      return;
    }
    status("Preparando el micrófono…");
    wake = setTimeout(() => {
      if (
        window.handsFree &&
        !document.hidden &&
        !dialog.open &&
        !busy &&
        !recognition &&
        !playing &&
        !sideText.value &&
        !$("#msg").value
      )
        $("#voice").click();
    }, 450);
  }
  function status(t) {
    $("#status").textContent = t;
  }
  function controls() {
    $("#stop").hidden = $("#pause").hidden = !playing;
    $("#pause").textContent = paused ? "Continuar" : "Pausa";
    $("#play").hidden = playing;
    $("#voice").classList.toggle("recording", !!recognition);
    document.body.classList.toggle(
      "active",
      !!recognition || (playing && !paused),
    );
  }
  function stop() {
    remaining = "";
    suspended = null;
    clearTimeout(wake);
    serial++;
    const r = recognition;
    recognition = null;
    r?.abort();
    if (playing) synth.cancel();
    playing = paused = false;
    controls();
    if (!busy) status("");
  }
  window.endVoice = stop;
  function chunks(t) {
    const text = t
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/https?:\/\/\S+|[*#_`]|\[\d+\]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return (
      text.match(/.{1,175}(?:[.!?;:]\s+|$)|.{1,155}(?:\s+|$)|.{1,155}/g) || []
    );
  }
  window.readShadow = function (text) {
    stop();
    if (document.hidden) {
      suspended = { text, paused: false };
      return;
    }
    if (!synth || !window.SpeechSynthesisUtterance) {
      status("Este navegador no ofrece lectura de voz.");
      return;
    }
    const queue = chunks(text),
      ticket = serial,
      list = voices();
    const chosen =
      list.find((v) => v.voiceURI === localStorage.voiceURI) || list[0];
    function next() {
      if (ticket !== serial) return;
      if (!queue.length) {
        remaining = "";
        playing = false;
        controls();
        listenAgain();
        return;
      }
      playing = true;
      if (window.handsFree)
        status("Shadow está hablando · toca para interrumpir");
      controls();
      remaining = queue.join("");
      const u = (utter = new SpeechSynthesisUtterance(queue.shift()));
      if (chosen) u.voice = chosen;
      u.lang = chosen?.lang || "es-PR";
      u.rate = Number(localStorage.shadowRate) || 0.96;
      u.onboundary = () =>
        document.body.style.setProperty(
          "--pulse",
          String(1 + Math.random() * 0.13),
        );
      u.onend = () => {
        if (ticket === serial && u === utter && !document.hidden) next();
      };
      u.onerror = () => {
        if (ticket === serial) {
          stop();
          window.leaveHands();
          status("No se pudo leer. Elige otra voz en el menú.");
        }
      };
      synth.speak(u);
    }
    synth.resume();
    next();
  };
  $("#replay").onclick = $("#play").onclick = () => {
    if (!busy && latest) window.readShadow(latest);
  };
  $("#stop").onclick = () => {
    window.leaveHands();
    stop();
  };
  $("#pause").onclick = () => {
    paused = !paused;
    if (paused) synth.pause();
    else synth.resume();
    controls();
  };
  function startHands() {
    if (busy) return;
    if (!Speech || !synth || !window.SpeechSynthesisUtterance) {
      status("Este navegador no admite manos libres. Usa el teclado.");
      return;
    }
    if ($("#msg").value || $("#query").value || $("#file").files.length) {
      alert("Termina el borrador antes de iniciar.");
      return;
    }
    if (dialog.open) dialog.close();
    screenView("home");
    window.handsFree = true;
    promptHome(true);
    $("#handsOff").hidden = false;
    synth.resume();
    synth.speak(new SpeechSynthesisUtterance(""));
    $("#voice").click();
  }
  $("#talk").onclick = () =>
    window.handsFree ? $("#voice").click() : startHands();
  $("#voice").onclick = () => {
    if (busy) return;
    if (window.handsFree && sideText.value) {
      showTranscript(true);
      sideText.focus();
      sideControls();
      return;
    }
    if (recognition) {
      recognition.stop();
      return;
    }
    stop();
    if (!Speech) {
      $("#keyboard").click();
      status(
        "Usa el dictado del teclado. El navegador no admite micrófono para dictar.",
      );
      return;
    }
    const r = (recognition = new Speech()),
      before = $("#msg").value;
    let final = "",
      failure = "";
    r.lang = "es-PR";
    r.interimResults = true;
    r.onstart = () => {
      if (r === recognition) {
        controls();
        status(
          window.handsFree
            ? "Escuchando · responde cuando quieras"
            : "Escuchando · toca de nuevo para terminar",
        );
      }
    };
    r.onresult = (e) => {
      if (r !== recognition) return;
      final = Array.from(e.results)
        .filter((x) => x.isFinal)
        .map((x) => x[0].transcript)
        .join(" ");
      const phrase = Array.from(e.results)
        .map((x) => x[0].transcript)
        .join(" ");
      document.body.style.setProperty(
        "--pulse",
        String(1 + Math.min(0.14, phrase.length / 240)),
      );
      if (window.handsFree) draft(phrase);
      status(
        Array.from(e.results)
          .map((x) => x[0].transcript)
          .join(" "),
      );
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" && window.handsFree) return;
      failure =
        e.error === "not-allowed"
          ? "Autoriza el micrófono en el navegador o escribe."
          : "No pude escucharte. Prueba otra vez o escribe.";
    };
    r.onend = () => {
      if (r !== recognition) return;
      recognition = null;
      controls();
      draft("");
      if (!before && chatCommand(final)) {
        if (!busy && !playing) listenAgain();
        return;
      }
      if (!window.handsFree) screenView("chat");
      if (
        window.handsFree &&
        /^(salir|parar|terminar manos libres|detener)[.?!]?$/i.test(
          final.trim(),
        )
      ) {
        window.leaveHands();
        status("Manos libres terminado.");
        return;
      }
      if (!final.trim()) {
        if (window.handsFree && !failure) return listenAgain();
        window.leaveHands();
        status(failure || "No detecté palabras.");
        return;
      }
      $("#msg").value = [before, final].filter(Boolean).join(" ");
      if (
        (autoSend || window.handsFree) &&
        !before &&
        !$("#file").files.length &&
        !$("#query").value
      )
        $("#compose").requestSubmit();
      else status("Revisa el texto y pulsa ↑ para enviar.");
    };
    try {
      r.start();
    } catch {
      stop();
      window.leaveHands();
      status("No se pudo iniciar el micrófono.");
    }
  };
  $("#settings").onclick = $("#speakHome").onclick = () => {
    stop();
    panel.className = "growth";
    panel.replaceChildren(el("h3", "Voz y conversación"));
    const select = el("select", "");
    function fill() {
      select.replaceChildren(new Option("Automática · español", ""));
      for (const v of voices())
        select.append(new Option(v.name + " · " + v.lang, v.voiceURI));
      select.value = localStorage.voiceURI || "";
    }
    fill();
    synth?.addEventListener("voiceschanged", fill);
    select.onchange = () => (localStorage.voiceURI = select.value);
    const rate = el("input", "");
    rate.type = "range";
    rate.min = 0.75;
    rate.max = 1.25;
    rate.step = 0.01;
    rate.value = localStorage.shadowRate || 0.96;
    const speed = el("label", "Velocidad · " + rate.value);
    rate.oninput = () => {
      localStorage.shadowRate = rate.value;
      speed.textContent = "Velocidad · " + rate.value;
    };
    panel.append(
      select,
      speed,
      rate,
      button("▶ Probar voz", () =>
        window.readShadow("Te escucho, Josuan. ¿Qué pasó hoy?"),
      ),
      button("Detener prueba", stop),
    );
    function toggle(title, value, change) {
      const l = el("label", title),
        c = el("input", "");
      c.type = "checkbox";
      c.checked = value;
      c.onchange = () => change(c.checked);
      l.prepend(c);
      panel.append(l);
    }
    toggle(
      "Leer también las respuestas del chat",
      localStorage.readOut === "yes",
      (x) => (localStorage.readOut = x ? "yes" : "no"),
    );
    toggle(
      "Enviar el dictado del chat automáticamente",
      autoSend,
      (x) => (autoSend = x),
    );
    panel.append(
      el(
        "p",
        "Di «muestra el chat» o «oculta el chat» mientras Shadow escucha. El micrófono del eclipse inicia manos libres. Se envía el dictado y se vuelve a escuchar después de cada respuesta. Di «terminar manos libres» o usa el botón para cerrar. El navegador puede procesar el dictado o la voz con su proveedor. Shadow guarda el texto enviado, sin grabar el audio.",
      ),
    );
    if (Speech && synth)
      panel.append(button("Iniciar manos libres", startHands));
    dialog.addEventListener(
      "close",
      () => {
        synth?.removeEventListener("voiceschanged", fill);
        if (!window.handsFree) stop();
      },
      { once: true },
    );
    dialog.showModal();
  };
  function suspend() {
    if (suspended) return;
    const saved = { text: playing && !dialog.open ? remaining : "", paused };
    stop();
    draft("");
    suspended = saved;
  }
  function resume() {
    if (!suspended || document.hidden) return;
    const saved = suspended;
    suspended = null;
    if ($("main").hidden || dialog.open || busy) return;
    if (saved.text) {
      window.readShadow(saved.text);
      if (saved.paused && playing) $("#pause").click();
    } else if (window.handsFree) listenAgain();
  }
  window.addEventListener("pagehide", suspend);
  window.addEventListener("pageshow", resume);
  document.addEventListener("visibilitychange", () =>
    document.hidden ? suspend() : resume(),
  );
  for (const id of ["menu", "exit", "decide", "speakHome", "notice"])
    $("#" + id).addEventListener("click", () => {
      window.leaveHands();
      stop();
    });
  new MutationObserver(() => {
    if (dialog.open) {
      window.leaveHands();
      stop();
    }
  }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  controls();
})();
