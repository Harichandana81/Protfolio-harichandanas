/**
 * Restructure index.html into proper section-based HTML
 * Groups absolutely-positioned elements into semantic <section> wrappers
 * based on their vertical position (top value) without changing any styles.
 */
const fs = require('fs');

const html = fs.readFileSync('index.html', 'utf8');

// Extract the <head> section
const headMatch = html.match(/<head[\s\S]*?<\/head>/i);
const head = headMatch ? headMatch[0] : '';

// Extract everything inside <main class="canvas">...</main>
const canvasMatch = html.match(/<main class="canvas">([\s\S]*?)<\/main>/i);
if (!canvasMatch) {
  console.error('Could not find <main class="canvas"> in index.html');
  process.exit(1);
}
const canvasContent = canvasMatch[1];

// Split content into individual top-level elements (divs, imgs, a tags, sections, comments)
// We'll use a simple approach: split by top-level tags
const elements = [];
let current = '';
let depth = 0;
let i = 0;
const content = canvasContent.trim();

// Simple parser to extract top-level elements
function parseElements(str) {
  const results = [];
  let pos = 0;
  
  while (pos < str.length) {
    // Skip whitespace
    while (pos < str.length && /\s/.test(str[pos])) pos++;
    if (pos >= str.length) break;
    
    // Check for HTML comment
    if (str.startsWith('<!--', pos)) {
      const endComment = str.indexOf('-->', pos);
      if (endComment === -1) break;
      const comment = str.substring(pos, endComment + 3);
      // Skip section label comments we added previously
      if (!comment.includes('========')) {
        results.push({ type: 'comment', html: comment, top: -Infinity });
      }
      pos = endComment + 3;
      continue;
    }
    
    // Check for tag start
    if (str[pos] !== '<') {
      pos++;
      continue;
    }
    
    // Find the tag name
    const tagMatch = str.substring(pos).match(/^<(\w+)/);
    if (!tagMatch) { pos++; continue; }
    
    const tagName = tagMatch[1].toLowerCase();
    
    // Handle self-closing tags like <img ... />
    if (tagName === 'img' || tagName === 'br' || tagName === 'hr' || tagName === 'input') {
      // Find the end of this tag
      const endTag = str.indexOf('>', pos);
      if (endTag === -1) break;
      const element = str.substring(pos, endTag + 1);
      
      // Extract top value from style
      const topVal = extractTop(element);
      results.push({ type: 'element', html: element, top: topVal, tagName });
      pos = endTag + 1;
      continue;
    }
    
    // For other tags, find matching closing tag
    let depth = 1;
    let searchPos = pos + tagMatch[0].length;
    const openTag = new RegExp(`<${tagName}[\\s>]`, 'gi');
    const closeTag = new RegExp(`</${tagName}>`, 'gi');
    
    // Find end of opening tag first
    let inTag = true;
    let inQuote = false;
    let quoteChar = '';
    
    while (depth > 0 && searchPos < str.length) {
      // Simple search for closing tag
      const nextClose = str.indexOf(`</${tagName}>`, searchPos);
      const nextOpen = str.indexOf(`<${tagName}`, searchPos);
      
      if (nextClose === -1) {
        // No closing tag found, take rest
        searchPos = str.length;
        break;
      }
      
      if (nextOpen !== -1 && nextOpen < nextClose) {
        // Check if this is actually an opening tag (not just a substring match)
        const charAfterTag = str[nextOpen + tagName.length + 1];
        if (charAfterTag === ' ' || charAfterTag === '>' || charAfterTag === '\n' || charAfterTag === '\r' || charAfterTag === '\t') {
          depth++;
        }
        searchPos = nextOpen + tagName.length + 1;
      } else {
        depth--;
        if (depth === 0) {
          searchPos = nextClose + `</${tagName}>`.length;
          break;
        }
        searchPos = nextClose + `</${tagName}>`.length;
      }
    }
    
    const element = str.substring(pos, searchPos);
    const topVal = extractTop(element);
    results.push({ type: 'element', html: element, top: topVal, tagName });
    pos = searchPos;
  }
  
  return results;
}

function extractTop(html) {
  // Try to get top from inline style
  // Match top:XXXpx patterns
  const topMatch = html.match(/\btop\s*:\s*(-?[\d.]+)px/);
  if (topMatch) return parseFloat(topMatch[1]);
  
  // For elements without top, return -1
  return -1;
}

const parsed = parseElements(content);

// Define section boundaries based on y-position ranges from the design
const sections = {
  hero:        { id: 'hero',        label: 'HERO SECTION',           min: -Infinity, max: 1079, elements: [] },
  nav:         { id: 'nav',         label: 'NAVIGATION BAR',         min: -Infinity, max: -Infinity, elements: [] }, // Special: identified by content
  about:       { id: 'about',       label: 'ABOUT US SECTION',       min: 1080,      max: 2399, elements: [] },
  skills:      { id: 'skills',      label: 'MY SKILLS SECTION',      min: 2400,      max: 3299, elements: [] },
  specialties: { id: 'specialties', label: 'MY SPECIALTIES SECTION',  min: 3300,      max: 4399, elements: [] },
  projects:    { id: 'projects',    label: 'MY PROJECTS SECTION',    min: 4400,      max: 7421, elements: [] },
  footer:      { id: 'footer',      label: 'FOOTER SECTION',         min: 7422,      max: Infinity, elements: [] },
};

// Identify navigation elements by their content/position
function isNavElement(el) {
  const h = el.html;
  if (h.includes('Protfolio') || h.includes('>home<') || h.includes('>about us<') || h.includes('>services<')) return true;
  if (h.includes('HiRE ME') || h.includes('HIRE ME')) return true;
  // The hire me button shapes at top:36
  if (el.top >= 36 && el.top <= 55 && (h.includes('shape-frame') || (h.includes('shape-rect') && h.includes('border-radius:90px')))) {
    // Check if it's small enough to be a nav button (width ~124px)
    const widthMatch = h.match(/width\s*:\s*([\d.]+)px/);
    if (widthMatch && parseFloat(widthMatch[1]) <= 200) return true;
  }
  return false;
}

// Identify the CV button
function isCVButton(el) {
  return el.html.includes('cv-download-btn') || el.html.includes('spin-cv');
}

// Categorize elements
for (const el of parsed) {
  if (el.type === 'comment') {
    // Skip old section comments
    continue;
  }
  
  // Special case: CV button goes to about
  if (isCVButton(el)) {
    sections.about.elements.push(el);
    continue;
  }
  
  // Special case: nav elements
  if (isNavElement(el)) {
    sections.nav.elements.push(el);
    continue;
  }
  
  // Special case: background grid (full width, top:0)
  if (el.html.includes('background-size: 137.2px') || el.html.includes('background-image: linear-gradient')) {
    if (el.top <= 0 && el.html.includes('pointer-events: none')) {
      sections.hero.elements.push(el);
      continue;
    }
  }
  
  // Categorize by top position
  const top = el.top;
  
  if (top === -1 || top < 0) {
    // Elements with negative or no top - likely hero decorative elements
    sections.hero.elements.push(el);
  } else if (top < 1080) {
    sections.hero.elements.push(el);
  } else if (top < 2400) {
    sections.about.elements.push(el);
  } else if (top < 3300) {
    sections.skills.elements.push(el);
  } else if (top < 4400) {
    sections.specialties.elements.push(el);
  } else if (top < 7422) {
    sections.projects.elements.push(el);
  } else {
    sections.footer.elements.push(el);
  }
}

// Build the new HTML
let output = `<!doctype html>
<html lang="en">

${head}

<body>
  <main class="canvas">
`;

const sectionOrder = ['hero', 'nav', 'about', 'skills', 'specialties', 'projects', 'footer'];

for (const key of sectionOrder) {
  const sec = sections[key];
  
  output += `\n    <!-- ========================================== -->\n`;
  output += `    <!-- ${sec.label} -->\n`;
  output += `    <!-- ========================================== -->\n`;
  
  const tag = key === 'nav' ? 'nav' : key === 'footer' ? 'footer' : 'section';
  output += `    <${tag} id="${sec.id}">\n`;
  
  for (const el of sec.elements) {
    // Indent each element properly
    const lines = el.html.split('\n');
    const indented = lines.map(line => {
      const trimmed = line.trimStart();
      if (trimmed === '') return '';
      return '      ' + trimmed;
    }).join('\n');
    output += indented + '\n';
  }
  
  output += `    </${tag}>\n`;
}

output += `  </main>
</body>

</html>`;

fs.writeFileSync('index.html', output, 'utf8');

// Print summary
console.log('\n=== Restructure Summary ===');
for (const key of sectionOrder) {
  console.log(`${sections[key].label}: ${sections[key].elements.length} elements`);
}
console.log(`\nTotal elements: ${parsed.length}`);
console.log('Written restructured index.html');
