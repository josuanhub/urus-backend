(() => {
  const rail = $("#rail"),
    trigger = $("#menu"),
    search = $("#findAll"),
    matches = $("#matches"),
    scroll = $(".railScroll");
  const paths = {
    fresh: "M12 3v18M3 12h18",
    past: "M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2",
    mem: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
    portfolio: "M3 7h18v13H3zM8 7V4h8v3M3 11q9 4 18 0M12 12v3",
    guideMenu: "M3 20h18M5 16v-4m7 4V8m7 8V4",
    growth: "M2 16l7-7 5 5 8-10m-7 0h7v7",
    reviews: "M3 5h17v15H3zM7 3v4m9-4v4M3 10h17m-12 5 2 2 5-5",
    balance:
      "M12 3v17M4 6h16M7 21h10M5 6l-4 9q4 4 8 0L5 6M19 6l-4 9q4 4 8 0L19 6",
    web: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3Q4 12 12 21Q20 12 12 3",
    research: "M10 3v18m-7-7h14M4 6h12M20 10v10M17 17h6",
    attach:
      "M9 13l6-6a2 2 0 0 1 3 3L9 19a4 4 0 0 1-6-6L14 2a6 6 0 0 1 8 8L11 21",
    settings:
      "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10a7 7 0 0 0 14 0M12 17v5M8 22h8",
    motion: "M8 5v14M16 5v14",
  };
  function icon(node) {
    if (node.querySelector("svg")) return;
    const ns = "http://www.w3.org/2000/svg",
      svg = document.createElementNS(ns, "svg"),
      path = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    path.setAttribute("d", paths[node.id]);
    svg.append(path);
    node.prepend(svg);
  }
  for (const id in paths) icon($("#" + id));
  new MutationObserver(() => icon($("#motion"))).observe($("#motion"), {
    childList: true,
  });
  const fold = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  let seq = 0,
    timer;
  function find() {
    const q = search.value.trim(),
      token = ++seq;
    clearTimeout(timer);
    scroll.scrollTop = 0;
    for (const group of rail.querySelectorAll("section")) {
      for (const n of group.querySelectorAll("button,label"))
        n.hidden = !fold(
          n.textContent + " " + group.querySelector("h3").textContent,
        ).includes(fold(q));
      group.hidden = !group.querySelector(
        "button:not([hidden]),label:not([hidden])",
      );
    }
    matches.hidden = !q;
    matches.replaceChildren();
    if (!q) return;
    matches.append(el("h3", "Conversaciones"), el("p", "Buscando…"));
    timer = setTimeout(async () => {
      try {
        const [state, ids] = await Promise.all([
          api("state"),
          api("history/search", { term: q }),
        ]);
        if (seq !== token || rail.hidden) return;
        const found = new Set(ids.map((r) => r.thread));
        matches.lastChild.remove();
        if (!found.size)
          matches.append(el("p", "Sin conversaciones coincidentes"));
        for (const t of state.threads.filter((t) => found.has(t.thread))) {
          const b = button(t.title, async () => {
            if (busy) return;
            const rows = await api("thread/" + t.thread);
            if (token !== seq || busy || !rows.length) return;
            close();
            restore(t.thread, rows, "panel");
          });
          b.append(
            el(
              "small",
              new Date(t.last_at).toLocaleDateString("es-PR") +
                " · " +
                (thread === t.thread ? "Actual" : "Abrir"),
            ),
          );
          matches.append(b);
        }
      } catch {
        if (seq === token)
          matches.replaceChildren(
            el("p", "No se pudo buscar. Inténtalo otra vez."),
          );
      }
    }, 220);
  }
  function close() {
    rail.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    seq++;
    clearTimeout(timer);
    matches.replaceChildren();
    search.value = "";
  }
  trigger.onclick = () => {
    if (!rail.hidden) return close();
    rail.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    search.value = "";
    find();
    if (innerWidth >= 960) search.focus({ preventScroll: true });
  };
  search.oninput = find;
  $("#railClose").onclick = () => {
    close();
    trigger.focus();
  };
  $("#attach").onkeydown = (e) => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      $("#file").click();
    }
  };
  rail.addEventListener("click", (e) => {
    if (e.target.closest("section button,section label")) close();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!rail.hidden && !rail.contains(e.target) && !trigger.contains(e.target))
      close();
  });
  document.addEventListener("keydown", (e) => {
    if ($("main").hidden || dialog.open) return;
    if (e.key === "Escape" && !rail.hidden) {
      close();
      trigger.focus();
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (rail.hidden) trigger.click();
      search.focus();
      search.select();
    }
    if (e.key === "Enter" && e.target === search) {
      e.preventDefault();
      rail
        .querySelector(
          "section:not([hidden]) button:not([hidden]),#matches button",
        )
        ?.click();
    }
  });
})();
