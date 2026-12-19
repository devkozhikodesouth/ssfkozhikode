/* Adds councillors that belong to no division ("Other").
 *   node scripts/seed-other-councillors.mjs <file>          dry run
 *   node scripts/seed-other-councillors.mjs <file> --write  insert new phones only
 * <file>: one "Name|phone" per line. Existing phones are skipped, never changed. */
import fs from "node:fs";
import mongoose from "mongoose";

process.loadEnvFile(".env");
const file = process.argv[2];
const write = process.argv.includes("--write");
const rows = fs.readFileSync(file, "utf8").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
  const [name, phone] = l.split("|");
  return { name: name.trim(), phone: phone.replace(/\D/g, "").slice(-10) };
});

await mongoose.connect(process.env.MONGODB_URI);
const col = mongoose.connection.db.collection("councillors");
const existing = new Map((await col.find({ phone: { $in: rows.map((r) => r.phone) } }).toArray()).map((c) => [c.phone, c.name]));
const seen = new Set();
const todo = [];
for (const r of rows) {
  if (!/^[6-9]\d{9}$/.test(r.phone)) console.log("BAD phone:", r.name, r.phone);
  else if (existing.has(r.phone)) console.log(`SKIP already exists: ${r.phone} (${existing.get(r.phone)}) / ${r.name}`);
  else if (seen.has(r.phone)) console.log("SKIP duplicate in file:", r.phone, r.name);
  else { seen.add(r.phone); todo.push(r); }
}
console.log(`${rows.length} read, ${todo.length} new.`);
if (write && todo.length) {
  const now = new Date();
  const res = await col.insertMany(todo.map((r) => ({ ...r, divisionId: null, attended: false, attendedAt: null, createdAt: now, updatedAt: now })));
  console.log("Inserted", res.insertedCount);
} else if (!write) console.log("Dry run only. Add --write to save.");
await mongoose.disconnect();
