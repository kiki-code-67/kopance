// Kontrola, že popisek v pruhu zůstane čitelný: text je vždycky bílý, proto musí
// každá barva pruhu mít s bílým textem kontrast aspoň 4.5:1 (WCAG AA).
// Spustit: node test/kontrast.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"), "utf8");
const TEXT = "#fff";

const jas = (hex) => {
  let c = hex.replace("#", "");
  if (c.length === 3) c = c.split("").map((z) => z + z).join("");
  const s = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
};
const kontrast = (a, b) => {
  const x = jas(a);
  const y = jas(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const bloky = [["světlý", html.match(/:root\{([\s\S]*?)\}/)[1]]];
for (const m of html.matchAll(/:root:not\(\[data-theme="light"\]\)\{([\s\S]*?)\}/g)) bloky.push(["tmavý (systém)", m[1]]);
for (const m of html.matchAll(/:root\[data-theme="dark"\]\{([\s\S]*?)\}/g)) bloky.push(["tmavý (volba)", m[1]]);

let chyby = 0;
for (const [nazev, blok] of bloky) {
  const řádky = [];
  for (let i = 1; i <= 5; i++) {
    const barva = (blok.match(new RegExp("--b" + i + ":(#[0-9a-fA-F]{3,8})")) || [])[1];
    if (!barva) {
      řádky.push("  " + i + ". chybí --b" + i);
      chyby++;
      continue;
    }
    const hodnota = kontrast(barva, TEXT);
    if (hodnota < 4.5) chyby++;
    řádky.push("  " + i + ". " + barva + " + bílá = " + hodnota.toFixed(2) + ":1 " + (hodnota >= 4.5 ? "OK" : "MÁLO"));
  }
  console.log("--- " + nazev + " ---\n" + řádky.join("\n"));
}

console.log(chyby === 0 ? "\n" + bloky.length * 5 + " z " + bloky.length * 5 + " barev je s bílým textem čitelných" : "\n" + chyby + " barva(y) jsou na bílém textu málo");
process.exit(chyby === 0 ? 0 : 1);
