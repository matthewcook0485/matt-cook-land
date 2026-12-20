# Matt Cook Land

A Babylon.js browser game set in a fictional bubble city based on Canton, Illinois. This repository starts from the published ChatGPT Sites **v16** source snapshot.

[Play Matt Cook Land](https://matt-cook-land.matthewcook0485.chatgpt.site)

## Run it locally

From the repository root, serve the checked-in game with Python 3:

```sh
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. No build is needed to run this snapshot. The `dist/` directory contains the browser entry point, gameplay modules, and runtime assets. The scripts outside `dist/` are development, data-preparation, and validation utilities; some require additional inputs and tools.

Start at Jones Park. Walk or drive, use the map to get around, or visit one of six playable interiors.

## Data and credits

See [Sources and controls](dist/SOURCES.md) and the included [Babylon.js license](dist/LICENSE-Babylon.md). Canton geography is based on published data and reference material; modeled details, interiors, and the habitat include fictional or inferred elements. The source notes document the individual data terms. A public repository does not change those terms.

The Sites hosting binding is not included. This import does not deploy GitHub Pages or change the published Site.
