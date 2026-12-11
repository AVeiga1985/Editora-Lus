const fs = require("fs"), path = require("path");
const dir = process.argv[2];
const html = fs.readFileSync(path.join(dir, ".working", "prototipo.html"), "utf8");
let out = html
  .replace('@import url("fonts.css");', '@import url("https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&family=IBM+Plex+Mono:wght@400;500;600&display=swap");')
  .replaceAll('src="logo-lus-claro.png"', 'src="../../../../doc/logotipo-lus-claro.png"')
  .replaceAll('src="logo-lus-escuro.png"', 'src="../../../../doc/logotipo-lus-escuro.png"');
if (out.includes("fonts.css") || out.includes('src="logo-lus-')) throw new Error("asset substitution incomplete");
fs.writeFileSync(path.join(dir, "mockups", "espaco-do-autor-prova.html"), out);
console.log("promoted", out.length);