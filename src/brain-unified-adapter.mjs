// Opt-in owner-local BubblesOS host adapter. A web request must never choose
// the interpreter, app path or home. Pass a prior topic only within one chat.
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const source = fileURLToPath(new URL("./bubbles141/", import.meta.url));
const allowed = new Set(["library_based_unverified", "knowledge_gap", "clarify", "conflict", "invalid_input"]);

const indexxer = fileURLToPath(new URL("./indexxer_brain.py", import.meta.url));
const localStatuses = new Set([...allowed, "calculated", "needs_spec", "unavailable", "built_local", "queue_summary"]);

export function askLocalBrain(question, prior = "") {
  return request(indexxer, new Set([...allowed, "calculated", "needs_spec", "unavailable"]),
                 question, prior, "respond").then(item => {
    if (item.status === "unavailable" || item.status === "knowledge_gap") {
      return request(source, allowed, question, prior);
    }
    return item;
  });
}

// Owner-local entry only. Never expose the on-device library to public traffic.
export function askIndexxer(question, prior = "") {
  return request(indexxer, localStatuses, question, prior);
}

function request(app, statuses, question, prior, mode = "ask") {
  if (typeof question !== "string" || typeof prior !== "string" ||
      !question.trim() || question.length > 1024 || prior.length > 240) {
    return Promise.reject(new Error("Invalid local question or topic"));
  }
  const env = { HOME: homedir() };
  for (const key of ["PATH", "PREFIX", "TMPDIR", "LANG", "LC_ALL", "ANDROID_ROOT", "ANDROID_DATA", "LD_LIBRARY_PATH"]) {
    if (process.env[key]) env[key] = process.env[key];
  }
  // Termux requires its trusted host preload for subprocess execution.
  if (process.env.PREFIX === "/data/data/com.termux/files/usr" &&
      process.env.LD_PRELOAD ===
        process.env.PREFIX + "/lib/libtermux-exec.so") {
    env.LD_PRELOAD = process.env.LD_PRELOAD;
  }
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Error("Local Brain unavailable"));
    const child = execFile("python3", ["-I", "-B", "-S", app, mode],
      { env, timeout: 22000, maxBuffer: 32768, killSignal: "SIGKILL" }, (error, output) => {
        if (error) return fail();
        try {
          const { reply, status, topic, evidence } = JSON.parse(output);
          if (!statuses.has(status) || typeof reply !== "string" || typeof topic !== "string" ||
              !Number.isSafeInteger(evidence) || evidence < 0) return fail();
          resolve({ reply, status, topic, evidence });
        } catch { fail(); }
      });
    child.stdin.on("error", fail);
    child.stdin.end(JSON.stringify({ question, prior }));
  });
}
