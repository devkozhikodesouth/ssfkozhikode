/* Seeds the `councillors` collection from .agent/prompt.md.
 *   node scripts/seed-councillors.mjs          -> dry run (prints, writes nothing)
 *   node scripts/seed-councillors.mjs --write  -> upsert by phone (safe to re-run;
 *                                                 never touches attendance fields) */
import fs from "node:fs";
import mongoose from "mongoose";

process.loadEnvFile(".env");
const write = process.argv.includes("--write");
const text = fs.readFileSync(".agent/prompt.md", "utf8");

const norm = (s) => s.toLowerCase().replace(/division/g, "").replace(/[^a-z]/g, "");
const people = [];
let division = null;
for (const raw of text.split("\n")) {
  const h = raw.match(/^\*\*\d+\.\s*(.+?)\*\*/);
  if (h) { division = h[1].trim(); continue; }
  const m = raw.match(/^\d+\.\s*(.+?)\s*—\s*\+91\s*([\d\s]+)$/);
  if (m && division) people.push({ division, name: m[1].trim(), phone: m[2].replace(/\s/g, "") });
}

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
const divs = await db.collection("divisions").find({}).toArray();
const byKey = new Map(divs.map((d) => [norm(d.divisionName), d]));

const problems = [];
const seen = new Map();
const rows = [];
for (const p of people) {
  const d = byKey.get(norm(p.division));
  if (!d) { problems.push(`No division match: "${p.division}" (${p.name})`); continue; }
  if (!/^[6-9]\d{9}$/.test(p.phone)) { problems.push(`Bad phone: ${p.name} ${p.phone}`); continue; }
  if (seen.has(p.phone)) { problems.push(`Duplicate phone ${p.phone}: ${seen.get(p.phone)} / ${p.name}`); continue; }
  seen.set(p.phone, p.name);
  rows.push({ ...p, divisionId: d._id });
}

const counts = {};
rows.forEach((r) => (counts[r.division] = (counts[r.division] || 0) + 1));
console.log(`Parsed ${people.length} people, ${rows.length} valid.`);
console.table(counts);
console.log("DB divisions:", divs.map((d) => d.divisionName).join(", "));
if (problems.length) console.log("\nPROBLEMS:\n" + problems.join("\n"));

if (write) {
  const now = new Date();
  const res = await db.collection("councillors").bulkWrite(
    rows.map((r) => ({
      updateOne: {
        filter: { phone: r.phone },
        update: {
          $set: { name: r.name, divisionId: r.divisionId, updatedAt: now },
          $setOnInsert: { phone: r.phone, attended: false, attendedAt: null, createdAt: now },
        },
        upsert: true,
      },
    }))
  );
  await db.collection("councillors").createIndex({ phone: 1 }, { unique: true });
  console.log(`\nWritten. inserted=${res.upsertedCount} updated=${res.modifiedCount}`);
} else console.log("\nDry run only. Re-run with --write to save.");
await mongoose.disconnect();
