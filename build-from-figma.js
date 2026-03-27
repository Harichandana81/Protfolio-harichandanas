const fs = require("fs");
const YAML = require("yaml");

const DATA_PATH =
  "C:/Users/HARICHANDANA S/.cursor/projects/c-Users-HARICHANDANA-S-OneDrive-Desktop-cursor/agent-tools/a3c89a15-1278-4549-a903-54f1c80c0454.txt";
const FILE_KEY = "UpjQHcBLZhN0bLw4muI4wq";

const data = YAML.parse(fs.readFileSync(DATA_PATH, "utf8"));
const styles = data.globalVars.styles || {};

const assets = [];
const seen = new Set();

function pushAsset(asset) {
  const key = JSON.stringify(asset);
  if (seen.has(key)) return;
  seen.add(key);
  assets.push(asset);
}

function slugNodeId(nodeId) {
  return String(nodeId).replace(/[:;]/g, "_");
}

function walk(node) {
  if (Array.isArray(node)) {
    node.forEach(walk);
    return;
  }
  if (!node || typeof node !== "object") return;

  if (node.type === "IMAGE-SVG") {
    pushAsset({
      nodeId: node.id,
      fileName: `node_${slugNodeId(node.id)}.svg`,
    });
  }

  if (
    node.fills &&
    styles[node.fills] &&
    Array.isArray(styles[node.fills]) &&
    styles[node.fills][0] &&
    styles[node.fills][0].type === "IMAGE"
  ) {
    const imageFill = styles[node.fills][0];
    const asset = {
      nodeId: node.id,
      imageRef: imageFill.imageRef,
      fileName: `node_${slugNodeId(node.id)}.png`,
    };

    if (imageFill.imageDownloadArguments) {
      Object.assign(asset, imageFill.imageDownloadArguments);
    }

    pushAsset(asset);
  }

  if (node.children) walk(node.children);
}

walk(data.nodes);

const manifest = {
  fileKey: FILE_KEY,
  nodes: assets,
  localPath: "assets/figma",
  pngScale: 2,
};

fs.writeFileSync(
  "assets-manifest.json",
  JSON.stringify(manifest, null, 2),
  "utf8"
);

console.log(`Wrote assets-manifest.json with ${assets.length} assets.`);
