const base = process.env.API_URL || "http://127.0.0.1:4000/api";

async function check(path) {
  const response = await fetch(`${base}${path}`);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

(async () => {
  const health = await check("/health");
  const topic = await check("/topic");
  const validation = await check("/validate");
  if (health.express !== "ok" || health.engine !== "ok") throw new Error("API or engine unhealthy");
  if (!topic.equation || validation.cases.length < 3) throw new Error("topic or validation data incomplete");
  console.log("API smoke check passed: health, topic, and validation");
})().catch(error => { console.error(error.message); process.exitCode = 1; });
