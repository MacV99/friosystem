import { readFile, readdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import subsetFont from "subset-font";

const require = createRequire(import.meta.url);
const carpeta = dirname(require.resolve("bootstrap-icons/font/bootstrap-icons.json"));
const codigos = JSON.parse(await readFile(join(carpeta, "bootstrap-icons.json"), "utf8"));

const archivos = (await readdir("src", { recursive: true })).filter((f) => /\.(astro|js|ts)$/.test(f));
const usados = new Set();
for (const archivo of archivos) {
  const texto = await readFile(join("src", archivo), "utf8");
  for (const [, nombre] of texto.matchAll(/(?:\bbi-|["'`])([a-z0-9]+(?:-[a-z0-9]+)*)(?=["'`\s])/g)) {
    if (nombre in codigos) usados.add(nombre);
  }
}

const nombres = [...usados].sort();
const letras = nombres.map((n) => String.fromCodePoint(codigos[n])).join("");
const fuente = await subsetFont(await readFile(join(carpeta, "fonts/bootstrap-icons.woff2")), letras, {
  targetFormat: "woff2",
});

const css = `@font-face {
  font-display: block;
  font-family: "bootstrap-icons";
  src: url("./iconos.woff2") format("woff2");
}

.bi::before {
  display: inline-block;
  font-family: "bootstrap-icons" !important;
  font-style: normal;
  font-weight: normal !important;
  font-variant: normal;
  line-height: 1;
  text-transform: none;
  vertical-align: -0.125em;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

${nombres.map((n) => `.bi-${n}::before { content: "\\${codigos[n].toString(16)}"; }`).join("\n")}
`;

await writeFile("src/styles/iconos.woff2", fuente);
await writeFile("src/styles/iconos.css", css);
console.log(`${nombres.length} íconos, ${fuente.length} bytes`);
