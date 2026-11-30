// Führt den Betrachter-Zustand eines Weck-Laufs in den neuesten gespeicherten Stand zusammen:
//   node merge-viewer-state.mjs <Ordner dieses Laufs> <Ordner mit dem neuesten Stand>
// Beide Weck-Workflows laufen gleichzeitig, jeder lädt den Zustand beim Start und speichert ihn Stunden später. Ohne Zusammenführen
// überschriebe der spätere Lauf, was der andere inzwischen angelegt hat, und die App sähe wieder einen neuen Betrachter.
// Je Datei (eine je App, siehe KEEP_ALIVE_STATE_DIR in keep-alive.mjs) gilt: der ältere Betrachter (kleineres "created") bleibt;
// ist es derselbe, gelten seine zuletzt gespeicherten Cookies (größeres "saved"). Geschrieben wird nur in den zweiten Ordner.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [from, into] = process.argv.slice(2);
if (!from || !into) {
  console.log("Aufruf: node merge-viewer-state.mjs <von> <nach>");
  process.exit(2);
}

function read(file) {
  try {
    const stored = JSON.parse(readFileSync(file, "utf8"));
    return stored?.state && Number.isFinite(stored.created) && Number.isFinite(stored.saved) ? stored : null;
  } catch {
    return null;
  }
}

mkdirSync(into, { recursive: true });
let taken = 0;
for (const name of existsSync(from) ? readdirSync(from).filter((n) => n.endsWith(".json")) : []) {
  const mine = read(join(from, name));
  if (!mine) continue;
  const other = read(join(into, name));
  if (!other || mine.created < other.created || (mine.created === other.created && mine.saved > other.saved)) {
    copyFileSync(join(from, name), join(into, name));
    taken++;
  }
}
console.log(`Betrachter-Zustand: ${taken} Apps aus diesem Lauf übernommen, ${readdirSync(into).filter((n) => n.endsWith(".json")).length} insgesamt.`);
