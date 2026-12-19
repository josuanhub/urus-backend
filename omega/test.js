const assert = require("node:assert/strict"),
  { PGlite } = require("@electric-sql/pglite"),
  { chromium } = require("playwright-core"),
  { build } = require("./index");
(async () => {
  const db = new PGlite(),
    pass = crypto.randomUUID();
  let seen;
  const app = await build(
    { query: (q, a) => (a ? db.query(q, a) : db.exec(q)) },
    pass,
    async (data) => {
      seen = data;
      if (data.message === "URUS presentó la demo")
        return {
          reply: "avance",
          sources: [],
          milestone: { project: "URUS", evidence: data.message },
        };
      if (data.message === "ensayo sin fecha")
        return {
          mode: "calibration",
          reply: "probemos",
          cycle: {
            facet: "Ejecución",
            note: "Fija una fecha",
            criterion: "Fecha acordada",
            level: 1,
            duration: 3,
          },
          reflection: {
            note: "No fijé una fecha",
            day: "Historia y realidad actual",
          },
          sources: [],
        };
      return { reply: "respuesta de prueba", sources: [] };
    },
  );
  const server = app.listen(0, "127.0.0.1", async () => {
    let browser;
    try {
      const url = "http://127.0.0.1:" + server.address().port;
      assert.equal((await fetch(url + "/api/state")).status, 401);
      browser = await chromium.launch({
        executablePath: process.env.CHROME || "/usr/bin/chromium",
        args: ["--no-sandbox"],
      });
      const page = await browser.newPage({
        viewport: { width: 385, height: 800 },
      });
      page.setDefaultTimeout(4500);
      page.on("pageerror", console.error);
      await page.addInitScript(() => {
        window.SpeechRecognition = class {
          start() {
            this.onstart();
            if (window.handsFree && !window.silentTest) {
              window.silentTest = true;
              this.onerror({ error: "no-speech" });
              this.onend();
              return;
            }
            this.onresult({
              results: [
                {
                  0: {
                    transcript: window.nextCommand
                      ? window.nextCommand.shift() || "prueba de voz"
                      : "prueba de voz",
                  },
                  isFinal: true,
                },
              ],
            });
            this.onend();
          }
          abort() {}
        };
        window.SpeechSynthesisUtterance = class {
          constructor(t) {
            this.text = t;
          }
        };
        Object.defineProperty(window, "speechSynthesis", {
          value: {
            speak(u) {
              if (!u.text) return;
              window.voiceTest = u.text;
              window.lastUtter = u;
            },
            pause() {},
            resume() {},
            cancel() {},
            getVoices() {
              return [];
            },
            addEventListener() {},
            removeEventListener() {},
          },
        });
      });
      await page.goto(url);
      await page.fill("#key", pass);
      await page.click("#login button");
      await page.click("#menu");
      await page.click("#mem");
      await page.fill("#panel textarea", "ejemplo");
      await page.click("#panel button");
      await page.waitForSelector("#panel article");
      await page.click("#close");
      async function send() {
        await page.screenshot({ path: "/tmp/home.png" });
        await page.click("#keyboard");
        await page.fill("#msg", "hola");
        await page.click("#send");
        await page.waitForSelector("#log article");
      }
      await send();
      assert.equal(seen.memory.length, 1);
      const firstThread = await page.evaluate(
        () => sessionStorage.shadowThread,
      );
      await page.reload();
      await page.waitForSelector("#home:visible");
      assert.equal(await page.isVisible("#transcript"), false);
      assert.equal(await page.locator("#turns article").count(), 1);
      await page.click("#seeChat");
      await page.fill(
        "#sideText",
        "Tráeme el chat de vuelta de lo que hablábamos",
      );
      await page.press("#sideText", "Enter");
      assert.equal(await page.locator("#turns article").count(), 1);
      assert.equal(await page.inputValue("#sideText"), "");
      await page.click("#hideChat");
      await page.click("#menu");
      await page.click("#past");
      await page.fill("#panel input:first-of-type", "ausente999");
      await page.waitForSelector('#panel p:has-text("Sin coincidencias")');
      await page.fill("#panel input:first-of-type", "respuesta de prueba");
      await page.click('#panel button:has-text("hola")');
      await page.waitForSelector("#log article");
      page.on("dialog", (d) => d.accept());
      await page.click("#menu");
      await page.click("#mem");
      await page.click("text=Eliminar");
      await page.waitForSelector("#panel article", { state: "detached" });
      await page.click("#close");
      await page.click("#menu");
      await page.click("#fresh");
      await send();
      assert.equal(seen.memory.length, 0);
      assert.equal(seen.history.length, 0);
      assert(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await page.click("#decide");
      await page.fill("#action", "Probar demo");
      await page.fill("#proof", "Notas");
      await page.fill("#review", "2032-01-01T09:00");
      await page.click("#decision .accent");
      await page.waitForSelector("#chat:visible");
      await page.reload();
      await page.click("#menu");
      await page.click("#menu");
      await page.click("#seeChat");
      await page.fill("#sideText", "Abre la conversación anterior");
      await page.press("#sideText", "Enter");
      await page.waitForFunction(
        (id) => sessionStorage.shadowThread === id,
        firstThread,
      );
      await page.reload();
      await page.waitForSelector("#home:visible");
      assert.equal(
        await page.evaluate(() => sessionStorage.shadowThread),
        firstThread,
      );
      await page.click("#menu");
      await page.click("#mem");
      await page.waitForSelector('article:has-text("Probar demo")');
      await page.click("#close");
      await page.click("#menu");
      await page.click("#growth");
      await page.waitForSelector(".dimension");
      await page.screenshot({ path: "/tmp/growth.png" });
      await page.click("text=Entrenar una habilidad");
      await page.fill("#panel label:first-of-type textarea", "Practicar");
      await page.fill("#panel label:last-of-type textarea", "Un caso");
      await page.click("#panel .accent");
      await page.waitForSelector("text=Guardado en Evolución.");
      await page.fill(
        'textarea[placeholder="Resultado observado y evidencia"]',
        "Caso real",
      );
      await page.click("text=Cumplido");
      await page.waitForSelector("text=Dificultad 2");
      await page.click("text=Empezar práctica");
      await page.waitForSelector("#log article");
      assert.equal(seen.profile.level, 2);
      await page.click("#play");
      await page.click("#pause");
      await page.click("#pause");
      await page.click("#stop");
      assert.equal(
        await page.evaluate(() => window.voiceTest),
        "respuesta de prueba",
      );
      await page.click("#voice");
      assert.equal(await page.inputValue("#msg"), "prueba de voz");
      await page.click("#menu");
      await page.click("#reviews");
      await page.waitForSelector('#panel p:has-text("Probar demo")');
      await page.click("#close");
      await page.fill("#msg", "");
      await page.click("#menu");
      await page.click("#balance");
      await page.waitForSelector("text=Cómo te ayudó Shadow");
      await page.click("#close");
      await page.click("#menu");
      await page.click("#settings");
      await page.evaluate(() => (window.lastUtter = null));
      await page.evaluate(
        () => (window.nextCommand = ["Shadow, abre el chat."]),
      );
      await page.click("text=Iniciar manos libres");
      await page.waitForSelector("#handsOff:visible");
      await page.waitForFunction(() => window.lastUtter && window.silentTest);
      assert.ok(await page.isVisible("#home"));
      assert.equal(await page.isVisible("#chat"), false);
      assert.equal(
        await page
          .locator("#log")
          .getByText(/Escuchar|Ver participación/)
          .count(),
        0,
      );
      assert.ok(await page.isVisible("#transcript"));
      assert.equal(
        await page.locator("#turns small").count(),
        2 * (await page.locator(".me").count()),
      );
      assert.ok(!(await page.innerText("#turns")).includes("abre el chat"));
      await page.click("#hideChat");
      await page.click("#seeChat");
      await page.evaluate(() => {
        window.visibilityTest = (hidden) => {
          Object.defineProperty(document, "hidden", {
            configurable: true,
            value: hidden,
          });
          document.dispatchEvent(new Event("visibilitychange"));
        };
        window.readShadow("Inicio. ".repeat(40) + "Final.");
        window.lastUtter.onend();
        const interrupted = window.lastUtter;
        window.visibilityTest(true);
        window.lastUtter = null;
        interrupted.onend();
        if (window.lastUtter || !window.handsFree)
          throw Error("Salida de pestaña");
        window.visibilityTest(false);
        if (!window.lastUtter || window.lastUtter.text !== interrupted.text)
          throw Error("Fragmento incorrecto");
        window.visibilityTest(true);
        window.readShadow("Respuesta llegada en segundo plano");
        window.visibilityTest(false);
        if (window.lastUtter.text !== "Respuesta llegada en segundo plano")
          throw Error("Respuesta perdida");
      });
      const oldCount = await page.locator(".me").count();
      await page.evaluate(() => {
        window.nextCommand = ["escríbeme lo que me dijiste dímelo"];
        window.lastUtter.onend();
      });
      await page.waitForFunction(
        () => window.lastUtter.text === "respuesta de prueba",
      );
      assert.equal(await page.locator(".me").count(), oldCount);
      await page.evaluate(() => (window.nextCommand = ["oculta el chat"]));
      const n = await page.locator(".me").count();
      await page.evaluate(() => window.lastUtter.onend());
      await page.waitForFunction(
        (n) => document.querySelectorAll(".me").length > n,
        n,
      );
      assert.equal(await page.isVisible("#transcript"), false);
      await page.click("#handsOff");
      assert.equal(await page.evaluate(() => window.handsFree), false);
      await page.evaluate(() => (window.lastUtter = null));
      await page.click("#talk");
      await page.waitForFunction(() => window.lastUtter);
      await page.click("#handsOff");
      await page.evaluate(() => window.lastUtter.onend());
      await page.waitForTimeout(550);
      assert.equal(await page.isVisible("#handsOff"), false);
      await page.click("#seeChat");
      await page.fill("#sideText", "Mi pregunta");
      await page.press("#sideText", "Shift+Enter");
      await page.type("#sideText", "segunda línea");
      await page.click("#hideChat");
      await page.click("#seeChat");
      assert.equal(
        await page.inputValue("#sideText"),
        "Mi pregunta\nsegunda línea",
      );
      await page.click("#sideSend");
      await page.waitForFunction(
        () => !document.querySelector("#sideText").value,
      );
      assert.equal(seen.message, "Mi pregunta\nsegunda línea");
      assert.ok(await page.isVisible("#home"));
      await page.click("#hideChat");
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.evaluate(() => (window.lastUtter = null));
      await page.click("#talk");
      await page.waitForFunction(() => window.lastUtter);
      assert.equal(await page.isVisible("#transcript"), false);
      await page.click("#keyboard");
      await page.fill("#sideText", "Mensaje con voz");
      await page.evaluate(() => {
        window.lastUtter.onend();
        window.lastUtter = null;
      });
      const count = await page.locator(".me").count();
      await page.waitForTimeout(650);
      assert.equal(await page.locator(".me").count(), count);
      await page.press("#sideText", "Enter");
      await page.waitForFunction(() => window.lastUtter);
      assert.equal(seen.message, "Mensaje con voz");
      assert.equal(await page.locator(".me").count(), count + 1);
      assert.ok(await page.isVisible("#transcript"));
      await page.evaluate(() => window.lastUtter.onend());
      await page.waitForFunction(
        (n) => document.querySelectorAll(".me").length === n + 2,
        count,
      );
      await page.click("#handsOff");
      await page.click("#hideChat");
      await page.click("#progress");
      await page.waitForSelector('#panel h3:has-text("Tu recorrido")');
      await page.click("#close");
      await page.evaluate(() =>
        openMap({
          title: "Negociación",
          steps: ["Alternativa", "Poder", "Decisión"],
        }),
      );
      await page.waitForSelector("#figure canvas:visible");
      await page.click("#hideChat");
      const tid = crypto.randomUUID();
      const postTurn = async (message, across = false) => {
        const res = await page.request.post(url + "/api/chat", {
          data: { thread: tid, model: "Auto", message, across },
        });
        assert.equal(res.status(), 200);
        return res.json();
      };
      for (let i = 0; i < 24; i++)
        await db.query(
          "INSERT INTO omega_a33.turns(thread,body) VALUES($1,$2)",
          [
            tid,
            JSON.stringify({
              message: "acuerdo zafiro " + i,
              reply: "respuesta " + i,
            }),
          ],
        );
      await postTurn("recuerda el principio");
      assert.equal(seen.history.length, 24);
      assert.equal(seen.history[0].message, "acuerdo zafiro 0");
      await db.query(
        "INSERT INTO omega_a33.turns(thread,body) SELECT $1,jsonb_build_object('message','extra','reply','bien') FROM generate_series(1,42)",
        [tid],
      );
      await db.query("INSERT INTO omega_a33.turns(thread,body) VALUES($1,$2)", [
        crypto.randomUUID(),
        JSON.stringify({ message: "obsidiana", reply: "otro" }),
      ]);
      await postTurn("zafiro obsidiana");
      assert.equal(seen.history.length, 40);
      assert.ok(
        seen.profile.historialRelacionado.length > 0 &&
          seen.profile.historialRelacionado.every((r) => r.mismo_hilo),
      );
      await postTurn("obsidiana", true);
      assert.ok(seen.profile.historialRelacionado.some((r) => !r.mismo_hilo));
      await page.keyboard.press("Control+k");
      await page.waitForSelector("#rail:visible");
      await page.locator("#rail").screenshot({ path: "/tmp/rail48.png" });
      await page.fill("#findAll", "evolucion");
      assert.ok(await page.isVisible("#growth"));
      assert.ok(!(await page.isVisible("#settings")));
      await page.fill("#findAll", "respuesta de prueba");
      await page.waitForSelector("#matches button");
      await page.click("#matches button");
      await page.waitForSelector("#transcript:visible");
      assert.ok(
        (await page.innerText("#turns")).includes("respuesta de prueba"),
      );
      await page.click("#hideChat");
      await page.click("#menu");
      await page.keyboard.press("Escape");
      assert.ok(!(await page.isVisible("#rail")));
      await page.click("#menu");
      await page.click("#research");
      assert.equal(await page.evaluate(() => localStorage.shadowAcross), "yes");
      await page.click("text=Desactivar en este dispositivo");
      await page.click("#menu");
      await page.click("#research");
      await page.click("text=Activar en este dispositivo");
      await page.click("#menu");
      await page.click("#portfolio");
      await page.click(".growth summary");
      for (const [k, v] of Object.entries({
        project: "URUS",
        metric: "Pilotos",
        amount: "1",
        target: "3",
        review: "2030-01-01",
        evidence: "Primer contrato",
      }))
        await page.fill(".assetForm [name=" + k + "]", v);
      await page.click(".assetForm button");
      await page.waitForSelector(".assetCard progress");
      await page.click("#close");
      await postTurn("Mi prioridad");
      assert.equal(seen.profile.portfolio[0].project, "URUS");
      assert.equal(seen.profile.research, true);
      assert.equal(await page.evaluate(() => localStorage.autoWeb), "yes");
      assert.equal(
        (await postTurn("URUS presentó la demo")).projectUpdated,
        "URUS",
      );
      const coach = require("./coach");
      assert.match(
        coach.stage({ day: "Historia y realidad actual" }),
        /día 1 de 7/,
      );
      const pick = {
        facet: "Ejecución",
        evidence: "no fijé una fecha",
        challenge: "Pide una fecha",
        criterion: "Una fecha acordada",
      };
      assert.ok(coach.propose({}, pick, "Ayer no fijé una fecha"));
      assert.equal(coach.propose({}, pick, "algo distinto"), null);
      assert.equal(
        coach.propose({ active: {} }, pick, "no fijé una fecha"),
        null,
      );
      const intro = await postTurn("¿Quién eres y cómo vas a entrenarme?");
      assert.match(intro.reply, /día 1 de 7/);
      assert.ok(seen.profile.orientation);
      const assigned = await postTurn("ensayo sin fecha");
      assert.equal(assigned.assigned, true);
      const day = await postTurn("Confirmo mi reflexión");
      assert.match(day.reply, /Día 1 confirmado/);
      assert.equal((await postTurn("ensayo sin fecha")).assigned, false);
      const state = await postTurn("En qué día estamos");
      assert.match(state.reply, /Ejecución/);
      assert.match(
        (await postTurn("Completé la práctica, acordamos el jueves")).reply,
        /Registré/,
      );
      await page.click("#exit");
      await page.waitForSelector("#login:visible");
      console.log(
        "OK acceso, memoria, chat con doble, historial, revocación, móvil y salida",
      );
    } catch (e) {
      console.error(e);
      process.exitCode = 1;
    } finally {
      await browser?.close();
      server.close();
      await db.close();
    }
  });
})();
