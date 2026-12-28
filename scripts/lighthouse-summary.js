import { formatOverview, readResults } from "./lighthouse-data.js";

const { pages } = await readResults(process.argv[2] || ".lighthouseci/manifest.json", process.argv[3] || ".lighthouserc.json");
console.log(formatOverview(pages));
