// Thin axios client for the Python physics engine (Coulomb + superposition).
const axios = require("axios");

const PHYSICS_URL = process.env.PHYSICS_URL || "http://localhost:5000";
const TIMEOUT     = Number(process.env.ENGINE_TIMEOUT_MS || 15000);

const client = axios.create({ baseURL: PHYSICS_URL, timeout: TIMEOUT });

async function call(method, path, body, retries = 1) {
  try {
    const { data } = await client.request({ method, url: path, data: body });
    return data;
  } catch (err) {
    if (retries > 0 && !err.response) {           // network/timeout → retry once
      await new Promise(r => setTimeout(r, 400));
      return call(method, path, body, retries - 1);
    }
    throw err;
  }
}

module.exports = {
  health:   ()     => call("get",  "/api/health"),
  validate: ()     => call("get",  "/api/validate"),
  simulate: (body) => call("post", "/api/simulate", body),
};