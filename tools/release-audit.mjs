import { readFileSync as read, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
const hash = (p) => createHash("sha256").update(read(p)).digest("hex");
let total = 0;
const walk = (dir, fn) => {
  for (let f of readdirSync(dir, { withFileTypes: true })) {
    if (f.isSymbolicLink()) throw Error(f.name);
    const p = dir + "/" + f.name;
    if (f.isDirectory()) walk(p, fn);
    else fn(p);
  }
};
for (let dir of ["public", "dist"])
  walk(dir, (p) => {
    if (
      /\.sqlite|\.csv|\.blend|\.zip|\.pdf|\.tif|\.geojson|\.env|\.map$|\.py$|private|parcels/i.test(
        p,
      )
    )
      throw Error(p);
    if (p.endsWith(".json") || p.endsWith(".html")) {
      const s = read(p, "utf8");
      if (/\/canton\/.*json$/.test(p) && (/https?:|"(?:row|east|match|photoUrl|listing|owner)"\s*:/i.test(s))) throw Error("Unapproved registry reference "+p);
      if (
        /P\d{12,15}-[a-f0-9]{10}|realtor\.com|redfin\.com|zillow\.com|trulia\.com|drive\.google|Fulton site label|owner_name|parcel_count|private_service|taxpayer|mailing_address|OAI-Sites-Authorization|Bearer |github_pat_/i.test(
          s,
        )
      )
        throw Error(p);
    }
    if (dir === "public" && hash(p) !== hash(p.replace(/^public/, "dist")))
      throw Error(p);
    if (dir === "dist") total += statSync(p).size;
  });
console.log("Public asset digests match. Static bytes", total);
