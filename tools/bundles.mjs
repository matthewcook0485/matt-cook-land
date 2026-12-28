// Data-only Brotli bundles. Preserve byte content and stable logical paths.
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  mkdirSync,
  existsSync,
} from "node:fs";
import {
  brotliCompressSync as compress,
  brotliDecompressSync as expand,
  constants,
} from "node:zlib";
const mode = process.argv[2] || "unpack";
const groups = ["canton", "roads"];
if (mode === "pack") {
  mkdirSync("database", { recursive: true });
  for (const group of groups) {
    let batches = Array.from({ length: group === "roads" ? 6 : 4 }, () => ({})),
      index = 0;
    for (let f of readdirSync("public/" + group).sort()) {
      const bytes = readFileSync("public/" + group + "/" + f);
      if (
        !/^(-?\d+_-?\d+|addresses|places|coverage|index|cells|registry)\.json$|^(height\.bin|map\.webp)$/.test(
          f,
        )
      )
        throw Error("Unexpected database file " + f);
      const part = f.endsWith("json")
        ? batches[index++ % batches.length]
        : null;
      if (part) part[f] = bytes.toString();
      else writeFileSync("database/" + f + ".br", compress(bytes));
    }
    for (const [i, part] of batches.entries())
      writeFileSync(
        "database/" + group + i + ".br",
        compress(Buffer.from(JSON.stringify(part)), {
          params: { [constants.BROTLI_PARAM_QUALITY]: 8 },
        }),
      );
  }
} else {
  for (let group of groups) mkdirSync("public/" + group, { recursive: true });
  for (let f of readdirSync("database").filter((f) => f.endsWith(".br"))) {
    const raw = expand(readFileSync("database/" + f));
    const emit = (path, data) => {
      if (!existsSync(path) || !readFileSync(path).equals(Buffer.from(data)))
        writeFileSync(path, data);
    };
    if (["height.bin.br", "map.webp.br"].includes(f))
      emit("public/canton/" + f.slice(0, -3), raw);
    else {
      const group = f.match(/^(roads|canton)\d+\.br$/)?.[1];
      if (!group) throw Error(f);
      for (let [name, body] of Object.entries(JSON.parse(raw))) {
        if (!/^[a-z0-9_-]+\.json$/.test(name)) throw Error(name);
        emit("public/" + group + "/" + name, body);
      }
    }
  }
}

if (mode !== "pack") {
  const read = (n) => JSON.parse(readFileSync("public/canton/" + n + ".json"));
  const directory = read("coverage").cells.flatMap((key) =>
    read(key)
      .b.filter((b) => b[8]?.n && !b[6] && !b[8].n.includes("canopy"))
      .map((b) => [b[8].n, b[1], b[2]]),
  );
  writeFileSync("public/directory.json", JSON.stringify(directory));
}
