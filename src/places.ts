// Interpretive art direction, not occupant or entrance verification.
export const observed: Record<string, string> = {
  "Bd6387ef7-33ce-4cc8-a628-a13cb88449d9": "bungalow",
  "B77af5b2a-943a-42b8-a373-ad7c4e02fc43": "bungalow",
  "B4f3fd665-6e9a-4f57-9de7-fcb98d9f7763": "bungalow",
  "B093a9819-197e-4579-b32e-60470d56101b": "lattice",
  "Bdb9519ff-f600-4ec5-95f3-ae94151790c8": "coach",
  "B43a3aaa8-0268-4cee-aa41-7437d12debd4": "ranch",
  "B1fd6f969-4e3b-489d-b34b-cf61d942dc72": "ranch",
  "B13e68ee5-391a-4ae5-a2c1-1c74bfc0176c": "ranch",
  "B4b60821c-71b4-491f-b728-22bb1a3edbc0": "ranch",
  "B66e04945-7284-40b4-9d28-6588735a7719": "split",
  "B95e20850-8215-46f1-a7d3-4965f9c0893d": "split",
  "B2bc1f6bd-6684-455a-9bc8-3d43f119d8e6": "square",
  "Bcc392545-2076-40ec-ba25-b1a041b6c196": "square",
  "Bb842b707-2d58-433c-852f-9b4598334067": "square",
  "Bd826ea5b-6c92-4e6a-94dc-826d7a51eb2a": "victorian",
  "Bb3d60c07-a3fc-41ce-b46d-97e62611696f": "victorian",
  "B21f7bd49-7718-4904-b457-ee08654bef6d": "cottage",
  "Bae0a3928-2035-4e4c-836b-8d1a363b28ff": "cottage",
  "B9c7f5586-5f28-43e0-92dc-9d9e72c2d10a": "cottage",
  "B5f1dde48-0c63-43c8-8b96-790dbb9106a0": "cottage",
  "B9134c744-f779-47f3-a365-333505588df5": "cottage",
  "B27929352-9b6f-4af3-8a32-c0c4ca3f50ab": "dutch",
  "Bc5808f64-5aa9-4e9c-bfc9-dceda84f91bd": "sunroom",
  "Bf9b5fc50-4130-4acd-bb29-0dc45271c5ea": "sunroom",
  "B45636654-cc90-467a-b53e-47e703d30f51": "sunroom",
};
export const businesses: Record<string, [string, number, number]> = {
  "Bfd2e50df-1623-4ab2-87ca-0b3abd998d5c": ["Burger King", 67.03, -251.56],
  "B8c28f840-b1d0-4570-b73a-44e67c94c888": ["Farm King", 203.58, -4368.82],
  "B85713ee1-9a4b-447c-af76-c71fe59907db": [
    "Heritage Grand Inn",
    1346.7,
    1220.71,
  ],
  "B5fd52df7-2fb4-427d-bb2e-dba4fa1bf058": ["Oversea", 591.34, 1164.08],
  "B28b1cc5b-49cc-499e-824d-77f35b14f224": ["Monical’s Pizza", 662.64, -154.26],
  "Bccd680c7-2769-4e5b-be74-9023bd3346e8": ["Taco Bell", 2.35, -149.38],
  "Badef619c-1151-4a79-a5b8-69bc2286d825": ["Hy-Vee", 61.55, -1220.23],
  "Bf7df0e28-17ed-4dbb-a70e-33940840c9c3": [
    "First Christian Church",
    -349.29,
    32.92,
  ],
  "B087eb094-31a3-42d0-8f3f-747d8403a849": ["Goodwill", -2.45, -76.72],
  "B3c09a869-96a5-4465-b729-3f68aac0d4ab": ["CEFCU", 198.91, 29.44],
  "Ba67c213e-43af-48e4-9e33-fd30edb43120": ["Elm Street Cafe", 304.55, 48.14],
  "B12b0b8c2-d5b5-45a0-95d5-a8340c8e8a04": [
    "Hannam’s Dairy Dream",
    394.0,
    1155.69,
  ],
};
export function homeStyle(
  id: string,
  x: number,
  z: number,
  h: number,
  area: number,
  width: number,
  neighbors: number,
  elevation?: import("./geo.ts").Facade,
) {
  if (observed[id]) return observed[id];
  const block = Math.sin(Math.floor(x / 115) * 31 + Math.floor(z / 115) * 12);
  const age = Math.hypot(x, z) < 1270 || neighbors > 6.25;
  let styles =
    h > 6.85 || (!h && age && area > 145)
      ? age
        ? [
            "square",
            "victorian",
            "square",
            "sunroom",
            "dutch",
            "bungalow",
            "craftsman",
            "portico",
            "folk",
            "gallery",
            "lancet",
          ]
        : [
            "square",
            "sunroom",
            "dutch",
            "split",
            "cape",
            "gallery",
            "portico",
            "bilevel",
            "cross",
            "folk",
          ]
      : area < 91 || width < 6
        ? ["cottage", "eyebrow", "lattice", "cottage", "lancet"]
        : !age || width > 14
          ? [
              "ranch",
              "ranch",
              "split",
              "bungalow",
              "court",
              "coach",
              "bilevel",
              "prairie",
              "bay",
              "patio",
              "longdeck",
              "cross",
            ]
          : [
              "bungalow",
              "sunroom",
              "bungalow",
              "cottage",
              "ranch",
              "patio",
              "cape",
              "cross",
              "bay",
              "lattice",
              "coach",
              "longdeck",
            ];
  if (h >= 6.8)
    styles.push("eyrie", "oriel", "colonial", "shed", "tudor", "saltbox");
  else
    styles.push(
      "hood",
      "stoop",
      "awning",
      "screen",
      ...(width >= 9
        ? ["gablewing", "veranda", "dogtrot", "carport", "butterfly", "duplex"]
        : []),
    );
  if (elevation) {
    const { porch, peak, levels, dormers, front, carport } = elevation;
    if (carport === "left") return "carport";
    if (porch === "none") return "stoop";
    if (porch === "stoop") return elevation.pediment ? "hood" : "stoop";
    if (porch === "enclosed") return width > 8 ? "sunroom" : "screen";
    if (porch === "wrap") return levels > 1.5 ? "victorian" : "veranda";
    if (peak === "gambrel") return "dutch";
    if (dormers) return dormers >= 2 ? "cape" : "shed";
    if (front.includes("bay")) return levels === 2 ? "oriel" : "bay";
    if (porch === "full")
      styles =
        levels === 2
          ? ["gallery", "square", "veranda"]
          : ["craftsman", "bungalow", "veranda", "longdeck"];
    else if (peak === "hip") styles = ["ranch", "prairie", "square"];
    else if (peak === "cross")
      styles = levels === 2 ? ["folk", "eyrie"] : ["cross", "gablewing", "bay"];
    else
      styles =
        levels === 2
          ? ["portico", "eyrie", "saltbox", "folk"]
          : ["lattice", "cottage", "hood", "ranch", "split"];
  }
  let n = 0;
  for (let c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return styles[(n + Math.round((block + 1) * 257)) % styles.length];
}
