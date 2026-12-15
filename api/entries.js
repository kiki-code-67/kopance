import { Redis } from "@upstash/redis";
import { randomUUID } from "node:crypto";

const redis = Redis.fromEnv();
const KEY = "kopance";
const clip = (s, n) => String(s || "").trim().slice(0, n);

// Ridici porovnani: novsi dopredu, pri stejnem case podle id. Bez toho zavisi,
// co kdo uvidi, na tom, v jakem poradi zrovna vrati Redis hash.
const srovnej = (a, b) =>
  a.time === b.time ? (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) : a.time < b.time ? 1 : -1;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    const all = (await redis.hgetall(KEY)) || {};
    return res.status(200).json(Object.values(all).sort(srovnej));
  }

  if (req.method === "POST") {
    const b = req.body || {};
    const e = {
      id: randomUUID(),
      kicker: clip(b.kicker, 40),
      victim: clip(b.victim, 40),
      place: clip(b.place, 60),
      time: clip(b.time, 20),
    };
    if (!e.kicker || !e.victim || !e.place || !e.time) {
      return res.status(400).json({ error: "Chybí údaje" });
    }
    await redis.hset(KEY, { [e.id]: e });
    return res.status(201).json(e);
  }

  if (req.method === "DELETE") {
    await redis.hdel(KEY, String(req.query.id || ""));
    return res.status(204).end();
  }

  res.status(405).end();
}
