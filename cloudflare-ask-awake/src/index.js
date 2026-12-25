// Render's free plan puts the Ask server to sleep after 15 idle minutes, and waking it adds
// 30-60 seconds to the next answer. This visits it on a timer (see wrangler.jsonc).
const SERVER = "https://sanctuary-backend-xgsu.onrender.com/";
const TRIES = 3;

export async function visit(fetcher = fetch, pause = ms => new Promise(done => setTimeout(done, ms))) {
  let problem;
  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    try {
      const response = await fetcher(SERVER, { signal: AbortSignal.timeout(90_000) });
      await response.body?.cancel();
      if (response.ok) return `awake (${response.status}, try ${attempt})`;
      problem = `status ${response.status}`;
    } catch (error) {
      problem = error.message;
    }
    if (attempt < TRIES) await pause(20_000);
  }
  // Throwing marks the run as failed in Cloudflare's dashboard.
  throw new Error(`Ask server did not answer: ${problem}`);
}

export default {
  async scheduled() {
    console.log(await visit());
  }
};
