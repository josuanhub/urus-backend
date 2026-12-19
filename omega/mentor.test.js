const assert = require("node:assert/strict");
const { coordinate } = require("./team");
const { recall } = require("./mentor");
(async () => {
  const turn = (solicitud, mode = "direct", done = false) =>
    coordinate(
      async (task, input, json) =>
        json
          ? JSON.stringify({ mode, summary: "Elegí esperar." })
          : "observación",
      {
        solicitud,
        profile: { mode: "auto", day: "Historia y realidad actual", done },
        history: [],
        fuentes: [],
      },
    );
  const first = await turn("Quiero empezar el día 1");
  assert.equal(first.mode, "calibration");
  assert(first.trace.some((x) => x.agent === "Memoria"));
  assert.equal((await turn("Hola")).mode, "calibration");
  assert.equal((await turn("No quiero calibración")).mode, "direct");
  assert.equal((await turn("Hola", "calibration", true)).mode, "direct");
  assert.equal((await turn("Practiquemos", "train")).mode, "train");
  assert(
    recall(
      [
        ...Array.from({ length: 30 }, () => ({ note: "dato" })),
        { note: "conferencia" },
      ],
      "conferencia",
      [],
    ).some((x) => x.note === "conferencia"),
  );
  console.log("OK enrutamiento, pausa y selección de memoria");
})();
;(async()=>{
const data={solicitud:'Pospuse la demo.',profile:{mode:'auto',day:'Historia y realidad actual'},history:[{mode:'calibration'}],fuentes:[]}
for(const newRequest of [false,true]){
 const team=await coordinate(async(t,x,json)=>json?JSON.stringify({mode:'simulate',newRequest}):'aporte',data)
 assert.equal(team.mode,newRequest?'simulate':'calibration')
 if(!newRequest)assert.equal(team.summary,data.solicitud)
}
})()
