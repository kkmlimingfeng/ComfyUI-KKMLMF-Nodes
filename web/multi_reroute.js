import { app } from "../../scripts/app.js";

// Multi Reroute frontend: each row is one reroute channel — input "route i"
// on the left, output "route i" on the right, same row, so the node reads as
// a stack of built-in Reroutes.
//
// The API input names MUST stay "route i" (that is what the backend execute()
// reads from kwargs). Connected rows only change their *display* label to the
// link type (MODEL, IMAGE, …); duplicate types get _1, _2 … in row order.
// Use slot.label for the display name and keep slot.name stable.
//
// Row count control: a combo widget below the slot rows (the frontend always
// renders widgets below the slot rows). Rows are only added/removed at the END
// of both slot lists, and connected rows are never removed, so links survive.
const MAX_ROUTES = 20;
const DEFAULT_ROUTES = 2;
const WIDTH = 120;

const VALUES = Array.from({ length: MAX_ROUTES }, (_, i) => String(i + 1));

const fit = (node) => {
  const s = node.computeSize();
  node.setSize([node.size?.[0] ?? WIDTH, s[1]]);
  node.setDirtyCanvas?.(true, true);
};

// Read the link feeding an input slot without touching the deprecated
// input.link mirror (newer LiteGraph derives links from the link store and
// treats writes to that mirror as disconnects).
const inputLinkOf = (node, i) => {
  if (typeof node.getInputLink === "function") {
    if (!node.graph) return null;
    try { return node.getInputLink(i); } catch (err) { return null; }
  }
  const lid = node.inputs[i]?.link;
  if (lid == null) return null;
  const links = app.graph?._links ?? app.graph?.links;
  return links?.get ? links.get(lid) : links?.[lid];
};

const rowConnected = (node, i) => {
  const inConn = typeof node.isInputConnected === "function"
    ? node.isInputConnected(i)
    : !!node.inputs[i]?.link;
  const outConn = typeof node.isOutputConnected === "function"
    ? node.isOutputConnected(i)
    : !!(node.outputs[i]?.links?.length);
  return inConn || outConn;
};

// Display labels only: "route i" when unconnected, link type when connected.
const refreshLabels = (node) => {
  const counts = {};
  let changed = false;
  node.inputs.forEach((inp, i) => {
    const link = inputLinkOf(node, i);
    const base = link?.type ? String(link.type) : `route ${i + 1}`;
    const n = counts[base] ?? 0;
    counts[base] = n + 1;
    const label = n === 0 ? base : `${base}_${n}`;
    if (inp.label !== label) { inp.label = label; changed = true; }
    const out = node.outputs[i];
    if (out && out.label !== label) { out.label = label; changed = true; }
  });
  if (changed) fit(node);
};

// Restore the backend-facing slot names (legacy saves may hold display names).
const normalizeSlotNames = (node) => {
  let changed = false;
  node.inputs.forEach((inp, i) => {
    const name = `route ${i + 1}`;
    if (inp.name !== name) { inp.name = name; changed = true; }
  });
  node.outputs.forEach((out, i) => {
    const name = `route ${i + 1}`;
    if (out.name !== name) { out.name = name; changed = true; }
  });
  return changed;
};

// Reconcile labels on events/draw. Compare a link-type signature so labels are
// only rewritten when connectivity actually changed.
const syncNames = (node) => {
  const sig = node.inputs
    .map((_, i) => inputLinkOf(node, i)?.type ?? "")
    .join("|");
  if (node.__pteSig === sig) return;
  node.__pteSig = sig;
  refreshLabels(node);
};

// Resize both slot lists. Connected rows are preserved: shrinking below them
// would disconnect (delete) links, so the target is clamped to the highest
// connected row and the combo widget is snapped back to the real row count.
const setRoutes = (node, n) => {
  n = Math.max(1, Math.min(MAX_ROUTES, n | 0));
  const total = Math.max(node.inputs.length, node.outputs.length);
  let minRows = 1;
  for (let i = 0; i < total; i++) {
    if (rowConnected(node, i)) minRows = Math.max(minRows, i + 1);
  }
  const target = Math.max(n, minRows);
  while (node.inputs.length > target) node.removeInput(node.inputs.length - 1);
  while (node.outputs.length > target) node.removeOutput(node.outputs.length - 1);
  while (node.inputs.length < target)
    node.addInput(`route ${node.inputs.length + 1}`, "*");
  while (node.outputs.length < target)
    node.addOutput(`route ${node.outputs.length + 1}`, "*");
  // Drop stale flags saved by older versions: the frontend draws isOptional
  // sockets as hollow rings while dynamic rows are solid.
  for (const s of node.inputs) delete s.isOptional;
  for (const s of node.outputs) delete s.isOptional;
  const w = node.widgets?.find((w) => w.name === "routes");
  if (w && String(w.value) !== String(target)) w.value = String(target);
  refreshLabels(node);
  fit(node);
  return target;
};

app.registerExtension({
  name: "PromptTagEditor.MultiReroute",
  nodeCreated(node) {
    if (node.comfyClass !== "MultiReroute") return;

    // Replace the schema-created rows with dynamic slots (same names, same
    // order) so both the canvas and Vue renderer show our labels.
    node.inputs.length = 0;
    node.outputs.length = 0;
    for (let i = 1; i <= DEFAULT_ROUTES; i++) {
      node.addInput(`route ${i}`, "*");
      node.addOutput(`route ${i}`, "*");
    }
    node.addWidget("combo", "routes", VALUES[DEFAULT_ROUTES - 1],
      (v) => setRoutes(node, v), { values: VALUES });
    node.serialize_widgets = true;
    refreshLabels(node);
    fit(node);

    // Workflow load: core configure merges the saved slot arrays into the
    // fresh rows. If fewer rows were saved (routes = 1), a stale trailing row
    // remains — trim it here. Never rebuild slot arrays or mutate links: the
    // link store is the source of truth and slot names must stay "route i".
    const origConfigure = node.onConfigure;
    node.onConfigure = function (data) {
      origConfigure?.apply(this, arguments);
      const rawWv = this.widgets?.find((w) => w.name === "routes")?.value ??
        data?.widgets_values?.[0];
      const wv = parseInt(rawWv, 10);
      if (Number.isFinite(wv)) setRoutes(node, wv);
      else refreshLabels(node);
      // Clean up the old link-hint properties saved by previous versions.
      if (this.properties) {
        delete this.properties.__pteIn;
        delete this.properties.__pteOut;
      }
      node.__pteSig = undefined;
      // Graph.configure realigns input links right after node.configure()
      // returns; wait for that to finish before restoring API slot names on
      // workflows saved with renamed slots.
      queueMicrotask(() => {
        if (!node.graph) return;
        normalizeSlotNames(node);
        refreshLabels(node);
        fit(node);
      });
    };

    const origCoc = node.onConnectionsChange;
    node.onConnectionsChange = function (...args) {
      origCoc?.apply(this, args);
      syncNames(node);
    };

    const origDbg = node.onDrawBackground;
    node.onDrawBackground = function (...args) {
      const r = origDbg?.apply(this, args);
      syncNames(node);
      return r;
    };
  },
});
