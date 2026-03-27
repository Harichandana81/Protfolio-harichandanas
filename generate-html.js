const fs = require("fs");
const YAML = require("yaml");

const DATA_PATH =
  "C:/Users/HARICHANDANA S/.cursor/projects/c-Users-HARICHANDANA-S-OneDrive-Desktop-cursor/agent-tools/a3c89a15-1278-4549-a903-54f1c80c0454.txt";

const data = YAML.parse(fs.readFileSync(DATA_PATH, "utf8"));
const styles = data.globalVars.styles || {};

function asColor(fillKey) {
  const f = styles[fillKey];
  if (!Array.isArray(f) || !f.length) return null;
  if (typeof f[0] === "string") return f[0];
  return null;
}

function imageFill(fillKey) {
  const f = styles[fillKey];
  if (!Array.isArray(f) || !f.length) return null;
  if (f[0]?.type !== "IMAGE") return null;
  return f[0];
}

function firstPaint(fillKey) {
  const f = styles[fillKey];
  if (!Array.isArray(f) || !f.length) return null;
  return f[0];
}

function cssPaintValue(paint) {
  if (!paint) return null;
  if (typeof paint === "string") return paint;
  if (paint.type === "GRADIENT_LINEAR" && paint.gradient) return paint.gradient;
  return null;
}

function strokeStyle(strokeKey) {
  const s = styles[strokeKey];
  if (!s || typeof s !== "object") return {};
  return s;
}

function effectStyle(effectKey) {
  const e = styles[effectKey];
  if (!e || typeof e !== "object") return {};
  return e;
}

function slugNodeId(nodeId) {
  return String(nodeId).replace(/[:;]/g, "_");
}

function layoutFor(layoutKey) {
  return styles[layoutKey] || {};
}

function textStyle(styleKey) {
  return styles[styleKey] || {};
}

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

const root = data.nodes[0];
const rootLayout = layoutFor(root.layout);
const width = rootLayout?.dimensions?.width || 1372;
const height = rootLayout?.dimensions?.height || 7698;
const rootColor = asColor(root.fills) || "#000000";

const elements = [];

function walk(node, ox = 0, oy = 0) {
  if (Array.isArray(node)) {
    node.forEach((n) => walk(n, ox, oy));
    return;
  }
  if (!node || typeof node !== "object") return;

  const l = layoutFor(node.layout);
  const x = ox + (l?.locationRelativeToParent?.x || 0);
  const y = oy + (l?.locationRelativeToParent?.y || 0);
  const w = l?.dimensions?.width || 0;
  const h = l?.dimensions?.height || 0;

  if (["FRAME", "GROUP", "INSTANCE", "COMPONENT"].includes(node.type) && node.id !== root.id) {
    const fill = imageFill(node.fills);
    if (fill) {
      const suffix = fill.imageDownloadArguments?.filenameSuffix
        ? `-${fill.imageDownloadArguments.filenameSuffix}`
        : "";
      const src = `assets/figma/node_${slugNodeId(node.id)}${suffix}.png`;
      elements.push(
        `<img class="el img" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;object-fit:cover;" src="${src}" alt="" />`
      );
    } else {
      const paint = firstPaint(node.fills);
      const fillCss = cssPaintValue(paint);
      const stroke = strokeStyle(node.strokes);
      const strokePaint = Array.isArray(stroke.colors) ? stroke.colors[0] : null;
      const strokeCss = cssPaintValue(strokePaint);
      const effects = effectStyle(node.effects);
      const radius = node.borderRadius ? node.borderRadius : "0";
      const hasSurface = fillCss || strokeCss || effects.boxShadow || effects.backdropFilter;
      if (hasSurface) {
        elements.push(`
      <div class="el shape shape-frame" style="
        left:${x}px; top:${y}px; width:${w}px; height:${h}px;
        ${fillCss ? `background:${fillCss};` : "background:transparent;"}
        ${strokeCss ? `border:${stroke.strokeWeight || "1px"} solid transparent;border-image:${strokeCss} 1;` : ""}
        ${effects.boxShadow ? `box-shadow:${effects.boxShadow};` : ""}
        ${effects.backdropFilter ? `backdrop-filter:${effects.backdropFilter};` : ""}
        border-radius:${radius};
        opacity:${node.opacity ?? 1};
      "></div>`);
      }
    }
  }

  if (node.type === "TEXT") {
    const ts = textStyle(node.textStyle);
    const color = asColor(node.fills) || "#fff";
    const text = node.text || "";
    elements.push(`
      <div class="el text" style="
        left:${x}px; top:${y}px; width:${w}px; min-height:${Math.max(1, h)}px;
        color:${color};
        font-family:'${ts.fontFamily || "Inter"}', sans-serif;
        font-weight:${ts.fontWeight || 400};
        font-size:${ts.fontSize || 16}px;
        line-height:${ts.lineHeight || 1.2};
        letter-spacing:${ts.letterSpacing || "0"};
        text-transform:${(ts.textCase || "").toUpperCase() === "UPPER" ? "uppercase" : "none"};
        text-align:${(ts.textAlignHorizontal || "LEFT").toLowerCase()};
      ">${esc(text)}</div>`);
  } else if (node.type === "IMAGE-SVG") {
    const src = `assets/figma/node_${slugNodeId(node.id)}.svg`;
    elements.push(
      `<img class="el img" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;" src="${src}" alt="" />`
    );
  } else if (["RECTANGLE", "ELLIPSE", "STAR"].includes(node.type)) {
    const fill = imageFill(node.fills);
    if (fill) {
      const suffix = fill.imageDownloadArguments?.filenameSuffix
        ? `-${fill.imageDownloadArguments.filenameSuffix}`
        : "";
      const src = `assets/figma/node_${slugNodeId(node.id)}${suffix}.png`;
      elements.push(
        `<img class="el img" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;object-fit:cover;" src="${src}" alt="" />`
      );
    } else {
      const paint = firstPaint(node.fills);
      const fillCss = cssPaintValue(paint);
      const stroke = strokeStyle(node.strokes);
      const strokePaint = Array.isArray(stroke.colors) ? stroke.colors[0] : null;
      const strokeCss = cssPaintValue(strokePaint);
      const effects = effectStyle(node.effects);
      const radius =
        node.type === "ELLIPSE" ? "50%" : node.borderRadius ? node.borderRadius : "0";
      const shapeClass =
        node.type === "ELLIPSE"
          ? "shape-ellipse"
          : node.type === "STAR"
            ? "shape-star"
            : "shape-rect";
      const animClass =
        node.type === "STAR"
          ? "anim-twinkle"
          : node.type === "RECTANGLE"
            ? "anim-drift"
            : "anim-float";
      elements.push(`
      <div class="el shape ${shapeClass} ${animClass}" style="
        left:${x}px; top:${y}px; width:${w}px; height:${h}px;
        ${fillCss ? `background:${fillCss};` : "background:transparent;"}
        ${strokeCss ? `border:${stroke.strokeWeight || "1px"} solid transparent;border-image:${strokeCss} 1;` : ""}
        ${effects.boxShadow ? `box-shadow:${effects.boxShadow};` : ""}
        ${effects.backdropFilter ? `backdrop-filter:${effects.backdropFilter};` : ""}
        border-radius:${radius};
        opacity:${node.opacity ?? 1};
      "></div>`);
    }
  } else {
    const fill = imageFill(node.fills);
    if (fill) {
      const suffix = fill.imageDownloadArguments?.filenameSuffix
        ? `-${fill.imageDownloadArguments.filenameSuffix}`
        : "";
      const src = `assets/figma/node_${slugNodeId(node.id)}${suffix}.png`;
      elements.push(
        `<img class="el img" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;object-fit:cover;" src="${src}" alt="" />`
      );
    }
  }

  if (node.children) node.children.forEach((child) => walk(child, x, y));
}

walk(root, 0, 0);

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Portfolio Landing Page</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Kodchasan:wght@200;400;500;700&family=Laila:wght@300;400;500;600;700&family=Roboto:wght@100..900&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #111; overflow-x: auto; }
    .canvas {
      position: relative;
      width: ${width}px;
      height: ${height}px;
      margin: 0 auto;
      background: ${rootColor};
      overflow: hidden;
    }
    .el { position: absolute; display: block; }
    .text { white-space: pre-wrap; margin: 0; }
    .img { pointer-events: none; }
    .shape { pointer-events: none; }
    .shape-star {
      clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);
    }
    .anim-float { animation: floatY 6s ease-in-out infinite; }
    .anim-drift { animation: driftX 9s ease-in-out infinite; }
    .anim-twinkle { animation: twinkle 3.5s ease-in-out infinite; }
    @keyframes floatY {
      0% { transform: translateY(0); }
      50% { transform: translateY(-6px); }
      100% { transform: translateY(0); }
    }
    @keyframes driftX {
      0% { transform: translateX(0); }
      50% { transform: translateX(5px); }
      100% { transform: translateX(0); }
    }
    @keyframes twinkle {
      0% { opacity: 0.65; transform: scale(0.95); }
      50% { opacity: 1; transform: scale(1.04); }
      100% { opacity: 0.65; transform: scale(0.95); }
    }
  </style>
</head>
<body>
  <main class="canvas">
    ${elements.join("\n")}
  </main>
</body>
</html>`;

fs.writeFileSync("index.html", html, "utf8");
console.log(`Wrote index.html with ${elements.length} positioned elements.`);
