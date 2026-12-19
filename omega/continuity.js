// Keep ordering and isolate optional excerpts from other conversations.
async function loadContext(rows, thread, message, across) {
  const recent = await rows(
    "SELECT id,body->>'message' AS message,body->>'reply' AS reply,body->>'mode' AS mode FROM omega_a33.turns WHERE thread=$1 ORDER BY id DESC LIMIT 40",
    [thread],
  );
  const terms = [
    ...new Set(message.toLowerCase().match(/[\p{L}\d]{4,}/gu) || []),
  ]
    .filter(
      (x) =>
        ![
          "para",
          "como",
          "quiero",
          "sobre",
          "cuando",
          "esto",
          "esta",
          "dime",
          "hablamos",
          "recuerdas",
          "shadow",
        ].includes(x),
    )
    .slice(0, 12);
  const history = recent
    .map(({ message, reply, mode }, i) => {
      const trim = (t) => {
        const n = i < 3 ? 3800 : i < 12 ? 900 : 430;
        return t.length <= n ? t : t.slice(0, n - 90) + " […] " + t.slice(-80);
      };
      return { message: trim(message), reply: trim(reply), mode };
    })
    .reverse();
  let excerpts = [];
  if (terms.length && (recent.length === 40 || across)) {
    excerpts = await rows(
      `SELECT thread=$1 AS mismo_hilo,left(body->>'message',600) AS usuario,left(body->>'reply',450) AS respuesta
 FROM omega_a33.turns t CROSS JOIN LATERAL (
 SELECT count(*) AS score FROM unnest($3::text[]) AS w(word)
 WHERE position(word in lower(t.body->>'message'))>0 OR position(word in lower(t.body->>'reply'))>0
 ) s WHERE ((thread=$1 AND id<$2) OR (thread<>$1 AND $4::boolean)) AND score>0
 ORDER BY score DESC,id DESC LIMIT 5`,
      [thread, recent.at(-1)?.id || 0, terms, across],
    );
  }
  return { history, excerpts };
}
module.exports = { loadContext };
module.exports.validateMap = ({ title, steps }) =>
  typeof title === "string" &&
  title.trim() &&
  Array.isArray(steps) &&
  steps.length >= 2 &&
  steps.length <= 5 &&
  steps.every((x) => typeof x === "string" && x.trim())
    ? { title: title.slice(0, 48), steps: steps.map((x) => x.slice(0, 88)) }
    : null;
