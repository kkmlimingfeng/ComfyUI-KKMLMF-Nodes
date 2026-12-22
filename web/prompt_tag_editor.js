import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const EXTENSION_NAME = "PromptTagEditor";

const STYLE = `
.pte-root { font-family: sans-serif; width:100%; height:100%; box-sizing:border-box;
  color: var(--fg-color,#ccc); display:flex; flex-direction:column; }
.pte-inner { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; }
.pte-fixed { flex:none; }
.pte-label { font-weight:600; margin:6px 0 3px; }
.pte-row { display:flex; align-items:center; gap:6px; margin:6px 0 3px; }
.pte-row .pte-label { margin:0; white-space:nowrap; }
/* Toggle buttons styled like tag chips: dim chip when off, yellow tag-style
   chip when on (saves a lot of space vs. checkbox + label). The native
   checkbox stays in the DOM for the JS wiring but is not rendered. */
.pte-auto { display:inline-flex; align-items:center; font-size:12px; cursor:pointer;
  user-select:none; -webkit-user-select:none; white-space:nowrap;
  padding:2px 8px; border:1px solid var(--border-color,#666); border-radius:4px;
  background:var(--comfy-input-bg,#303030); color:var(--input-text,#ccc); }
.pte-auto:hover { filter:brightness(1.2); }
.pte-auto:has(input:checked) { background:rgb(255,255,175); color:#3d3d20;
  border-color:#c9c97a; font-weight:600; }
.pte-auto:has(input:checked):hover { filter:brightness(1.04); }
.pte-auto input { display:none; }
.pte-lang { margin-left:auto; background:var(--comfy-input-bg,#222); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#444); border-radius:5px; padding:2px 4px; }
.pte-translate { background:var(--comfy-input-bg,#333); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#555); border-radius:5px; padding:2px 8px; cursor:pointer; }
.pte-translate:hover { filter:brightness(1.25); }
.pte-translate:disabled { opacity:.5; cursor:default; }
.pte-textarea { width:100%; box-sizing:border-box; resize:none; flex:1 1 auto; min-height:64px;
  background:var(--comfy-input-bg,#222); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#444); border-radius:5px; padding:7px; outline:none;
  font-family:inherit; font-size:13px; }
.pte-box { min-height:50px; width:100%; box-sizing:border-box; padding:7px;
  border:1px solid var(--border-color,#444); border-radius:5px;
  background:var(--comfy-input-bg,#222);
  display:flex; flex-wrap:wrap; align-content:flex-start; gap:5px; }
.pte-tag { position:relative; display:inline-flex; align-items:center;
  min-height:24px; padding:2px 7px; box-sizing:border-box;
  border:1px solid var(--border-color,#666); border-radius:4px;
  background:var(--comfy-input-bg,#303030); color:var(--input-text,#ddd);
  cursor:grab; user-select:none; font-size:13px; touch-action:none; }
.pte-tag:hover { filter:brightness(1.25); border-color:var(--input-text,#999); z-index:10000; }
/* No opacity on faded tag states: the hover popup is a child of the tag and
   would turn see-through with it. Muted colors instead. */
.pte-tag.pte-missing { border-style:dashed; color:#999; }
.pte-tag.pte-dragging { opacity:.35; cursor:grabbing; }
.pte-tag.pte-disabled { filter:grayscale(.9);
  border-style:dashed; text-decoration:line-through; }
.pte-box .pte-tag.pte-disabled,
.pte-box.pte-original .pte-tag.pte-disabled,
.pte-box.pte-translated .pte-tag.pte-disabled {
  background:var(--comfy-input-bg,#303030); color:#999; }
/* Keep popups out of the way while a drag is in progress. */
.pte-tag.pte-dragging .pte-pop,
.pte-root.pte-drag-active .pte-pop { display:none !important; }
/* Zone colors: original = light yellow, translated = light red. */
.pte-box.pte-original .pte-tag { background:#fff3bf; color:#333; }
.pte-box.pte-translated .pte-tag { background:#ffdbdb; color:#333; }
.pte-tag.pte-insert-left::before,
.pte-tag.pte-insert-right::after {
  content:""; position:absolute; top:-3px; bottom:-3px; width:3px;
  background:#4a9eff; border-radius:2px; pointer-events:none; }
.pte-tag.pte-insert-left::before { left:-5px; }
.pte-tag.pte-insert-right::after { right:-5px; }
/* Popup: transparent padding bridges the gap so :hover is kept while the
   pointer travels from the tag to the popup content. */
.pte-pop { position:absolute; left:0; top:100%; padding:5px 0 0; z-index:10000;
  display:none; background:transparent; border:none; }
.pte-tag:hover .pte-pop { display:block; }
.pte-pop.pte-pop-up { top:auto; bottom:100%; padding:0 0 5px; }
.pte-pop-box { min-width:150px; padding:6px;
  border:1px solid var(--border-color,#666); border-radius:5px;
  background:var(--comfy-input-bg,#202020);
  /* Force the theme background opaque: some light themes give it alpha, and
     the popup turns see-through over the tags below it. */
  background:rgb(from var(--comfy-input-bg,#202020) r g b / 1);
  color:var(--input-text,#ddd);
  box-shadow:0 4px 12px #0008; }
.pte-pop-title { font-weight:600; margin-bottom:4px; max-width:220px;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.pte-pop-row { display:flex; align-items:center; gap:5px; white-space:nowrap; }
.pte-pop input { width:60px; background:var(--comfy-input-bg,#151515); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#555); border-radius:3px; }
.pte-pop button { background:var(--comfy-input-bg,#333); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#555); border-radius:3px; cursor:pointer; }
/* Status line stays single-line: wrapping would overflow past the node's
   fixed height. Long messages truncate with an ellipsis instead. */
.pte-status { font-size:11px; opacity:.6; margin-top:5px; min-height:14px;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.pte-hint { font-size:11px; opacity:.5; margin-top:3px;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
/* ---- fold / collapse ---- */
.pte-fold { flex:none; width:20px; background:none; border:none; cursor:pointer;
  color:var(--fg-color,#ccc); padding:0; font-size:15px; line-height:1; text-align:center; }
.pte-fold:hover { filter:brightness(1.4); }
.pte-root.pte-f-prompt .pte-textarea,
.pte-root.pte-f-prompt .pte-suggest { display:none; }
.pte-root.pte-f-orig .pte-groups,
.pte-root.pte-f-orig .pte-box.pte-original { display:none; }
.pte-root.pte-f-trans .pte-box.pte-translated,
.pte-root.pte-f-trans .pte-status,
.pte-root.pte-f-trans .pte-hint { display:none; }
/* ---- tag groups ---- */
.pte-groups { display:flex; flex-wrap:wrap; align-items:center; gap:5px; margin:3px 0; }
.pte-groups:empty { display:none; }
.pte-group-chip { user-select:none; -webkit-user-select:none; touch-action:none; }
.pte-group-chip.pte-g-dragging { opacity:.45; }
.pte-group-chip.pte-g-ins { outline:2px solid #4a9eff; outline-offset:1px; }
.pte-group-chip { display:inline-flex; align-items:center; gap:4px; padding:1px 7px;
  border:1px solid #d8d88c; border-radius:4px;
  background:rgb(255,255,200); color:#333;
  cursor:pointer; font-size:12px; min-height:20px; user-select:none; }
.pte-group-chip:hover { filter:brightness(1.25); }
.pte-group-chip.pte-off { opacity:.45; text-decoration:line-through; }
.pte-group-chip.pte-off:hover { text-decoration:none; }
.pte-group-chip .pte-g-count { opacity:.5; font-size:10px; font-style:normal; }
.pte-g-act { display:none; cursor:pointer; font-size:11px; opacity:.7; padding:0 1px; }
.pte-group-chip:hover .pte-g-act { display:inline; }
.pte-g-act:hover { opacity:1; }
.pte-g-new { flex:none; display:inline-flex; align-items:center; min-height:20px; padding:1px 8px;
  background:var(--comfy-input-bg,#333); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#555); border-radius:4px;
  cursor:pointer; font-size:12px; user-select:none; }
.pte-g-new:hover { filter:brightness(1.25); }
/* group editor dialog */
.pte-gd-overlay { position:fixed; inset:0; background:#000a; z-index:10003;
  display:flex; align-items:center; justify-content:center; }
.pte-gd-dialog { width:420px; max-width:92vw; max-height:70vh; display:flex; flex-direction:column;
  background:var(--comfy-input-bg,#202020); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#666); border-radius:8px; box-shadow:0 8px 24px #000c; }
.pte-gd-title { padding:10px 12px; font-weight:600;
  border-bottom:1px solid var(--border-color,#555); }
.pte-gd-name { margin:10px 12px 4px; box-sizing:border-box; width:calc(100% - 24px);
  background:var(--comfy-input-bg,#151515); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#555); border-radius:4px; padding:5px 8px; outline:none; }
.pte-gd-tag.pte-gd-lock { opacity:.35; cursor:not-allowed; text-decoration:line-through; }
.pte-gd-tag.pte-gd-lock:hover { filter:none; border-color:var(--border-color,#666); }
.pte-gd-color-row { display:flex; align-items:center; gap:6px; padding:0 12px 6px; font-size:12px; }
.pte-gd-color { width:36px; height:24px; padding:0; border:1px solid var(--border-color,#555);
  border-radius:4px; background:none; cursor:pointer; }
.pte-gd-color:disabled { opacity:.3; cursor:default; }
.pte-gd-color-clear { background:var(--comfy-input-bg,#333); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#555); border-radius:3px; cursor:pointer;
  font-size:11px; padding:1px 6px; }
.pte-gd-hint { padding:0 12px 4px; font-size:11px; opacity:.5; }
.pte-gd-list { flex:1; overflow-y:auto; padding:6px 12px; display:flex; flex-wrap:wrap;
  gap:5px; align-content:flex-start; min-height:80px; }
.pte-gd-tag { display:inline-flex; padding:2px 8px; border-radius:4px; cursor:pointer;
  font-size:12px; border:1px solid var(--border-color,#666);
  background:var(--comfy-input-bg,#303030); user-select:none;
  max-width:100%; overflow-wrap:anywhere; }
.pte-gd-tag:hover { filter:brightness(1.25); }
.pte-gd-tag.on { background:#4a9eff33; border-color:#4a9eff; }
.pte-gd-tag.pte-dis { opacity:.45; text-decoration:line-through; }
.pte-gd-foot { display:flex; gap:6px; align-items:center; padding:8px 12px;
  border-top:1px solid var(--border-color,#555); }
.pte-gd-foot button { background:var(--comfy-input-bg,#333); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#555); border-radius:4px; cursor:pointer; padding:3px 10px; }
.pte-gd-foot button:hover { filter:brightness(1.25); }
.pte-gd-foot .pte-gd-del { color:#e05252; margin-right:auto; }
.pte-gd-foot .pte-gd-del:hover { filter:none; background:#e0525222; }
.pte-pop input.pte-pop-group { width:110px; }
/* ---- file path picker (Load Image From Path) ---- */
.pte-fp-root { width:100%; height:100%; box-sizing:border-box; }
.pte-fp-inner { width:100%; height:100%; box-sizing:border-box;
  display:flex; flex-direction:column; gap:5px; }
.pte-fp-row { flex:none; display:flex; gap:5px; align-items:center; }
.pte-fp-input { flex:1; min-width:0; font-size:12px; padding:3px 6px;
  background:var(--comfy-input-bg,#151515); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#555); border-radius:4px; }
.pte-fp-btn { flex:none; background:var(--comfy-input-bg,#333); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#555); border-radius:4px; cursor:pointer; padding:2px 8px; }
.pte-fp-btn:disabled { opacity:.4; cursor:default; }
.pte-fp-overlay { position:fixed; inset:0; background:#000a; z-index:10001;
  display:flex; align-items:center; justify-content:center; }
.pte-fp-dialog { width:460px; max-width:92vw; max-height:70vh; display:flex; flex-direction:column;
  background:var(--comfy-input-bg,#202020); color:var(--input-text,#ddd);
  border:1px solid var(--border-color,#666); border-radius:8px; box-shadow:0 8px 24px #000c; }
.pte-fp-head { display:flex; align-items:center; gap:6px; padding:8px 10px;
  border-bottom:1px solid var(--border-color,#555); }
.pte-fp-path { flex:1; min-width:0; font-size:11px; opacity:.75; text-align:left;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap; direction:rtl; }
.pte-fp-list { overflow-y:auto; flex:1; padding:4px 0; min-height:120px; }
.pte-fp-item { display:flex; gap:6px; align-items:center; padding:4px 12px;
  cursor:pointer; font-size:13px; white-space:nowrap; }
.pte-fp-item:hover { background:#ffffff14; }
.pte-fp-item .pte-fp-ico { width:18px; text-align:center; flex:none; }
.pte-fp-item .pte-fp-name { overflow:hidden; text-overflow:ellipsis; }
.pte-fp-foot { padding:6px 10px; font-size:11px; opacity:.5;
  border-top:1px solid var(--border-color,#555); }
/* Preview area: flexes to fill the slot below the path row (small floor so
   the node can be shrunk hard). The image is contained within it — scaled
   down to fit both axes, never upscaled past natural size, centered — so
   resizing the node refits the image instead of the image resizing the
   node, and the image can never spill past the node body. */
.pte-fp-preview { flex:1 1 auto; min-height:48px; display:flex;
  align-items:center; justify-content:center; overflow:hidden; }
.pte-fp-preview img { display:none; max-width:100%; max-height:100%;
  border:1px solid var(--border-color,#555); border-radius:6px;
  background:repeating-conic-gradient(#2c2c2c 0% 25%, #232323 0% 50%) 50% / 16px 16px; }
.pte-fp-preview.has-img img { display:block; }
/* ---- tag suggestions (PromptTagEditorPlus) ---- */
.pte-inner { position:relative; }
.pte-ds-select { margin-left:auto; max-width:48%; background:var(--comfy-input-bg,#222);
  color:var(--input-text,#ddd); border:1px solid var(--border-color,#444);
  border-radius:5px; padding:2px 4px; }
/* Dropdown overlay under the prompt caret (position set by JS via a mirror
   measurement): scrollable so more matches than the ~10 visible rows can be
   reached. */
.pte-suggest { display:none; position:absolute; left:0; top:0; width:min(480px, calc(100% - 8px));
  z-index:10002;
  max-height:238px; overflow-y:auto; overscroll-behavior:contain;
  background:var(--comfy-input-bg,#202020); border:1px solid var(--border-color,#666);
  border-radius:5px; box-shadow:0 6px 16px #000a; }
.pte-suggest.open { display:block; }
.pte-sug-item { display:flex; align-items:flex-start; gap:8px; padding:3px 8px;
  cursor:pointer; font-size:12px; line-height:1.35; }
.pte-sug-item.active { background:#4a9eff33; }
.pte-sug-item:hover { background:#ffffff14; }
.pte-sug-en { flex:1.2; min-width:0; overflow-wrap:anywhere; color:var(--input-text,#ddd); }
.pte-sug-mt { flex:1; min-width:0; overflow-wrap:anywhere; color:var(--input-text,#ddd); opacity:.55; }
/* Theme text color (adapts to light/dark UI), slightly dimmed to read as a
   "translation" next to the English tag. */
.pte-sug-zh { flex:1; min-width:0; overflow-wrap:anywhere; color:var(--input-text,#ddd); opacity:.8; }
.pte-sug-count { flex:none; opacity:.4; font-size:10px; padding-top:1px; min-width:34px; text-align:right; }
/* CSV-lookup mode: tags with no dataset entry show red "untranslatable". */
.pte-box .pte-tag.pte-untrans { color:#e05252; }
.pte-untrans-note { color:#e05252; white-space:nowrap; }
`;

const CSV_LANG = "Chinese (CSV)";

const LANGS = [
  [CSV_LANG, "中文（词库）"],
  ["Chinese", "中文"],
  ["Japanese", "日语"],
  ["Korean", "韩语"],
  ["English", "英语"],
  ["French", "法语"],
  ["German", "德语"],
  ["Spanish", "西班牙语"],
  ["Russian", "俄语"],
];

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// Extra separators are opt-in via `sep`: { dot: "." splits, cn: "，" and "。" split }.
function isSepChar(ch, sep) {
  return ch === "," ||
    (sep?.dot && ch === ".") ||
    (sep?.cn && (ch === "，" || ch === "。"));
}

function parsePrompt(text, sep = null) {
  const result = [];
  let buf = "";
  let depth = 0;

  for (const ch of text || "") {
    if ("([{".includes(ch)) depth++;
    if (")]}".includes(ch)) depth = Math.max(0, depth - 1);

    if (depth === 0 && isSepChar(ch, sep)) {
      const s = buf.trim();
      if (s) {
        const tag = parseTag(s);
        tag.slice = s; // as-typed chunk, for surgical cut/insert
        result.push(tag);
      }
      buf = "";
    } else {
      buf += ch;
    }
  }

  const s = buf.trim();
  if (s) {
    const tag = parseTag(s);
    tag.slice = s;
    result.push(tag);
  }
  return result;
}

function parseTag(text) {
  let body = text.trim();
  let weight = 1.0;

  let m = body.match(/^\((.*):([0-9]*\.?[0-9]+)\)$/);
  if (m) {
    body = m[1].trim();
    weight = Number(m[2]);
  } else if (body.startsWith("((") && body.endsWith("))")) {
    body = body.slice(2, -2).trim();
    weight = 1.21;
  } else if (body.startsWith("(") && body.endsWith(")")) {
    body = body.slice(1, -1).trim();
    weight = 1.1;
  }

  return { id: uid(), text: body, translation: "", weight, disabled: false };
}

function fmtWeight(w) {
  return w.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

// Per-group custom background colors (persisted via node.properties as
// {name: "#rrggbb"}), applied to the group chip and all member tags.
function groupColors(node) {
  return (node.properties && node.properties.pte_group_colors) || {};
}

function setGroupColor(node, name, color) {
  if (!node.properties) node.properties = {};
  const c = { ...(node.properties.pte_group_colors || {}) };
  if (color) c[name] = String(color);
  else delete c[name];
  node.properties.pte_group_colors = c;
}

// Dark backgrounds get light text and vice versa (YIQ contrast heuristic).
function readableTextColor(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!m) return "";
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return ((r * 299 + g * 587 + b * 114) / 1000) >= 128 ? "#1a1a1a" : "#f5f5f5";
}

function serialize(tags, under = false) {
  // Group layout rule: a newline separates each group block from the tags
  // before it (",\n" — the comma survives, the line breaks). Ungrouped tags
  // and members of one group stay joined with ", ".
  let out = "";
  let lastGroup = null;
  for (const t of tags) {
    let s = (t.text || "").trim();
    if (under) s = s.replace(/_/g, " ");
    if (!s || t.disabled) continue;
    const w = Number(t.weight ?? 1);
    const piece = Math.abs(w - 1) < 1e-6 ? s : `(${s}:${fmtWeight(w)})`;
    const g = t.group || null;
    if (!out) out = piece;
    else if (g && g !== lastGroup) out += ",\n" + piece;
    else out += ", " + piece;
    lastGroup = g;
  }
  return out;
}

function serializeTranslations(tags, extraOff = null) {
  // Same group-boundary newlines as serialize().
  let out = "";
  let lastGroup = null;
  for (const t of tags) {
    if (t.disabled || (extraOff && extraOff(t))) continue;
    const s = (t.translation || "").trim();
    if (!s) continue;
    const g = t.group || null;
    if (!out) out = s;
    else if (g && g !== lastGroup) out += ",\n" + s;
    else out += ", " + s;
    lastGroup = g;
  }
  return out;
}

// If the raw text ends with an ENABLED separator (at bracket depth 0), keep
// a ", " at the end so the user can directly continue typing the next tag.
function trailingSeparator(raw, sep = null) {
  const m = /([,.，。])\s*$/.exec(raw || "");
  if (!m || !isSepChar(m[1], sep)) return "";
  let depth = 0;
  for (const ch of raw) {
    if ("([{".includes(ch)) depth++;
    else if (")]}".includes(ch)) depth = Math.max(0, depth - 1);
  }
  return depth === 0 ? ", " : "";
}

function installStyle() {
  if (!document.getElementById("pte-style")) {
    const s = document.createElement("style");
    s.id = "pte-style";
    s.textContent = STYLE;
    document.head.appendChild(s);
  }
}

// Hide a native schema widget visually while keeping it as the value holder
// (workflow save/load and prompt serialization still go through it).
function hideWidget(node, name) {
  const w = node.widgets?.find(w => w.name === name);
  if (!w) return null;
  w.computeSize = () => [0, -4];
  w.hidden = true;
  return w;
}

function createTag(node, tag, index, translated) {
  const el = document.createElement("div");
  el.className = "pte-tag";
  el.dataset.index = String(index);
  el.dataset.uid = tag.id;
  // CSV-lookup mode with no dataset hit: the translated chip shows red
  // "无法翻译" and behaves like a normal tag (drag / disable / delete) but
  // has no weight control and cannot be edited.
  const csvUnmatched = translated && !(tag.translation || "").trim()
    && node.__pte.lang?.value === CSV_LANG;
  // Original-box chips show the underscore-converted display form when the
  // toggle is on; the tag's raw text is kept untouched underneath.
  const under = !!node.__pte.underCheck?.checked;
  const shownText = under ? (tag.text || "").replace(/_/g, " ") : (tag.text || "");
  const label = csvUnmatched ? "无法翻译"
    : (translated ? (tag.translation || shownText) : shownText);
  const missing = translated && !(tag.translation || "").trim();
  if (csvUnmatched) el.classList.add("pte-untrans");
  else if (missing) el.classList.add("pte-missing");
  if (node.__pte.effDisabled(tag)) el.classList.add("pte-disabled");
  // Custom group color: member tags share their group's background.
  const gcolor = tag.group ? groupColors(node)[tag.group] : "";
  if (gcolor) {
    el.style.background = gcolor;
    el.style.color = readableTextColor(gcolor);
    el.style.borderColor = gcolor;
  }
  el.textContent = label;
  el.title = csvUnmatched ? "无法翻译（词库中无对应词条）"
    : (missing ? "未翻译" : label);

  const pte = node.__pte;

  // Pointer-based reordering: press a tag and move — dragging starts right
  // away (no long-press wait). A release without movement is a plain click,
  // which toggles the tag's disabled state.
  let pointerId = null;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let dropTarget = null; // {index, before} or {append: true}

  const clearIndicators = () => {
    pte.root.querySelectorAll(".pte-insert-left, .pte-insert-right")
      .forEach(el2 => el2.classList.remove("pte-insert-left", "pte-insert-right"));
  };

  // Locate the drop position by scanning tags in visual order: rows fully
  // above the pointer are passed (fallback = after the row's last tag); the
  // row containing the pointer is split left/right at each tag's midpoint.
  const updateDropTarget = (x, y) => {
    dropTarget = null;
    clearIndicators();
    for (const box of [pte.original, pte.translated]) {
      const br = box.getBoundingClientRect();
      if (x < br.left || x > br.right || y < br.top - 6 || y > br.bottom + 6) continue;

      let idx = null;
      let before = false;
      let fallback = null;
      for (const t of box.querySelectorAll(".pte-tag")) {
        if (t === el) continue;
        const r = t.getBoundingClientRect();
        if (y > r.bottom + 4) {
          fallback = Number(t.dataset.index);
          continue;
        }
        if (y < r.top - 4) {
          idx = Number(t.dataset.index);
          before = true;
          break;
        }
        if (x < r.left + r.width / 2) {
          idx = Number(t.dataset.index);
          before = true;
          break;
        }
        fallback = Number(t.dataset.index);
      }
      if (idx === null && fallback !== null) {
        idx = fallback;
        before = false;
      }
      if (idx === null) {
        dropTarget = { append: true };
      } else {
        dropTarget = { index: idx, before };
        const target = box.querySelector(`.pte-tag[data-index="${idx}"]`);
        if (target) target.classList.add(before ? "pte-insert-left" : "pte-insert-right");
      }
      return;
    }
  };

  const endDrag = (cancel) => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove("pte-dragging");
    pte.root.classList.remove("pte-drag-active");
    clearIndicators();
    const from = pte.dragIndex;
    if (!cancel && dropTarget && Number.isInteger(from)) {
      let to;
      if (dropTarget.append) {
        to = pte.tags.length - 1;
      } else {
        to = dropTarget.before ? dropTarget.index : dropTarget.index + 1;
        if (from < to) to -= 1;
      }
      if (to !== from && to >= 0) {
        const [item] = pte.tags.splice(from, 1);
        pte.tags.splice(to, 0, item);
        // Reorder the prompt box too when formatting is off (the alignment
        // rebuild moves each tag's as-typed slice to its new position).
        pte.syncDisabledToText?.();
        pte.render();
      }
    }
    pte.dragIndex = null;
    dropTarget = null;
  };

  el.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    startX = e.clientX;
    startY = e.clientY;
    pointerId = e.pointerId;
    el.setPointerCapture(e.pointerId);
  });

  el.addEventListener("pointermove", e => {
    if (e.pointerId !== pointerId) return;
    if (!dragging) {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) < 6) return;
      dragging = true;
      pte.dragIndex = index;
      el.classList.add("pte-dragging");
      pte.root.classList.add("pte-drag-active");
    }
    e.preventDefault();
    updateDropTarget(e.clientX, e.clientY);
  });

  el.addEventListener("pointerup", e => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    if (dragging) { endDrag(false); return; }
    if (e.button !== 0) return;
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) return;

    // Plain click: toggle the disabled state. The twin element in the other
    // box is updated in place (no re-render) so a fast double-click still
    // lands on the same element and the edit prompt keeps working.
    tag.disabled = !tag.disabled;
    // Keep the prompt box in sync when formatting is off: cut the tag's
    // slice out on disable, put it back on re-enable.
    pte.syncDisabledToText?.();
    for (const box of [pte.original, pte.translated]) {
      const twin = box.querySelector(`.pte-tag[data-uid="${tag.id}"]`);
      if (twin) twin.classList.toggle("pte-disabled", !!node.__pte.effDisabled(tag));
    }
    pte.syncText();
  });

  el.addEventListener("pointercancel", e => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    endDrag(true);
  });

  // Hover popup: tag text + weight + delete. Flip above when near the bottom.
  el.addEventListener("mouseenter", () => {
    const pop = el.querySelector(".pte-pop");
    const rootR = node.__pte.root.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    pop.classList.toggle("pte-pop-up", r.bottom + 130 > rootR.bottom);
  });

  const pop = document.createElement("div");
  pop.className = "pte-pop";
  if (csvUnmatched) {
    // No weight control, no edit — only the untranslatable notice + delete.
    pop.innerHTML = `
      <div class="pte-pop-box">
        <div class="pte-pop-title"></div>
        <div class="pte-pop-row">
          <span class="pte-untrans-note">无法翻译（词库无对应词条）</span>
          <button type="button" title="删除">×</button>
        </div>
      </div>
    `;
  } else {
    pop.innerHTML = `
      <div class="pte-pop-box">
        <div class="pte-pop-title"></div>
        <div class="pte-pop-row">
          <span>Weight</span>
          <input type="number" min="0.1" max="10" step="0.05">
          <button type="button" title="删除">×</button>
        </div>
        <div class="pte-pop-row">
          <span>分组</span>
          <input type="text" class="pte-pop-group" placeholder="无">
        </div>
      </div>
    `;
  }
  pop.querySelector(".pte-pop-title").textContent = label;

  // Interactions inside the popup must not reach the tag itself:
  // dblclick would open the edit prompt (e.g. double-clicking the spinner
  // arrows), pointerdown would start the press/drag tracking.
  pop.addEventListener("dblclick", e => e.stopPropagation());
  pop.addEventListener("pointerdown", e => e.stopPropagation());

  const weightInput = pop.querySelector("input");
  if (weightInput) {
    weightInput.value = Number(tag.weight).toFixed(2);
    // Update the text in place (no tag/DOM rebuild): rebuilding would destroy
    // the popup DOM under the pointer and close it while typing a weight.
    weightInput.addEventListener("input", e => {
      tag.weight = Number(e.target.value) || 1;
      // autoFormat off: update the matching slice in the current text without
      // rebuilding the tag DOM (the popup must stay open while typing).
      node.__pte.syncDisabledToText?.();
      node.__pte.syncText();
    });
  }

  const groupInput = pop.querySelector(".pte-pop-group");
  if (groupInput) {
    groupInput.value = tag.group || "";
    groupInput.addEventListener("input", e => {
      const v = e.target.value.trim();
      // Group membership is exclusive: refuse switching to another group's
      // name (clearing the field removes the tag from its group).
      if (v && tag.group && tag.group !== v) {
        e.target.value = tag.group;
        return;
      }
      tag.group = v;
      node.__pte.renderGroups?.();
      node.__pte.syncDisabledToText?.();
      node.__pte.syncText();
    });
    // Finishing the group name (blur/Enter) applies the group layout rule:
    // the whole group moves to the end with a newline before it.
    groupInput.addEventListener("change", e => {
      if (e.target.value.trim()) node.__pte.applyGroupLayout?.();
    });
  }

  pop.querySelector("button").addEventListener("click", e => {
    e.stopPropagation();
    const pte = node.__pte;
    const i = pte.tags.indexOf(tag);
    if (i >= 0) pte.tags.splice(i, 1);
    // Cut the deleted tag's slice out of the prompt box (format off).
    pte.syncDisabledToText?.(tag);
    pte.render();
  });

  // Double click edits the tag text (not for untranslatable CSV chips).
  el.addEventListener("dblclick", e => {
    e.stopPropagation();
    if (csvUnmatched) return;
    const value = window.prompt("编辑 Tag", label);
    if (value == null) return;
    if (translated) tag.translation = value.trim();
    else tag.text = value.trim();
    // Sync the prompt box too when formatting is off: the old slice no longer
    // matches the new text, so the alignment drops it and inserts the edit.
    if (!translated) node.__pte.syncDisabledToText?.();
    node.__pte.render();
  });

  el.appendChild(pop);
  return el;
}

// ---- tag suggestions (PromptTagEditorPlus) ---------------------------------

// Live suggestions under the prompt textarea. The current (last, unfinished)
// comma-separated token is searched in the selected dataset: English matches
// tag names/aliases (spaces match underscores, any word order), Chinese
// matches the manual and machine translations. Rows: English | machine
// translation | manual translation | usage count. Picking a row replaces the
// token with the tag's English name.
function setupSuggest(node, state, nativeDataset) {
  const promptEl = state.prompt;
  const box = state.suggestBox;
  const dsSelect = state.dataset;
  dsSelect.style.display = "";

  let open = false;
  let items = [];
  let active = -1;
  let seq = 0;
  let debounceTimer = 0;

  const fmtCount = (n) => {
    n = Number(n) || 0;
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(0) + "k";
    return String(n);
  };

  const closeBox = () => {
    open = false;
    box.classList.remove("open");
    box.replaceChildren();
    items = [];
    active = -1;
  };

  // Caret pixel position, measured with a mirror div: identical layout to
  // the textarea, text up to the caret, then a zero-width marker span whose
  // offset is the caret's x/y within the wrapped text.
  const measureCaret = () => {
    const ta = promptEl;
    const cs = getComputedStyle(ta);
    const mirror = document.createElement("div");
    mirror.style.position = "absolute";
    mirror.style.left = "-9999px";
    mirror.style.top = "0";
    mirror.style.visibility = "hidden";
    mirror.style.boxSizing = "border-box";
    mirror.style.width = ta.clientWidth + "px";
    mirror.style.whiteSpace = "pre-wrap";
    mirror.style.overflowWrap = "break-word";
    mirror.style.wordBreak = cs.wordBreak;
    mirror.style.padding = cs.padding;
    mirror.style.fontFamily = cs.fontFamily;
    mirror.style.fontSize = cs.fontSize;
    mirror.style.fontWeight = cs.fontWeight;
    mirror.style.lineHeight = cs.lineHeight;
    mirror.style.letterSpacing = cs.letterSpacing;
    mirror.textContent = ta.value.slice(0, ta.selectionStart ?? ta.value.length);
    const mark = document.createElement("span");
    mark.textContent = "\u200b";
    mirror.appendChild(mark);
    document.body.appendChild(mirror);
    const pos = {
      x: mark.offsetLeft,
      y: mark.offsetTop,
      h: mark.offsetHeight || (parseFloat(cs.lineHeight) || 16),
    };
    mirror.remove();
    return pos;
  };

  const position = () => {
    const ta = promptEl;
    const c = measureCaret();
    const innerW = state.inner.clientWidth;
    // Dropdown origin: below the caret line, compensating the textarea's own
    // scroll. Clamped so the box stays inside the node body; flipped above
    // the caret when there is no room below but room above.
    let left = ta.offsetLeft + c.x + 1 - ta.scrollLeft;
    let top = ta.offsetTop + c.y + c.h + 2 - ta.scrollTop;
    const maxLeft = innerW - box.offsetWidth - 4;
    if (maxLeft > 0) left = Math.max(2, Math.min(left, maxLeft));
    const above = top + box.offsetHeight - state.inner.clientHeight;
    if (above > 0 && c.y - ta.scrollTop - box.offsetHeight > 0) {
      top = ta.offsetTop + c.y - ta.scrollTop - box.offsetHeight - 2;
    }
    box.style.left = left + "px";
    box.style.top = top + "px";
  };

  const renderItems = () => {
    box.replaceChildren();
    items.forEach((it, i) => {
      const row = document.createElement("div");
      row.className = "pte-sug-item" + (i === active ? " active" : "");
      const en = document.createElement("span");
      en.className = "pte-sug-en";
      en.textContent = it.name;
      const mt = document.createElement("span");
      mt.className = "pte-sug-mt";
      mt.textContent = it.zh_mt || "";
      const zh = document.createElement("span");
      zh.className = "pte-sug-zh";
      zh.textContent = it.zh || "";
      const ct = document.createElement("span");
      ct.className = "pte-sug-count";
      ct.textContent = fmtCount(it.count);
      row.title = `${it.name} · 使用 ${it.count}${it.cat ? " · " + it.cat : ""}`;
      row.append(en, mt, zh, ct);
      // Keep textarea focus (mousedown would blur it and close the box).
      row.addEventListener("mousedown", e => e.preventDefault());
      row.addEventListener("click", () => accept(i));
      box.appendChild(row);
    });
  };

  // Current unfinished token: text between the last top-level separator and
  // the caret. Returns {start, end, text} or null.
  const currentPartial = () => {
    const sep = state.sepOpts ? state.sepOpts() : {};
    const text = promptEl.value;
    const caret = promptEl.selectionStart ?? text.length;
    let depth = 0;
    let start = 0;
    for (let i = 0; i < caret; i++) {
      const ch = text[i];
      if ("([{".includes(ch)) depth++;
      else if (")]}".includes(ch)) depth = Math.max(0, depth - 1);
      else if (depth === 0 && isSepChar(ch, sep)) start = i + 1;
    }
    const raw = text.slice(start, caret);
    const trimmed = raw.trim();
    if (!trimmed) return null;
    return { start: start + raw.indexOf(trimmed), end: caret, text: trimmed };
  };

  const query = async () => {
    const p = currentPartial();
    // Skip weights "(tag:1.2)" and absurdly long input.
    if (!p || p.text.includes(":") || p.text.length > 100) { closeBox(); return; }
    const mySeq = ++seq;
    try {
      const res = await api.fetchApi(
        `/prompt_tag_editor/suggest?dataset=${encodeURIComponent(dsSelect.value || "")}` +
        `&q=${encodeURIComponent(p.text)}&limit=50`);
      const data = await res.json().catch(() => null);
      if (!data || !data.ok || mySeq !== seq) return;
      const p2 = currentPartial();
      if (!p2 || p2.text !== p.text) return; // token changed meanwhile
      items = data.results || [];
      if (!items.length) { closeBox(); return; }
      active = 0;
      renderItems();
      // Must be visible before position(): measuring needs offsetWidth/Height.
      box.classList.add("open");
      position();
      open = true;
    } catch (err) { /* suggestions are best-effort */ }
  };
  const schedule = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(query, 160);
  };

  const accept = (i) => {
    const it = items[i];
    if (!it) return;
    const p = currentPartial();
    closeBox();
    if (!p) return;
    const text = promptEl.value;
    const inserted = it.name + ", ";
    const next = state.applyUnderscore
      ? state.applyUnderscore(text.slice(0, p.start) + inserted + text.slice(p.end))
      : text.slice(0, p.start) + inserted + text.slice(p.end);
    state.setDisplay(next);
    state.rebuildFromText(next);
    state.render();
    const caret = p.start + inserted.length;
    try { promptEl.setSelectionRange(caret, caret); } catch (err) { /* ignore */ }
    promptEl.focus();
    state.scheduleAuto(900);
  };

  const move = (d) => {
    if (!open || !items.length) return;
    active = (active + d + items.length) % items.length;
    renderItems();
    box.children[active]?.scrollIntoView({ block: "nearest" });
  };

  promptEl.addEventListener("keydown", (e) => {
    if (!open) return;
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter" || e.key === "Tab") {
      if (active >= 0) { e.preventDefault(); accept(active); }
    } else if (e.key === "Escape") { e.preventDefault(); closeBox(); }
  });

  promptEl.addEventListener("input", schedule);
  promptEl.addEventListener("scroll", () => { if (open) position(); });
  promptEl.addEventListener("blur", () => {
    setTimeout(() => { if (!box.matches(":hover")) closeBox(); }, 120);
  });

  // Dataset switcher (persisted via the hidden native widget).
  dsSelect.innerHTML = `<option value="">加载中…</option>`;
  state.applyDataset = () => {
    const saved = String(nativeDataset?.value || "");
    if ([...dsSelect.options].some(o => o.value === saved) && saved) dsSelect.value = saved;
  };
  api.fetchApi("/prompt_tag_editor/datasets")
    .then(r => r.json())
    .then(data => {
      const list = (data && data.datasets) || [];
      if (!list.length) {
        dsSelect.innerHTML = `<option value="">（data 目录无数据集）</option>`;
        return;
      }
      dsSelect.innerHTML = list
        .map(n => `<option value="${n}">${n.replace(/\.csv$/i, "")}</option>`).join("");
      state.applyDataset();
      if (!dsSelect.value && nativeDataset) nativeDataset.value = dsSelect.value = list[0];
    })
    .catch(() => { dsSelect.innerHTML = `<option value="">（数据集加载失败）</option>`; });
  dsSelect.addEventListener("change", () => {
    if (nativeDataset) nativeDataset.value = dsSelect.value;
    if (open) query();
  });
}

function build(node, opts = {}) {
  if (node.__pte) return;
  installStyle();

  const nativePrompt = hideWidget(node, "prompt");
  const nativeLang = hideWidget(node, "target_language");
  const nativeTranslated = hideWidget(node, "translated_prompt");
  const nativeState = hideWidget(node, "tags_state");
  const nativeDataset = hideWidget(node, "dataset");

  const root = document.createElement("div");
  root.className = "pte-root";
  // Layout: the prompt textarea is the ONLY flexible element (flex:1) — it
  // absorbs the extra slot height when the node is dragged taller; the
  // fixed block below keeps its content height regardless of node size.
  root.innerHTML = `
    <div class="pte-inner">
      <div class="pte-row">
        <button class="pte-fold" data-fold="prompt" type="button" title="折叠 / 展开">▾</button>
        <div class="pte-label">原始提示词</div>
        <label class="pte-auto" title="开启后，提示词中的所有下划线会替换成空格（取消勾选不会还原）">
          <input type="checkbox" class="pte-under-check" checked>下划线转空格</label>
        <label class="pte-auto" title="开启后，自动移除重复的标签（保留第一个）">
          <input type="checkbox" class="pte-dedup-check">自动去重</label>
        <label class="pte-auto pte-fmt-wrap" title="开启后，编辑标签会自动重排逗号和空格；取消勾选后保持当前排版（不会还原之前的格式）">
          <input type="checkbox" class="pte-fmt-check">自动换行</label>
        <select class="pte-ds-select" style="display:none" title="联想数据集（输入时匹配的词库）"></select>
      </div>
      <textarea class="pte-textarea" rows="3" placeholder="1girl, long hair, blue eyes, white dress..."></textarea>
      <div class="pte-suggest"></div>
      <div class="pte-fixed">
        <div class="pte-row">
          <button class="pte-fold" data-fold="orig" type="button" title="折叠 / 展开">▾</button>
          <div class="pte-label">Tags</div>
          <label class="pte-auto" title="勾选后，英文句号 . 也可以分隔标签">
            <input type="checkbox" class="pte-sep-dot-check">句点分隔</label>
          <label class="pte-auto" title="勾选后，中文逗号 ， 和句号 。 也可以分隔标签">
            <input type="checkbox" class="pte-sep-cn-check">中文逗号句号分隔</label>
        </div>
        <div class="pte-groups"></div>
        <div class="pte-box pte-original"></div>

        <div class="pte-row">
          <button class="pte-fold" data-fold="trans" type="button" title="折叠 / 展开">▾</button>
          <div class="pte-label">翻译结果 Tags</div>
          <label class="pte-auto" title="输入或修改标签后自动翻译">
            <input type="checkbox" class="pte-auto-check" checked>自动</label>
          <select class="pte-lang">${LANGS.map(([v, l]) =>
            `<option value="${v}">${l}</option>`).join("")}</select>
          <button class="pte-translate" type="button" title="翻译全部标签">↻</button>
        </div>
        <div class="pte-box pte-translated"></div>
        <div class="pte-status"></div>
        <div class="pte-hint">悬停：权重 / 分组 / 删除 · 拖动：排序 · 单击：停用 / 启用 · 双击：编辑</div>
      </div>
    </div>
  `;

  const inner = root.querySelector(".pte-inner");
  const fixedEl = root.querySelector(".pte-fixed");

  // Natural slot height = fixed content (tags/translation boxes + labels)
  // plus the textarea at its min-height, plus label margins/slack. With the
  // prompt section folded the textarea is display:none — only the label row
  // remains above the fixed block (~34px slack).
  const naturalSlot = () => (fixedEl.offsetHeight || 0) +
    (root.classList.contains("pte-f-prompt") ? 34 : 96);

  let overhead = 0;

  const widget = node.addDOMWidget?.("pte_editor", "PTE_EDITOR", root, {
    serialize: false,
    hideOnZoom: false,
    // PURE content height — getHeight must NEVER depend on node.size, not
    // even through a cached "user slot": computeSize() calls back into
    // getHeight, so any size-dependent return forms a ratchet
    // (size → getHeight → computeSize → setSize → afterResize → size …)
    // that inflates the node by the overhead error every cycle — the
    // clone/reload blow-up. The frontend stretches the element to the REAL
    // slot (h-full) regardless of what getHeight returns, so the textarea
    // still flexes when the user drags the node taller; the extra height
    // itself persists via the workflow's saved node.size.
    getMinHeight: () => naturalSlot(),
    getHeight: () => naturalSlot(),
  });
  if (widget) widget.serialize = false;

  // Header + hidden widgets + layout margins: measure once at build time
  // (single-shot, only used by the grow-only fitter below — never feeds
  // back into getHeight).
  overhead = Math.max(0,
    ((node.computeSize?.([node.size?.[0] ?? 420, 100])?.[1] ?? 0)) - naturalSlot());

  node.__pte = {
    root,
    inner,
    fixed: fixedEl,
    prompt: root.querySelector(".pte-textarea"),
    suggestBox: root.querySelector(".pte-suggest"),
    dataset: root.querySelector(".pte-ds-select"),
    original: root.querySelector(".pte-original"),
    translated: root.querySelector(".pte-translated"),
    lang: root.querySelector(".pte-lang"),
    groups: root.querySelector(".pte-groups"),
    underCheck: root.querySelector(".pte-under-check"),
    dedupCheck: root.querySelector(".pte-dedup-check"),
    fmtCheck: root.querySelector(".pte-fmt-check"),
    fmtWrap: root.querySelector(".pte-fmt-wrap"),
    sepDot: root.querySelector(".pte-sep-dot-check"),
    sepCn: root.querySelector(".pte-sep-cn-check"),
    autoCheck: root.querySelector(".pte-auto-check"),
    translateButton: root.querySelector(".pte-translate"),
    status: root.querySelector(".pte-status"),
    tags: [],
    dragIndex: null,
    suppressInput: false,
    translating: false,
    autoPending: false,
    widget,
  };

  const state = node.__pte;

  // The original editor has no dataset picker: the CSV lookup option only
  // exists on Plus, and the default is model translation ("Chinese").
  // "自动换行" is a Plus-only toggle too.
  if (!opts.suggest) {
    state.lang.querySelector(`option[value="${CSS.escape(CSV_LANG)}"]`)?.remove();
    state.lang.value = "Chinese";
    if (state.fmtWrap) state.fmtWrap.style.display = "none";
  }

  // ---- tag groups -----------------------------------------------------------
  // Tags may carry a group name (set in the hover popup). A group can be
  // hidden/shown with one click on its chip in the groups bar; hidden-group
  // tags behave exactly like disabled ones (excluded from text and output)
  // while keeping their own enabled state. Hidden groups persist via
  // node.properties.
  const hiddenGroups = () => new Set(node.properties?.pte_hidden_groups || []);

  // Group chips display order (persisted): saved order first (filtered to
  // groups that still exist), then any new groups by first appearance.
  const groupOrder = () => {
    const saved = Array.isArray(node.properties?.pte_group_order)
      ? node.properties.pte_group_order : [];
    const present = [...new Set(state.tags.map(t => t.group).filter(Boolean))];
    const ordered = saved.filter(n => present.includes(n));
    for (const n of present) if (!ordered.includes(n)) ordered.push(n);
    return ordered;
  };
  const saveGroupOrder = (order) => {
    node.properties = node.properties || {};
    node.properties.pte_group_order = [...order];
  };

  // Group layout rule: ungrouped tags keep their order at the front, then
  // every group forms one contiguous block at the end, blocks ordered by the
  // group chips (left to right). Stable: members keep their relative order.
  const arrangeGroups = () => {
    const order = groupOrder();
    const rank = new Map(order.map((n, i) => [n, i]));
    const key = (t) => (t.group && rank.has(t.group)) ? rank.get(t.group) : -1;
    state.tags = state.tags
      .map((t, i) => [t, i])
      .sort((a, b) => (key(a[0]) - key(b[0])) || (a[1] - b[1]))
      .map((p) => p[0]);
  };
  const effDisabled = (t) => !!t.disabled || (!!t.group && hiddenGroups().has(t.group));
  state.effDisabled = effDisabled;

  // Auto-dedup: remove repeated tags (same word, underscores/space
  // equivalent), keeping the first occurrence. Disabled tags are anchors and
  // stay untouched. Honors the 自动去重 toggle (default off, persisted).
  const dedupKey = (t) => String(t.text || "").replace(/_/g, " ").trim();
  const dedupFilter = (tags) => {
    if (!state.dedupCheck?.checked) return tags;
    const seen = new Set();
    const out = [];
    for (const t of tags) {
      if (effDisabled(t)) { out.push(t); continue; }
      const k = dedupKey(t);
      if (k && seen.has(k)) continue;
      if (k) seen.add(k);
      out.push(t);
    }
    return out;
  };
  state.dedupFilter = dedupFilter;
  const activeTags = () => state.tags.filter(t => !effDisabled(t));

  // Group editor dialog: pick a name and the member tags in one place.
  // oldName === "" creates a group; otherwise it renames / edits members and
  // offers a delete button.
  const openGroupDialog = (oldName) => {
    if (node.__pteGD) return; // one dialog at a time
    const overlay = document.createElement("div");
    overlay.className = "pte-gd-overlay";
    overlay.innerHTML = `
      <div class="pte-gd-dialog">
        <div class="pte-gd-title">${oldName ? "编辑分组" : "新建分组"}</div>
        <input class="pte-gd-name" type="text" placeholder="分组名">
        <div class="pte-gd-color-row">
          <span>组颜色</span>
          <input type="color" class="pte-gd-color" value="#4a9eff" title="作为分组标签和组内标签的背景颜色">
          <button class="pte-gd-color-clear" type="button">清除颜色</button>
        </div>
        <div class="pte-gd-hint">单击标签加入 / 移出该组（已在其他分组的标签不可选）</div>
        <div class="pte-gd-list"></div>
        <div class="pte-gd-foot">
          ${oldName ? `<button class="pte-gd-del" type="button">删除分组</button>` : `<span style="flex:1"></span>`}
          <button class="pte-gd-cancel" type="button">取消</button>
          <button class="pte-gd-save" type="button">保存</button>
        </div>
      </div>`;
    node.__pteGD = overlay;
    document.body.appendChild(overlay);

    const nameInput = overlay.querySelector(".pte-gd-name");
    const list = overlay.querySelector(".pte-gd-list");
    nameInput.value = oldName || "";

    // Custom group color: prefill the saved one (or the default), a 清除
    // button reverts to the theme color.
    const colorInput = overlay.querySelector(".pte-gd-color");
    const colorClear = overlay.querySelector(".pte-gd-color-clear");
    let colorCleared = false;
    const savedColor = groupColors(node)[oldName] || "";
    if (savedColor) colorInput.value = savedColor;
    colorClear.addEventListener("click", () => {
      colorCleared = true;
      colorInput.disabled = true;
      colorClear.textContent = "已清除";
    });
    colorInput.addEventListener("input", () => {
      colorCleared = false;
      colorInput.disabled = false;
      colorClear.textContent = "清除颜色";
    });

    // New group: start with nothing selected. Edit: preselect the members.
    const selected = new Set(oldName
      ? state.tags.filter(t => t.group === oldName).map(t => t.id)
      : []);
    for (const t of state.tags) {
      const chip = document.createElement("span");
      const text = under() ? String(t.text || "").replace(/_/g, " ") : String(t.text || "");
      // Group membership is exclusive: a tag already in ANOTHER group cannot
      // be selected here (it must be removed from that group first).
      const locked = !!(t.group && t.group !== oldName);
      chip.className = "pte-gd-tag" + (t.disabled ? " pte-dis" : "") +
        (locked ? " pte-gd-lock" : "");
      chip.textContent = text || "(空)";
      if (locked) chip.title = `已在分组「${t.group}」中，不能同时加入其他分组`;
      if (selected.has(t.id)) chip.classList.add("on");
      chip.addEventListener("click", () => {
        if (locked) return;
        if (selected.has(t.id)) selected.delete(t.id);
        else selected.add(t.id);
        chip.classList.toggle("on", selected.has(t.id));
      });
      list.appendChild(chip);
    }

    const close = () => {
      document.removeEventListener("keydown", onKey, true);
      overlay.remove();
      delete node.__pteGD;
    };
    const onKey = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
    };
    document.addEventListener("keydown", onKey, true);
    overlay.addEventListener("pointerdown", (e) => {
      if (e.target === overlay) close();
    });
    overlay.querySelector(".pte-gd-cancel").addEventListener("click", close);
    nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); overlay.querySelector(".pte-gd-save").click(); }
    });

    overlay.querySelector(".pte-gd-save").addEventListener("click", () => {
      const name = nameInput.value.trim();
      if (!name) { nameInput.focus(); return; }
      const hint = overlay.querySelector(".pte-gd-hint");
      // Creating an empty group is a no-op — require at least one tag.
      if (!oldName && !selected.size) {
        hint.textContent = "请先单击选择至少一个标签再保存";
        hint.style.color = "#e05252";
        hint.style.opacity = "1";
        return;
      }
      for (const t of state.tags) {
        if (selected.has(t.id)) t.group = name;
        else if (t.group === oldName) t.group = "";
      }
      // Renaming keeps the group's hidden/shown state under the new name.
      if (oldName && oldName !== name) {
        const hidden = hiddenGroups();
        if (hidden.delete(oldName)) hidden.add(name);
        node.properties = node.properties || {};
        node.properties.pte_hidden_groups = [...hidden];
        // The custom color follows the rename too.
        if (groupColors(node)[oldName]) setGroupColor(node, oldName, "");
      }
      setGroupColor(node, name, colorCleared ? "" : colorInput.value);
      close();
      // Membership may have changed while the group is hidden: sync the box,
      // and apply the group layout (move the block to the end, newlines).
      state.applyGroupLayout?.();
      state.render();
    });

    const delBtn = overlay.querySelector(".pte-gd-del");
    if (delBtn) delBtn.addEventListener("click", () => {
      for (const t of state.tags) {
        if (t.group === oldName) t.group = "";
      }
      const hidden = hiddenGroups();
      hidden.delete(oldName);
      node.properties = node.properties || {};
      node.properties.pte_hidden_groups = [...hidden];
      setGroupColor(node, oldName, "");
      close();
      state.syncDisabledToText?.();
      state.render();
    });

    nameInput.focus();
  };

  const renderGroups = () => {
    const row = state.groups;
    if (!row) return;
    row.replaceChildren();
    const newBtn = document.createElement("span");
    newBtn.className = "pte-g-new";
    newBtn.textContent = "＋ 新建分组";
    newBtn.title = "新建分组并选择成员标签";
    newBtn.addEventListener("click", () => openGroupDialog(""));
    row.appendChild(newBtn);
    // Chips render in the persisted group order (the drag order).
    const names = groupOrder();
    const hidden = hiddenGroups();
    for (const name of names) {
      const chip = document.createElement("span");
      chip.className = "pte-group-chip" + (hidden.has(name) ? " pte-off" : "");
      chip.dataset.gname = name;
      // Custom group color (picked in the group editor dialog).
      const gcolor = groupColors(node)[name];
      if (gcolor) {
        chip.style.background = gcolor;
        chip.style.color = readableTextColor(gcolor);
        chip.style.borderColor = gcolor;
      }
      chip.appendChild(document.createTextNode(name));
      const cnt = document.createElement("i");
      cnt.className = "pte-g-count";
      cnt.textContent = String(state.tags.filter(t => t.group === name).length);
      chip.appendChild(cnt);
      // Edit / delete, visible on hover. Nested buttons must not trigger the
      // chip's own show/hide toggle.
      const edit = document.createElement("span");
      edit.className = "pte-g-act";
      edit.textContent = "✎";
      edit.title = "编辑分组（重命名 / 增删成员）";
      edit.addEventListener("click", (e) => {
        e.stopPropagation();
        openGroupDialog(name);
      });
      const del = document.createElement("span");
      del.className = "pte-g-act";
      del.textContent = "✕";
      del.title = "删除分组（成员标签保留，仅移出分组）";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        for (const t of state.tags) {
          if (t.group === name) t.group = "";
        }
        const h = hiddenGroups();
        h.delete(name);
        node.properties = node.properties || {};
        node.properties.pte_hidden_groups = [...h];
        state.render();
      });
      chip.append(edit, del);
      chip.title = "点击显示 / 隐藏该组标签；长按拖动调整组顺序";
      // Long-press (~350ms) starts a chip drag to reorder the group blocks;
      // a plain click still toggles show/hide.
      let pressTimer = 0;
      let dragging = false;
      let dragged = false;
      let sx = 0;
      let sy = 0;
      chip.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        sx = e.clientX;
        sy = e.clientY;
        dragging = false;
        dragged = false;
        pressTimer = setTimeout(() => {
          dragging = true;
          chip.classList.add("pte-g-dragging");
          try { chip.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        }, 350);
      });
      chip.addEventListener("pointermove", (e) => {
        if (!dragging) {
          // Finger moved before the long-press fired: cancel the press.
          if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8) clearTimeout(pressTimer);
          return;
        }
        e.preventDefault();
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const target = el?.closest?.(".pte-group-chip");
        row.querySelectorAll(".pte-g-ins").forEach(x => x.classList.remove("pte-g-ins"));
        if (target && target !== chip) target.classList.add("pte-g-ins");
        chip.__pteDrop = (target && target !== chip) ? target : null;
        chip.__pteDropEnd = !target && el?.closest?.(".pte-groups") ? true : false;
      });
      chip.addEventListener("pointerup", () => {
        clearTimeout(pressTimer);
        if (!dragging) return;
        dragging = false;
        dragged = true;
        chip.classList.remove("pte-g-dragging");
        row.querySelectorAll(".pte-g-ins").forEach(x => x.classList.remove("pte-g-ins"));
        const target = chip.__pteDrop;
        const end = chip.__pteDropEnd;
        chip.__pteDrop = null;
        chip.__pteDropEnd = false;
        const order = groupOrder();
        const from = order.indexOf(name);
        if (target) {
          const toName = target.dataset.gname;
          const to = order.indexOf(toName);
          if (from >= 0 && to >= 0 && from !== to) {
            order.splice(from, 1);
            order.splice(order.indexOf(toName), 0, name);
            saveGroupOrder(order);
            state.applyGroupLayout?.();
            state.render();
          }
        } else if (end && from >= 0 && from !== order.length - 1) {
          order.splice(from, 1);
          order.push(name);
          saveGroupOrder(order);
          state.applyGroupLayout?.();
          state.render();
        }
      });
      chip.addEventListener("pointercancel", () => {
        clearTimeout(pressTimer);
        dragging = false;
        chip.classList.remove("pte-g-dragging");
        row.querySelectorAll(".pte-g-ins").forEach(x => x.classList.remove("pte-g-ins"));
      });
      chip.addEventListener("click", () => {
        if (dragged) return; // a drag ending over the chip is not a click
        const h = hiddenGroups();
        if (h.has(name)) h.delete(name); else h.add(name);
        node.properties = node.properties || {};
        node.properties.pte_hidden_groups = [...h];
        // Cut the group's slices out of the prompt box on hide (format off),
        // put them back on show.
        state.syncDisabledToText?.();
        state.render();
      });
      row.appendChild(chip);
    }
  };
  state.renderGroups = renderGroups;

  // Underscore→space is DESTRUCTIVE: checking it converts every underscore
  // in the prompt and tag texts to a space for good; unchecking does not
  // restore anything. While checked, eff() is kept as a safety net for text
  // typed or loaded in before the conversion handler runs.
  const under = () => !!state.underCheck?.checked;
  const eff = (s) => (under() ? String(s || "").replace(/_/g, " ") : String(s || ""));

  // Grow-only content fit. Two guards against the load/clone inflation:
  // (1) width must be stable across a frame before any fit — right after
  // attachment the container can briefly be narrow, wrapping every tag
  // onto its own line;
  // (2) a big single jump (>120px — a legit edit adds one ~28px row) is
  // only committed after a settle delay re-measures the SAME value. A
  // transient wrapped layout converges to the unwrapped height and the
  // jump never happens; genuinely tall content passes unchanged.
  let lastFitWidth = -1;
  let fitRaf = 0;
  let fitConfirmTimer = 0;
  let lastConfirmedWant = 0;
  const fitNodeSize = () => {
    if (!node.graph || !node.size) return;
    const w = fixedEl.clientWidth;
    if (!w) return; // not attached / not laid out yet
    if (w !== lastFitWidth) {
      lastFitWidth = w;
      cancelAnimationFrame(fitRaf);
      fitRaf = requestAnimationFrame(() => {
        fitRaf = 0;
        fitNodeSize();
      });
      return; // width still settling — re-check next frame
    }
    const want = naturalSlot() + overhead;
    if (want <= node.size[1] + 2) {
      lastConfirmedWant = 0;
      return; // grow-only: nothing to do
    }
    if (want - node.size[1] > 120 && Math.abs(want - lastConfirmedWant) > 8) {
      // Suspiciously large jump — wait for layout to fully settle, then
      // re-measure. If the value survives (within a few px of the previous
      // read — font subpixel rendering can make it oscillate by 1-2px),
      // it's real and gets committed.
      lastConfirmedWant = want;
      clearTimeout(fitConfirmTimer);
      fitConfirmTimer = setTimeout(() => {
        fitConfirmTimer = 0;
        fitNodeSize();
      }, 80);
      return;
    }
    lastConfirmedWant = 0;
    node.setSize?.([node.size[0], want]);
    node.setDirtyCanvas?.(true, true);
  };
  state.fitNodeSize = fitNodeSize;

  let fitPending = false;
  const ro = new ResizeObserver(() => {
    if (fitPending) return;
    fitPending = true;
    requestAnimationFrame(() => {
      fitPending = false;
      fitNodeSize();
    });
  });
  // Observe the fixed block (natural height): inner is stretched to the
  // slot, so only changes inside .pte-fixed mean the content really grew.
  ro.observe(fixedEl);

  // Push current tags/translations into the native (hidden) value widgets.
  // Writing .value goes through the widget's own setter, which updates the
  // frontend widget store (options.setValue) used by queue/save.
  // `text` is the effective (underscore-converted) tag body WITHOUT weight
  // wrapping — the weight lives in the weight field so reloads never stack
  // another "(...:1.25)" layer.
  const tagsStateJson = () => JSON.stringify(state.tags.map(t => ({
    text: eff(t.text),
    translation: t.translation || "",
    weight: Number(t.weight) || 1,
    disabled: !!t.disabled,
    group: t.group || "",
  })));

  // Programmatic textarea writes must not yank the caret to the end. Assigning
  // .value resets the caret, so remember it: caret at the end stays at the end
  // (e.g. a trailing ", " appended while typing), a caret mid-text stays put
  // when everything before it is unchanged, and only genuinely different
  // rewrites (workflow reloads) drop to the end.
  const setPromptText = (text) => {
    const el = state.prompt;
    const old = el.value;
    if (old === text) return;
    const s = el.selectionStart;
    const e2 = el.selectionEnd;
    const focused = document.activeElement === el;
    el.value = text;
    if (!focused || s == null || e2 == null) return;
    const mapPos = (p) => (p === old.length ? text.length
      : text.startsWith(old.slice(0, p)) ? p : text.length);
    try { el.setSelectionRange(mapPos(s), mapPos(e2)); } catch (err) { /* ignore */ }
  };

  state.lastDisplay = "";
  const setDisplay = (text) => {
    state.suppressInput = true;
    setPromptText(text);
    state.suppressInput = false;
    state.lastDisplay = text;
  };
  state.setDisplay = setDisplay;

  // "自动换行"（仅 Plus）：开启时标签操作会把规范化文本写回提示词输入框；
  // 关闭后不再重写输入框——当前是什么样就保持什么样（破坏性，取消不还原）。
  const autoFormat = () => !state.fmtCheck || state.fmtCheck.checked;

  // Extra separators (both nodes, persisted via node.properties).
  const sepOpts = () => ({ dot: !!state.sepDot?.checked, cn: !!state.sepCn?.checked });
  state.sepOpts = sepOpts;

  // Rewrite the prompt box when the "自动换行" toggle turns ON (canonical
  // serialization). Turning it OFF keeps the current text untouched.
  const redrawPrompt = () => {
    if (autoFormat()) {
      setDisplay(serialize(activeTags(), under()) +
        trailingSeparator(state.prompt.value, sepOpts()));
    }
  };

  // Group layout application: sort the tags per the layout rule, persist the
  // chip order, then sync the prompt box — canonical rewrite (which carries
  // the group newlines via serialize) when 自动调换行 is on, alignment rebuild
  // (which inserts the group newlines itself) when off.
  state.applyGroupLayout = () => {
    arrangeGroups();
    saveGroupOrder(groupOrder());
    if (autoFormat()) redrawPrompt();
    else state.syncDisabledToText?.();
  };

  // ---- surgical text edits (format off) ------------------------------------
  // Disabling / enabling / deleting a tag, or hiding / showing a group,
  // updates the prompt box in place: the as-typed slice of every affected tag
  // is cut out (with one separator) or put back, without reformatting the
  // rest. The rebuild aligns the current text with the tag list by ORDER +
  // CONTENT (never by position-free indexOf), so duplicate tags and repeated
  // hide/show cycles cannot pair a slice with the wrong tag instance — and
  // already-fused leftovers are dropped instead of propagated.
  // parsePrompt records each tag's as-typed slice (tag.slice).
  state.syncDisabledToText = (removedTag) => { // removedTag: handled by drop
    if (autoFormat()) return; // format on: syncText rewrites canonically
    const text = String(state.prompt.value ?? "");
    if (!text.trim()) {
      // All tags may have been disabled/hidden, which emptied the box. When
      // one is enabled again there is no text slice to re-insert surgically,
      // so rebuild from the currently active tags instead of leaving the box
      // empty (an empty box + active tags would let the next keystroke
      // replace the whole tag list).
      const rebuilt = serialize(activeTags(), under());
      if (rebuilt) {
        setPromptText(rebuilt);
        state.lastDisplay = rebuilt;
      }
      return;
    }

    // 1) Split the text into as-typed slices + the raw separator after each.
    // The split set is FIXED (not sepOpts()): the text may contain separators
    // typed while the toggle states were different, and dropping them as
    // "unclaimed" slices would silently delete user content. Half-width "."
    // is only a separator while the period toggle is on (decimals like 1.5
    // stay intact otherwise).
    const parts = [];
    {
      const seps = ",，。．" + (state.sepDot?.checked ? "." : "");
      let buf = "";
      let depth = 0;
      let i = 0;
      const n = text.length;
      while (i < n) {
        const ch = text[i];
        if ("([{".includes(ch)) depth++;
        else if (")]}".includes(ch)) depth = Math.max(0, depth - 1);
        if (depth === 0 && seps.includes(ch)) {
          const s = buf.trim();
          buf = "";
          // Gather the raw separator run (separators + spaces) as typed.
          let sep = ch;
          i++;
          while (i < n && (seps.includes(text[i]) || /\s/.test(text[i]))) {
            sep += text[i];
            i++;
          }
          if (s) parts.push({ slice: s, sepAfter: sep });
          continue;
        }
        buf += ch;
        i++;
      }
      const s = buf.trim();
      if (s) parts.push({ slice: s, sepAfter: "" });
    }

    // 2) Align enabled tags with parsed slices in order (content-checked).
    const bodyOf = (slice) => String(parseTag(slice).text || "").trim();
    const matches = (slice, tag) => {
      const s = bodyOf(slice);
      const tt = String(tag.text || "").trim();
      const st = String(tag.slice || "").trim();
      return s === tt || slice === st || (!!st && s === bodyOf(st));
    };
    const consumed = new Array(parts.length).fill(false);
    const outSlice = new Map(); // tag -> {slice, sepAfter} | null = insert
    const disp = (s) => (under() ? String(s || "").replace(/_/g, " ") : String(s || ""));
    // Keep a matched slice's weight in sync with the tag object. The popup
    // weight editor changes tag.weight without touching the text slice, so
    // without this the string box keeps showing the old "(tag:1.20)".
    const withWeight = (slice, t) => {
      const w = Number(t.weight) || 1;
      const parsedSlice = parseTag(slice);
      if (Math.abs(w - (Number(parsedSlice.weight) || 1)) < 1e-6) return slice;
      const inner = disp(String(parsedSlice.text || "")).trim() || slice;
      return Math.abs(w - 1) >= 1e-6 ? `(${inner}:${fmtWeight(w)})` : inner;
    };
    for (const t of state.tags) {
      if (effDisabled(t)) continue;
      let hit = -1;
      for (let j = 0; j < parts.length; j++) {
        if (!consumed[j] && matches(parts[j].slice, t)) { hit = j; break; }
      }
      if (hit >= 0) {
        consumed[hit] = true;
        outSlice.set(t, {
          slice: withWeight(parts[hit].slice, t),
          sepAfter: parts[hit].sepAfter,
        });
      } else {
        outSlice.set(t, null);
      }
    }

    // 3) Rebuild: emit the enabled tags in list order. Parsed slices keep
    // their as-typed trailing separators (so the user's spacing survives);
    // re-inserted tags join with ", ". Unclaimed leftovers (corrupt or
    // deleted tags) fall out naturally.
    let out = "";
    let first = true;
    let lastGroup = null;
    for (const t of state.tags) {
      if (effDisabled(t)) continue;
      const info = outSlice.get(t);
      if (info === undefined) continue;
      let slice;
      let sepAfter;
      if (info) {
        slice = info.slice;
        sepAfter = info.sepAfter;
      } else {
        slice = disp(String(t.slice || t.text || "")).trim();
        if (!slice) continue;
        // Re-inserted slice: reflect the CURRENT weight (the stored slice may
        // predate a popup weight change that never reached the text). Keep
        // the stored form when its own weight already matches the tag.
        slice = withWeight(slice, t);
        sepAfter = ", ";
      }
      // Group boundary: break the line before a new group block unless the
      // text already ends with a newline there.
      const g = t.group || null;
      if (g && g !== lastGroup && !first && !/\n$/.test(out)) {
        out = out.replace(/[ \t]+$/, "") + "\n";
      }
      // Ensure a separator between consecutive emitted slices: a parsed
      // slice inherits the separator the previous emitted slice carried;
      // re-inserted slices and slices moved to a position whose predecessor
      // was the original last slice (sepAfter "") need one added.
      if (!first && !/[\s,，。．]$/.test(out)) out += ", ";
      out += slice + sepAfter;
      lastGroup = g;
      first = false;
    }

    if (out !== text) {
      setPromptText(out);
      state.lastDisplay = out;
    }
    // Refresh the slices so later cuts/inserts use the current text.
    for (const t of state.tags) {
      const info = outSlice.get(t);
      if (info) t.slice = info.slice;
      else if (info === null) {
        t.slice = disp(String(t.slice || t.text || "")).trim();
      }
    }
  };

  // Push values to the hidden native widgets. On the new Vue-based frontend
  // assigning .value fires the widget callback SYNCHRONOUSLY, so every push
  // must be flagged — otherwise our callback renders again, pushes again…
  // → "Maximum call stack size exceeded".
  let pushingNative = false;
  const pushNative = () => {
    pushingNative = true;
    try {
      if (nativePrompt) nativePrompt.value = serialize(activeTags(), under());
      if (nativeTranslated) nativeTranslated.value = serializeTranslations(state.tags, effDisabled);
      if (nativeState) nativeState.value = tagsStateJson();
    } finally {
      pushingNative = false;
    }
  };

  state.syncText = () => {
    const base = serialize(activeTags(), under());
    // Safety net for the all-hidden → re-enable case: if the box is empty
    // while tags are active, restore the canonical text. Otherwise typing in
    // the empty box would be parsed as a fresh list and wipe the tags.
    if (!state.prompt.value.trim() && base) {
      setDisplay(base);
      state.lastDisplay = base;
    }
    if (autoFormat()) {
      const text = base + trailingSeparator(state.prompt.value, sepOpts());
      if (state.prompt.value !== text) setDisplay(text);
      state.lastDisplay = state.prompt.value;
    }
    pushNative();
  };

  // Rebuild tags from textarea text. Disabled tags are no longer part of
  // the text, but they must STAY at their original relative positions: they
  // act as anchors, and the freshly parsed tags are distributed into the
  // gaps around them (proportional to how many tags each gap held before).
  // Re-typing the same text re-enables a disabled tag (its anchor is then
  // dropped in favour of the parsed copy at the typed position).
  state.rebuildFromText = (text) => {
    let parsed = parsePrompt(text, sepOpts());
    const old = state.tags;
    // Carry translations / groups (and popup weights that never reached the
    // text) over from the old tag instances, matched by ORDER + text so
    // duplicate tags keep their own metadata. Without this, every keystroke
    // in the prompt box would wipe groups and translations.
    const pool = new Map(); // display text -> [old tags in order]
    for (const t of old) {
      const k = eff(t.text).trim();
      if (!k) continue;
      if (!pool.has(k)) pool.set(k, []);
      pool.get(k).push(t);
    }
    for (const p of parsed) {
      const arr = pool.get(eff(p.text).trim());
      const src = arr && arr.length ? arr.shift() : null;
      if (!src) continue;
      p.translation = src.translation || "";
      p.group = src.group || "";
      if (Math.abs(p.weight - 1) < 1e-6 && Math.abs(src.weight - 1) >= 1e-6) {
        p.weight = src.weight;
      }
    }
    // Auto-dedup: drop repeated words (the first one wins) before the
    // disabled-tag anchors are computed.
    parsed = dedupFilter(parsed);
    // Compare in display form: tags keep raw text (underscores) while the
    // textarea shows the converted form when the toggle is on.
    const parsedTexts = new Set(parsed.map(p => eff(p.text).trim()));
    const anchors = new Set(old.filter(t =>
      effDisabled(t) && !parsedTexts.has(eff(t.text).trim())));

    if (!anchors.size) { state.tags = parsed; return; }

    // Weight of each gap = number of replaceable (non-anchor) tags it held.
    const gaps = [];
    let cur = 0;
    for (const t of old) {
      if (anchors.has(t)) { gaps.push(cur); cur = 0; }
      else cur++;
    }
    gaps.push(cur);

    const total = gaps.reduce((a, b) => a + b, 0);
    let shares;
    if (!total) {
      // Everything was disabled: keep anchors, append the new text after.
      shares = gaps.map((_, i) => (i === gaps.length - 1 ? parsed.length : 0));
    } else {
      shares = gaps.map(g => Math.floor(parsed.length * g / total));
      const idx = gaps.map((g, i) => ({ i, frac: (parsed.length * g / total) % 1 }))
        .sort((a, b) => b.frac - a.frac || a.i - b.i);
      const rema = parsed.length - shares.reduce((a, b) => a + b, 0);
      for (let k = 0; k < rema; k++) shares[idx[k].i]++;
    }

    const out = [];
    let p = 0, gi = 0;
    for (const t of old) {
      if (!anchors.has(t)) continue;
      const n = shares[gi++] || 0;
      for (let k = 0; k < n && p < parsed.length; k++) {
        out.push(parsed[p++]);
      }
      out.push(t);
    }
    while (p < parsed.length) out.push(parsed[p++]);
    state.tags = out;
  };

  // NEVER put tags into the DOM until the widget container has a stable
  // width. The frontend's arrange() (runs on every canvas draw,
  // expandToFitContent, never shrinks) sizes the node from our
  // getMinHeight() — i.e. from the CURRENT DOM. A transient narrow layout
  // during workflow load/clone wraps every tag onto its own line, and that
  // inflated measurement gets locked into the node height (the 981/2094px
  // blow-up). With empty boxes the measured minimum stays small, so the
  // transient has nothing to poison; tags render one frame after the width
  // settles and everything measures correctly from then on.
  let lastDomWidth = -1;
  let pendingRender = null;
  const domSettled = () => {
    const w = root.isConnected ? root.clientWidth : 0;
    if (!w) return false;
    if (w !== lastDomWidth) {
      lastDomWidth = w;
      return false;
    }
    return true;
  };

  state.render = (opts = {}) => {
    if (!domSettled()) {
      // Stop retrying once the node is gone from the graph, or the loop
      // would spin forever on a detached element.
      if (node.graph && !pendingRender) {
        pendingRender = requestAnimationFrame(() => {
          pendingRender = null;
          state.render(opts);
        });
      }
      return;
    }
    state.original.replaceChildren();
    state.translated.replaceChildren();
    renderGroups();

    state.tags.forEach((tag, i) => {
      state.original.appendChild(createTag(node, tag, i, false));
      state.translated.appendChild(createTag(node, tag, i, true));
    });

    if (opts.keepRaw || !autoFormat()) {
      // Keep the textarea exactly as typed; only push values to hidden
      // widgets (the prompt widget gets the canonical serialized text so
      // save/load stays consistent even with a trailing comma mid-typing).
      pushNative();
    } else {
      state.syncText();
    }
    fitNodeSize();
    node.setDirtyCanvas?.(true, true);
  };

  const setStatus = (text) => {
    if (state.status) state.status.textContent = text || "";
  };

  // ---- translation ------------------------------------------------------
  const doTranslate = async () => {
    if (state.translating || !state.tags.length) return;
    state.translating = true;
    const button = state.translateButton;
    button.disabled = true;
    button.textContent = "…";
    setStatus("翻译中…");

    // While the request runs, surface model download progress if any.
    const dlTimer = setInterval(async () => {
      try {
        const res = await api.fetchApi("/prompt_tag_editor/status");
        const s = await res.json();
        if (s.download?.downloading) {
          const mb = n => (n / 1048576).toFixed(0);
          setStatus(`正在下载翻译模型… ${mb(s.download.downloaded)}/${mb(s.download.total)} MB`);
        }
      } catch (err) { /* status polling is best-effort */ }
    }, 1000);

    try {
      const response = await api.fetchApi("/prompt_tag_editor/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_language: state.lang.value,
          dataset: state.dataset?.value || "",
          // Translation always sees spaces — underscores are a display/input
          // convenience, not something the model or lookup needs.
          tags: state.tags.map(t => ({ text: String(t.text || "").replace(/_/g, " ") })),
        }),
      });

      const data = await response.json().catch(() => ({}));
      console.log("[PromptTagEditor] translate response:", data);
      if (!response.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${response.status} ${response.statusText}`);
      }

      let filled = 0;
      state.tags.forEach((tag, i) => {
        const tr = String(data.translations?.[i] ?? "").trim();
        tag.translation = tr;
        if (tr) filled++;
      });
      state.render();
      const mode = state.lang.value === CSV_LANG ? "（词库）" : "";
      setStatus(`翻译完成${mode} · ${filled}/${state.tags.length} 个标签`);
    } catch (err) {
      console.error("[PromptTagEditor]", err);
      setStatus("翻译失败：" + err.message);
      window.alert("翻译失败：\n" + err.message);
    } finally {
      clearInterval(dlTimer);
      state.translating = false;
      button.disabled = false;
      button.textContent = "↻";
      if (state.autoPending) {
        state.autoPending = false;
        scheduleAuto(200);
      }
    }
  };

  let autoTimer = null;
  const scheduleAuto = (delay = 900) => {
    if (autoTimer) clearTimeout(autoTimer);
    if (!state.autoCheck?.checked || !state.tags.length) return;
    autoTimer = setTimeout(() => {
      autoTimer = null;
      if (state.translating) {
        state.autoPending = true;
        return;
      }
      const hasMissing = state.tags.some(t => !effDisabled(t) && !(t.translation || "").trim());
      if (hasMissing) doTranslate();
    }, delay);
  };
  state.scheduleAuto = scheduleAuto;

  // ---- auto dedup toggle ----------------------------------------------------
  // When checked, repeated words are removed automatically (typing, paste,
  // suggestion inserts) and checking it removes existing duplicates at once.
  // Default off; the choice persists via node.properties.
  const dedupCheck = state.dedupCheck;
  dedupCheck.checked = node.properties?.pte_dedup ?? false;
  dedupCheck?.addEventListener("change", () => {
    node.properties = node.properties || {};
    node.properties.pte_dedup = dedupCheck.checked;
    if (dedupCheck.checked) {
      const before = state.tags.length;
      state.tags = state.dedupFilter(state.tags);
      if (state.tags.length !== before) {
        if (autoFormat()) redrawPrompt();
        else state.syncDisabledToText?.();
      }
    }
    state.render();
    scheduleAuto(900);
  });

  // ---- underscore → space toggle -----------------------------------------
  // Destructive: when checked, every underscore in the prompt and in the tag
  // texts is replaced by a space right away (and anything typed later too).
  // Unchecking does NOT restore the underscores — what's shown is what stays.
  const underCheck = state.underCheck;
  // Default ON for new nodes; the choice persists via node.properties.
  underCheck.checked = node.properties?.pte_under ?? true;
  const applyUnderscore = (text) =>
    (underCheck?.checked ? String(text).replace(/_/g, " ") : String(text));
  state.applyUnderscore = applyUnderscore;
  underCheck?.addEventListener("change", () => {
    node.properties = node.properties || {};
    node.properties.pte_under = underCheck.checked;
    if (underCheck.checked) {
      const t = state.prompt.value.replace(/_/g, " ");
      setPromptText(t);
      state.rebuildFromText(t);
      state.tags.forEach(tg => { tg.text = String(tg.text || "").replace(/_/g, " "); });
    }
    state.render();
    scheduleAuto(900);
  });

  // ---- auto format toggle (Plus only) -------------------------------------
  // Persisted via node.properties so the choice survives workflow save/load.
  const fmtCheck = state.fmtCheck;
  if (fmtCheck) {
    fmtCheck.checked = node.properties?.pte_auto_format === true;
    fmtCheck.addEventListener("change", () => {
      node.properties = node.properties || {};
      node.properties.pte_auto_format = fmtCheck.checked;
      // Turning it ON reformats the prompt canonically; turning it OFF keeps
      // the current text as-is (destructive — no way back to a former format).
      redrawPrompt();
      state.render();
    });
  }

  // ---- extra separators: "." and "，。"(persisted via node.properties) -----
  const wireSep = (check, key, def = false) => {
    if (!check) return;
    check.checked = node.properties?.[key] ?? def;
    check.addEventListener("change", () => {
      node.properties = node.properties || {};
      node.properties[key] = check.checked;
      // Re-split the prompt with the new separator set.
      state.rebuildFromText(state.prompt.value);
      state.render();
      scheduleAuto(900);
    });
  };
  wireSep(state.sepDot, "pte_sep_dot", true);
  wireSep(state.sepCn, "pte_sep_cn");

  // ---- fold / collapse ------------------------------------------------------
  // Each section (prompt / tags / translated) folds independently via the ▾
  // button in its label row; the choice persists via node.properties.
  const FOLD_KEYS = { prompt: "pte_fold_prompt", orig: "pte_fold_orig", trans: "pte_fold_trans" };
  const applyFolds = () => {
    for (const [key, prop] of Object.entries(FOLD_KEYS)) {
      const off = node.properties?.[prop] === true;
      root.classList.toggle(`pte-f-${key}`, off);
      const btn = root.querySelector(`.pte-fold[data-fold="${key}"]`);
      if (btn) btn.textContent = off ? "▸" : "▾";
    }
  };
  root.querySelectorAll(".pte-fold").forEach(btn => {
    btn.addEventListener("click", () => {
      const prop = FOLD_KEYS[btn.dataset.fold];
      if (!prop) return;
      node.properties = node.properties || {};
      node.properties[prop] = !(node.properties[prop] === true);
      applyFolds();
      // Folding changes the natural content height in BOTH directions — the
      // grow-only fitter refuses to shrink, so resize directly.
      requestAnimationFrame(() => {
        if (!node.graph || !node.size) return;
        const w = fixedEl.clientWidth;
        if (!w) return;
        node.setSize?.([node.size[0], naturalSlot() + overhead]);
        node.setDirtyCanvas?.(true, true);
      });
    });
  });
  applyFolds();

  if (opts.suggest) setupSuggest(node, state, nativeDataset);

  state.translateButton.addEventListener("click", () => doTranslate());
  state.lang.addEventListener("change", () => {
    if (nativeLang) nativeLang.value = state.lang.value;
    state.tags.forEach(t => { t.translation = ""; });
    state.render();
    if (state.lang.value === CSV_LANG) {
      // CSV lookup never needs the model — free its memory/VRAM.
      api.fetchApi("/prompt_tag_editor/unload_model", { method: "POST" })
        .catch(() => { /* best-effort */ });
    }
    scheduleAuto(300);
  });
  state.autoCheck?.addEventListener("change", () => {
    if (state.autoCheck.checked) scheduleAuto(200);
  });

  // Typing: parse the typed text directly (the textarea is always the
  // source of truth — no hidden baseline).
  state.prompt.addEventListener("input", () => {
    if (state.suppressInput) return;
    let v = state.prompt.value;
    if (under()) {
      const c = v.replace(/_/g, " ");
      if (c !== v) { setPromptText(c); v = c; }
    }
    state.rebuildFromText(v);
    state.render({ keepRaw: true });
    state.lastDisplay = v;
    scheduleAuto(900);
  });

  // External value changes (e.g. workflow load) → resync the editor.
  if (nativePrompt) {
    nativePrompt.callback = (v) => {
      if (pushingNative) return; // synchronous echo of our own push
      let text = applyUnderscore(String(v ?? ""));
      // Assigning the native widget's value echoes back through this
      // callback. Ignore echoes describing the tags we already have (e.g.
      // the canonical text pushed while typing), otherwise the rewrite
      // would eat spaces/trailing commas mid-edit. Group-boundary newlines
      // are flattened out: fresh parses carry no group metadata, so the
      // serialized forms differ by those newlines only.
      const flat = (s) => String(s).replace(/\n/g, " ");
      if (flat(serialize(parsePrompt(text, sepOpts()), under())) ===
          flat(serialize(activeTags(), under()))) return;
      state.suppressInput = true;
      setPromptText(text);
      state.suppressInput = false;
      state.rebuildFromText(text);
      state.render();
      scheduleAuto(900);
    };
  }

  // Initial sync from the native widgets + re-sync after workflow loads.
  const resyncFromNative = () => {
    const text = String(nativePrompt?.value ?? "");
    let saved = null;
    try { saved = JSON.parse(nativeState?.value || "null"); } catch (err) { saved = null; }

    const hidden = hiddenGroups();
    const savedActive = Array.isArray(saved)
      ? saved.filter(t => t && typeof t === "object" &&
          !t.disabled && !(t.group && hidden.has(t.group)))
      : [];
    // Compare with group-boundary newlines flattened out: the serialized
    // form breaks lines between group blocks while the prompt text may or
    // may not carry them.
    const flat = (s) => String(s).replace(/\n/g, " ");
    if (Array.isArray(saved) &&
        flat(serialize(savedActive, under())) ===
        flat(serialize(parsePrompt(text, sepOpts()), under()))) {
      // tags_state matches the prompt text: restore the full editor state
      // (order, weights, translations and disabled flags). `text` holds the
      // tag body WITHOUT weight wrapping (weights live in the weight field) —
      // never promote a weight-wrapped form back into the tag text, or each
      // save/load round-trip would stack another "(...:1.25)" layer.
      state.tags = saved
        .filter(t => t && typeof t === "object")
        .map(t => {
          let body = String(t.text ?? "");
          const w = Number(t.weight) || 1;
          // Legacy saves (<=1.6.1) could carry a weight-wrapped text (even
          // stacked, e.g. "((x:1.25):1.25)"); unwrap every layer whose
          // implied weight matches the saved weight so it is not applied
          // twice on the next serialize.
          for (let guard = 0; guard < 5; guard++) {
            const implied = parseTag(body);
            if (implied.text !== body && Math.abs(implied.weight - w) < 1e-6) {
              body = implied.text;
            } else break;
          }
          return {
            id: uid(),
            text: body,
            translation: String(t.translation ?? ""),
            weight: w,
            disabled: !!t.disabled,
            group: String(t.group ?? ""),
          };
        });
    } else {
      // External/legacy prompt text: parse it fresh.
      state.tags = parsePrompt(text, sepOpts());
    }
    state.suppressInput = true;
    state.prompt.value = text;
    state.suppressInput = false;
    state.lastDisplay = state.prompt.value;
    // Migrate groups created before this feature (or by other means) to the
    // layout rule: each group as one block at the end, chips left→right, a
    // newline before each block. The canonical serializer carries the
    // newlines, so this works with 自动调换行 on or off.
    if (state.tags.some(t => t.group)) {
      arrangeGroups();
      saveGroupOrder(groupOrder());
      state.prompt.value = serialize(
        state.tags.filter(t => !effDisabled(t)), under());
      state.lastDisplay = state.prompt.value;
    }
    if (nativeLang && nativeLang.value &&
        [...state.lang.options].some(o => o.value === nativeLang.value)) {
      state.lang.value = nativeLang.value;
    }
    state.render();
    scheduleAuto(1200);
  };
  resyncFromNative();

  const origConfigure = node.onConfigure;
  node.onConfigure = function () {
    origConfigure?.apply(this, arguments);
    // nodeCreated ran before the workflow's properties were applied, so
    // restore the toggles here.
    if (fmtCheck) fmtCheck.checked = this.properties?.pte_auto_format === true;
    if (state.sepDot) state.sepDot.checked = this.properties?.pte_sep_dot ?? true;
    if (state.sepCn) state.sepCn.checked = this.properties?.pte_sep_cn === true;
    if (underCheck) underCheck.checked = this.properties?.pte_under ?? true;
    if (state.dedupCheck) state.dedupCheck.checked = this.properties?.pte_dedup ?? false;
    applyFolds();
    resyncFromNative();
    state.applyDataset?.();
  };

  // Wide enough for the toolbar row (label + three chip toggles + dataset
  // select) on one line.
  if (node.size && node.size[0] < 550) {
    node.setSize?.([550, node.size[1]]);
  }
  requestAnimationFrame(() => fitNodeSize());
}

// ---- file path picker (Load Image From Path) ------------------------------

// Open the server-side folder browser overlay. `onPick(fullPath)` is called
// when the user clicks an image file.
function openBrowseDialog(onPick) {
  const overlay = document.createElement("div");
  overlay.className = "pte-fp-overlay";
  overlay.innerHTML = `
    <div class="pte-fp-dialog">
      <div class="pte-fp-head">
        <button class="pte-fp-btn pte-fp-up" type="button" title="上级目录">↑</button>
        <div class="pte-fp-path"></div>
        <button class="pte-fp-btn pte-fp-close" type="button" title="关闭">×</button>
      </div>
      <div class="pte-fp-list"><div class="pte-fp-item">加载中…</div></div>
      <div class="pte-fp-foot">单击文件夹进入 · 单击图片文件选择 · Esc 关闭</div>
    </div>`;
  const list = overlay.querySelector(".pte-fp-list");
  const pathEl = overlay.querySelector(".pte-fp-path");
  const upBtn = overlay.querySelector(".pte-fp-up");
  document.body.appendChild(overlay);

  const close = () => {
    document.removeEventListener("keydown", onKey, true);
    overlay.remove();
  };
  const onKey = (e) => {
    if (e.key === "Escape") { e.stopPropagation(); close(); }
  };
  document.addEventListener("keydown", onKey, true);
  overlay.addEventListener("pointerdown", (e) => {
    if (e.target === overlay) close();
  });
  overlay.querySelector(".pte-fp-close").addEventListener("click", close);

  const addItem = (ico, name, title, onclick) => {
    const item = document.createElement("div");
    item.className = "pte-fp-item";
    const icon = document.createElement("span");
    icon.className = "pte-fp-ico";
    icon.textContent = ico;
    const label = document.createElement("span");
    label.className = "pte-fp-name";
    label.textContent = name;
    item.append(icon, label);
    item.title = title;
    item.onclick = onclick;
    list.appendChild(item);
  };

  const show = async (path) => {
    pathEl.textContent = "加载中…";
    list.replaceChildren();
    const loading = document.createElement("div");
    loading.className = "pte-fp-item";
    loading.textContent = "加载中…";
    list.appendChild(loading);
    try {
      const q = path ? `?path=${encodeURIComponent(path)}` : "";
      const res = await api.fetchApi(`/prompt_tag_editor/browse${q}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      pathEl.textContent = data.path;
      pathEl.title = data.path;
      upBtn.disabled = !data.parent;
      upBtn.onclick = () => show(data.parent);
      list.replaceChildren();
      for (const d of data.dirs) {
        addItem("📁", d.name, d.path, () => show(d.path));
      }
      for (const f of data.files) {
        addItem("🖼", f.name, f.path, () => { close(); onPick(f.path); });
      }
      if (!list.children.length) {
        addItem("·", "（空文件夹）", "", null);
      }
    } catch (err) {
      list.replaceChildren();
      addItem("⚠", "加载失败：" + err.message, "", null);
    }
  };

  show("");
  return close;
}

// LoadImageFromPath UI: visible path input + browse button + preview,
// value kept in the hidden native widget (workflow save/load uses it).
function buildPathPicker(node) {
  if (node.__pte_fp) return;
  installStyle();

  const nativePath = hideWidget(node, "image_path");
  if (!nativePath) return;

  const root = document.createElement("div");
  root.className = "pte-fp-root";
  // .pte-fp-inner fills the slot the frontend stretches root into; the
  // preview area inside reserves 220px (official LoadImage behavior) and
  // absorbs any extra node height, so the image is contained, never overflow.
  root.innerHTML = `
    <div class="pte-fp-inner">
      <div class="pte-fp-row">
        <input class="pte-fp-input" type="text"
          placeholder="D:\\path\\to\\image.png（或点右侧浏览）">
        <button class="pte-fp-btn" type="button" title="浏览服务器文件夹">📁 浏览</button>
      </div>
      <div class="pte-fp-preview"><img class="pte-fp-img" alt=""></div>
    </div>`;
  const row = root.querySelector(".pte-fp-row");
  const input = root.querySelector(".pte-fp-input");
  const button = root.querySelector(".pte-fp-btn");
  const preview = root.querySelector(".pte-fp-img");
  const previewBox = root.querySelector(".pte-fp-preview");

  // Minimum slot: path row + gap + the small preview floor (48px). The
  // preview area itself flexes with the node height above this floor.
  const PREVIEW_MIN = 48;
  const minSlot = () => (row.offsetHeight || 28) + 5 + PREVIEW_MIN;

  preview.onload = () => previewBox.classList.add("has-img");
  preview.onerror = () => previewBox.classList.remove("has-img");

  const updatePreview = () => {
    const v = input.value.trim();
    if (!v) {
      preview.removeAttribute("src");
      previewBox.classList.remove("has-img");
      return;
    }
    preview.src = api.apiURL(`/prompt_tag_editor/view?path=${encodeURIComponent(v)}`);
  };

  const sync = () => { nativePath.value = input.value; };
  let previewTimer = null;
  input.addEventListener("input", () => {
    sync();
    clearTimeout(previewTimer);
    previewTimer = setTimeout(updatePreview, 400);
  });
  input.addEventListener("change", () => {
    sync();
    clearTimeout(previewTimer);
    updatePreview();
  });
  button.addEventListener("click", () => {
    openBrowseDialog((fullPath) => {
      input.value = fullPath;
      sync();
      updatePreview();
    });
  });

  input.value = String(nativePath.value ?? "");
  updatePreview();

  const widget = node.addDOMWidget?.("pte_fp_path", "PTE_FP", root, {
    serialize: false,
    hideOnZoom: false,
    // PURE content height — never depend on node.size (see the editor
    // widget above): any size-dependent getHeight ratchets the node taller
    // on every clone/reload. The frontend stretches the element to the
    // real slot anyway, so the reserved preview area flexes with the node.
    getMinHeight: () => minSlot(),
    getHeight: () => minSlot(),
  });
  if (widget) widget.serialize = false;

  // Same minimum width as the tag editor so the input/preview aren't cramped.
  if (node.size && node.size[0] < 420) {
    node.setSize?.([420, node.size[1]]);
  }

  // Refresh the visible input + preview when a saved workflow loads a path.
  const origConfigure = node.onConfigure;
  node.onConfigure = function () {
    origConfigure?.apply(this, arguments);
    input.value = String(nativePath.value ?? "");
    updatePreview();
  };

  node.__pte_fp = { root, input };
}

app.registerExtension({
  name: EXTENSION_NAME,
  async nodeCreated(node) {
    if (node.comfyClass === "PromptTagEditor") {
      try {
        build(node);
      } catch (err) {
        console.error("[PromptTagEditor] build failed:", err);
      }
    } else if (node.comfyClass === "PromptTagEditorPlus") {
      try {
        build(node, { suggest: true });
      } catch (err) {
        console.error("[PromptTagEditorPlus] build failed:", err);
      }
    } else if (node.comfyClass === "LoadImageFromPath") {
      try {
        buildPathPicker(node);
      } catch (err) {
        console.error("[PromptTagEditor] path picker build failed:", err);
      }
    }
  },
});
