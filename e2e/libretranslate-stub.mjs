import http from "node:http";

const PORT = Number(process.env.LIBRETRANSLATE_STUB_PORT ?? "5055");

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (req.method === "POST" && req.url === "/translate") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body);
        const target = String(parsed.target ?? "en");
        const inputs = Array.isArray(parsed.q) ? parsed.q : [String(parsed.q ?? "")];
        const prefix = target === "es" ? "[ES]" : "[EN]";
        const translatedText = inputs.map((item) => {
          const text = String(item ?? "");
          return text ? `${prefix} ${text}` : "";
        });
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ translatedText }));
      } catch {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "invalid_json" }));
      }
    });
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "not_found" }));
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`libretranslate-stub listening on http://127.0.0.1:${PORT}`);
});
