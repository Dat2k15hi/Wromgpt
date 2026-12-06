// Wromrgpt backend — API credentials stay on the server.
require("dotenv").config();
const express = require("express");
const path = require("path");
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.AI_API_KEY) return res.status(503).send("Chưa cấu hình AI_API_KEY trong file .env.");
    const messages = Array.isArray(req.body.messages) ? req.body.messages : [];
    const base = (process.env.AI_API_URL || "https://tuangpt.top/v1").replace(/\\/+$/, "");
    const apiUrl = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
    const model = process.env.AI_MODEL || "wormgpt";
    const upstream = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.AI_API_KEY}`
      },
      body: JSON.stringify({
        model,
        messages: messages.map(m => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: String(m.text || "")
        }))
      })
    });
    const data = await upstream.json();
    if (!upstream.ok) return res.status(upstream.status).send(data.error?.message || data.message || "API request failed.");
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) return res.status(502).send("API không trả về nội dung theo định dạng Chat Completions.");
    res.json({ reply });
  } catch (err) {
    res.status(500).send(err.message || "Internal server error");
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => console.log(`Wromrgpt running on http://localhost:${port}`));
