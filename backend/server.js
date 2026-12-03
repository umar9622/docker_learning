const express = require("express");
const cors = require("cors");
const { createClient } = require("redis");
const crypto = require("crypto");

const app = express();
app.use(cors());
app.use(express.json());

const redisClient = createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379"
});

redisClient.on("error", (err) => console.error("Redis error:", err));

async function start() {
  await redisClient.connect();
  console.log("Connected to Redis!");

  // READ all items
  app.get("/api/items", async (req, res) => {
    const raw = await redisClient.hGetAll("items");
    const items = Object.entries(raw).map(([id, text]) => ({ id, text }));
    res.json(items);
  });

  // CREATE item
  app.post("/api/items", async (req, res) => {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: "Text is required" });
    }
    const id = crypto.randomUUID();
    const cleanText = text.trim();
    await redisClient.hSet("items", id, cleanText);
    res.status(201).json({ id, text: cleanText });
  });

  // EDIT item
  app.put("/api/items/:id", async (req, res) => {
    const { text } = req.body;
    const { id } = req.params;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: "Text is required" });
    }
    const exists = await redisClient.hExists("items", id);
    if (!exists) return res.status(404).json({ error: "Not found" });

    const cleanText = text.trim();
    await redisClient.hSet("items", id, cleanText);
    res.json({ id, text: cleanText });
  });

  // DELETE item
  app.delete("/api/items/:id", async (req, res) => {
    const deleted = await redisClient.hDel("items", req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ message: "Deleted" });
  });

  app.listen(3000, () => {
    console.log("Backend running on http://localhost:3000");
  });
}

start();
