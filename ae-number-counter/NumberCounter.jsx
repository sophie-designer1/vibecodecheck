/*
 * Number Counter for Adobe After Effects
 * ---------------------------------------
 * Drive any number on a text layer with one slider: decimals, zero padding,
 * thousand separators (incl. Indian grouping), rounding modes, plus sign,
 * abbreviations (1.2K / 3.4M), time formats (HH:MM:SS, MM:SS, timecode),
 * range mode (From -> To by %, precise for huge numbers), time-driven
 * count up / countdown, random digits, and a prefix/suffix template.
 *
 * Install : copy to  .../Adobe After Effects <ver>/Support Files/Scripts/ScriptUI Panels/
 *           restart AE, then Window > NumberCounter.jsx  (dockable panel)
 *           or run once via File > Scripts > Run Script File...
 * Requires: After Effects CC 2020 (17.0) or newer (Dropdown Menu Control).
 */

(function (thisObj) {
    var VERSION = "1.0.0";
    var TAG = "// NUMBER COUNTER";
    var P = "NC "; // effect name prefix

    // ---------------------------------------------------------------- controls
    // [name, matchName, default, dropdownItems?]
    var CONTROLS = [
        ["Mode", "ADBE Dropdown Control", 1, ["Value", "Range (From > To by Progress %)", "Time (count by Speed/sec)", "Random"]],
        ["Value", "ADBE Slider Control", 0],
        ["Multiplier", "ADBE Dropdown Control", 1, ["x1", "x1,000 (K)", "x1,000,000 (M)", "x1,000,000,000 (B)"]],
        ["From", "ADBE Slider Control", 0],
        ["To", "ADBE Slider Control", 1000],
        ["Progress %", "ADBE Slider Control", 0],
        ["Speed", "ADBE Slider Control", 1],
        ["Seed", "ADBE Slider Control", 1],
        ["Clamp At Zero", "ADBE Checkbox Control", 0],
        ["Format", "ADBE Dropdown Control", 1, ["Number", "Abbreviated (1.2K / 3.4M / 5.6B)", "Time HH:MM:SS", "Time MM:SS", "Timecode HH:MM:SS:FF"]],
        ["Decimals", "ADBE Slider Control", 0],
        ["Min Digits", "ADBE Slider Control", 1],
        ["Separators", "ADBE Dropdown Control", 1, ["1,234.56", "1.234,56", "1 234,56", "1'234.56", "12,34,567.89 (Indian)", "None  1234.56"]],
        ["Rounding", "ADBE Dropdown Control", 1, ["Round", "Floor (down)", "Ceil (up)", "Truncate (toward 0)"]],
        ["Plus Sign", "ADBE Checkbox Control", 0]
    ];

    // ----------------------------------------------------- expression builder
    function esc(s) {
        return String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"')
            .replace(/\r\n|\r|\n/g, "\\r");
    }

    // The core is plain ES3 so it runs on both the Legacy ExtendScript and the
    // JavaScript expression engines.
    function buildExpression(template) {
        var t = (template === undefined || template === null || template === "") ? "{n}" : template;
        var L = [];
        L.push(TAG + " v" + VERSION + " - edit the template via the Number Counter panel");
        L.push('var TPL = "' + esc(t) + '";');
        L.push('function c(n){ try { return effect("' + P + '" + n)(1).value; } catch (e) { return null; } }');
        L.push('function pad(s, n){ s = String(s); while (s.length < n) s = "0" + s; return s; }');
        L.push('function grp(s, sep, ind){ if (!sep) return s; var r = "", i = s.length, g = 3;');
        L.push('  while (i > g) { r = sep + s.substring(i - g, i) + r; i -= g; if (ind) g = 2; }');
        L.push('  return s.substring(0, i) + r; }');
        L.push('function rnd(x, d, m){ var f = Math.pow(10, d), y = x * f, e = 1e-9;');
        L.push('  if (m == 2) y = Math.floor(y + e); else if (m == 3) y = Math.ceil(y - e);');
        L.push('  else if (m == 4) y = (y < 0 ? Math.ceil(y - e) : Math.floor(y + e)); else y = (y < 0 ? -Math.round(-y) : Math.round(y));');
        L.push('  return y / f; }');
        L.push('function num(a, d, minD, sepI){');
        L.push('  var S = [[",", "."], [".", ","], ["\\u00A0", ","], ["\'", "."], [",", "."], ["", "."]][sepI - 1] || [",", "."];');
        L.push('  var p = a.toFixed(d).split("."), ip = grp(pad(p[0], minD), S[0], sepI == 5);');
        L.push('  return p.length > 1 ? ip + S[1] + p[1] : ip; }');
        L.push('');
        L.push('var mode = c("Mode") || 1, mul = [1, 1e3, 1e6, 1e9][(c("Multiplier") || 1) - 1] || 1;');
        L.push('var v = (c("Value") || 0) * mul, sp = c("Speed"); if (sp === null) sp = 1;');
        L.push('if (mode == 2) { var fr = (c("From") || 0) * mul, to = (c("To") || 0) * mul;');
        L.push('  v = fr + (to - fr) * (c("Progress %") || 0) / 100; }');
        L.push('else if (mode == 3) { v = v + (time - inPoint) * sp * mul; }');
        L.push('else if (mode == 4) { var tk = sp > 0 ? Math.floor((time - inPoint) * sp) : 0;');
        L.push('  seedRandom((c("Seed") || 0) * 7919 + tk, true); v = random(0, v); }');
        L.push('if (c("Clamp At Zero") && v < 0) v = 0;');
        L.push('');
        L.push('var d = Math.max(0, Math.min(10, Math.round(c("Decimals") || 0)));');
        L.push('var minD = Math.max(1, Math.min(30, Math.round(c("Min Digits") || 1)));');
        L.push('var fmt = c("Format") || 1, sepI = c("Separators") || 1, rm = c("Rounding") || 1;');
        L.push('var r = rnd(v, d, rm), neg = r < 0, a = Math.abs(r), body;');
        L.push('if (fmt == 2) { var U = ["", "K", "M", "B", "T"], k = 0, x = Math.abs(v);');
        L.push('  while (x >= 1000 && k < 4) { x /= 1000; k++; }');
        L.push('  x = Math.abs(rnd(x, d, rm)); if (x >= 1000 && k < 4) { x /= 1000; k++; }');
        L.push('  neg = v < 0 && x > 0; body = num(x, d, minD, sepI) + U[k]; }');
        L.push('else if (fmt >= 3) { var fps = Math.round(1 / thisComp.frameDuration);');
        L.push('  if (fmt == 5) { a = Math.abs(v); neg = v < 0; }');
        L.push('  var ws = fmt == 5 ? Math.floor(a + 1e-9) : a;');
        L.push('  var h = Math.floor(ws / 3600), mi = Math.floor((ws - h * 3600) / 60), s = ws - h * 3600 - mi * 60;');
        L.push('  var ss = s.toFixed(fmt == 5 ? 0 : d), sp2 = ss.split(".");');
        L.push('  ss = pad(sp2[0], 2) + (sp2.length > 1 ? "." + sp2[1] : "");');
        L.push('  if (fmt == 3) body = pad(h, minD < 2 ? 2 : minD) + ":" + pad(mi, 2) + ":" + ss;');
        L.push('  else if (fmt == 4) body = pad(h * 60 + mi, minD < 2 ? 2 : minD) + ":" + ss;');
        L.push('  else body = pad(h, 2) + ":" + pad(mi, 2) + ":" + ss + ":" + pad(Math.min(fps - 1, Math.floor((a - ws) * fps + 1e-6)), 2); }');
        L.push('else { body = num(a, d, minD, sepI); }');
        L.push('var sign = neg ? "-" : ((c("Plus Sign") && r > 0) ? "+" : "");');
        L.push('var out = TPL.indexOf("{n}") < 0 ? TPL + sign + body : TPL.split("{n}").join(sign + body);');
        L.push('out;');
        return L.join("\n");
    }

    function readTemplate(expr) {
        var m = /var TPL = "((?:[^"\\]|\\.)*)";/.exec(expr || "");
        if (!m) return null;
        return m[1].replace(/\\r/g, "\r").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    }

    // Expose pure helpers to Node for tests (ExtendScript has no `module`).
    if (typeof module !== "undefined" && module.exports) {
        module.exports = { buildExpression: buildExpression, readTemplate: readTemplate, CONTROLS: CONTROLS, PREFIX: P };
        return;
    }
    if (typeof app === "undefined") return;

    // -------------------------------------------------------------- AE helpers
    function activeComp() {
        var c = app.project.activeItem;
        if (!(c && c instanceof CompItem)) { alert("Number Counter: open a composition first."); return null; }
        return c;
    }

    function selectedTextLayers(comp) {
        var out = [], sel = comp.selectedLayers;
        for (var i = 0; i < sel.length; i++) if (sel[i] instanceof TextLayer) out.push(sel[i]);
        return out;
    }

    function fx(layer, name) {
        return layer.property("ADBE Effect Parade").property(P + name);
    }

    function ensureControls(layer) {
        var parade = layer.property("ADBE Effect Parade");
        for (var i = 0; i < CONTROLS.length; i++) {
            var def = CONTROLS[i], name = P + def[0];
            if (parade.property(name)) continue;
            var e = parade.addProperty(def[1]);
            e.name = name;
            if (def[3]) {
                // setPropertyParameters invalidates references - re-fetch afterwards.
                e.property(1).setPropertyParameters(def[3]);
                e = layer.property("ADBE Effect Parade").property(name);
            }
            e.property(1).setValue(def[2]);
            parade = layer.property("ADBE Effect Parade");
        }
    }

    function sourceText(layer) {
        return layer.property("ADBE Text Properties").property("ADBE Text Document");
    }

    function getTemplate(layer) {
        var st = sourceText(layer);
        if (st.expression.indexOf(TAG) === 0) return readTemplate(st.expression);
        return null;
    }

    function setValueOrKeys(prop, v) {
        if (prop.numKeys > 0) { for (var k = prop.numKeys; k >= 1; k--) prop.removeKey(k); }
        prop.setValue(v);
    }

    // ------------------------------------------------------------------- UI
    function buildUI(thisObj) {
        var w = (thisObj instanceof Panel) ? thisObj : new Window("palette", "Number Counter", undefined, { resizeable: true });
        w.orientation = "column"; w.alignChildren = ["fill", "top"]; w.spacing = 6; w.margins = 10;

        var g1 = w.add("panel", undefined, "Text template  ( {n} = number )");
        g1.alignChildren = ["fill", "top"];
        var tpl = g1.add("edittext", undefined, "{n}");
        tpl.helpTip = "e.g.  ${n}   {n}%   Score: {n} pts   (one or more {n})";
        var gb = g1.add("group"); gb.alignChildren = ["fill", "center"];
        var bApply = gb.add("button", undefined, "Apply");
        bApply.helpTip = "Adds controls + expression to selected text layers, or creates a new counter layer.";
        var bUpd = gb.add("button", undefined, "Update Template");
        var bRead = gb.add("button", undefined, "Read");
        bRead.helpTip = "Load the template from the selected counter layer.";

        var g2 = w.add("panel", undefined, "Count animation (Range mode)");
        g2.alignChildren = ["fill", "top"];
        var r1 = g2.add("group");
        r1.add("statictext", undefined, "From"); var eFrom = r1.add("edittext", undefined, "0"); eFrom.characters = 8;
        r1.add("statictext", undefined, "To"); var eTo = r1.add("edittext", undefined, "1000"); eTo.characters = 8;
        var r2 = g2.add("group");
        r2.add("statictext", undefined, "Seconds"); var eDur = r2.add("edittext", undefined, "2"); eDur.characters = 5;
        var dEase = r2.add("dropdownlist", undefined, ["Linear", "Ease Out (decelerate)", "Ease In-Out", "Ease In (accelerate)"]);
        dEase.selection = 1;
        var bAnim = g2.add("button", undefined, "Animate from current time");
        bAnim.helpTip = "Sets Mode = Range, From/To, and keyframes Progress % 0 > 100. Numbers above 1,000,000 are handled with the Multiplier.";

        var g3 = w.add("panel", undefined, "Tools");
        g3.alignChildren = ["fill", "top"];
        var gt = g3.add("group"); gt.alignChildren = ["fill", "center"];
        var bBake = gt.add("button", undefined, "Freeze (Bake)");
        bBake.helpTip = "Converts the expression to Source Text keyframes (one per frame across the layer) and removes controls.";
        var bRemove = gt.add("button", undefined, "Remove");
        bRemove.helpTip = "Removes the counter expression and NC controls (text stays as-is).";

        var info = w.add("statictext", undefined, "v" + VERSION + "  -  tip: use a font with tabular (monospaced) figures to avoid jitter.", { multiline: true });
        info.preferredSize.height = 30;

        // --- actions
        function each(fn, undoName) {
            var comp = activeComp(); if (!comp) return;
            var layers = selectedTextLayers(comp);
            if (!layers.length) { alert("Number Counter: select one or more counter text layers."); return; }
            app.beginUndoGroup(undoName);
            try { for (var i = 0; i < layers.length; i++) fn(layers[i], comp); }
            catch (e) { alert("Number Counter error: " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); }
            finally { app.endUndoGroup(); }
        }

        bApply.onClick = function () {
            var comp = activeComp(); if (!comp) return;
            app.beginUndoGroup("Number Counter: Apply");
            try {
                var layers = selectedTextLayers(comp);
                if (!layers.length) {
                    var l = comp.layers.addText("0");
                    l.name = "Number Counter";
                    var doc = l.property("ADBE Text Properties").property("ADBE Text Document").value;
                    doc.fontSize = Math.round(comp.height / 8);
                    doc.justification = ParagraphJustification.CENTER_JUSTIFY;
                    l.property("ADBE Text Properties").property("ADBE Text Document").setValue(doc);
                    l.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2 + doc.fontSize / 3]);
                    layers = [l];
                }
                for (var i = 0; i < layers.length; i++) {
                    ensureControls(layers[i]);
                    sourceText(layers[i]).expression = buildExpression(tpl.text);
                }
            } catch (e) { alert("Number Counter error: " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); }
            finally { app.endUndoGroup(); }
        };

        bUpd.onClick = function () {
            each(function (l) {
                if (getTemplate(l) === null) ensureControls(l);
                sourceText(l).expression = buildExpression(tpl.text);
            }, "Number Counter: Update Template");
        };

        bRead.onClick = function () {
            var comp = activeComp(); if (!comp) return;
            var layers = selectedTextLayers(comp);
            for (var i = 0; i < layers.length; i++) {
                var t = getTemplate(layers[i]);
                if (t !== null) { tpl.text = t; return; }
            }
            alert("Number Counter: no counter layer selected.");
        };

        bAnim.onClick = function () {
            var from = parseFloat(eFrom.text), to = parseFloat(eTo.text), dur = parseFloat(eDur.text);
            if (isNaN(from) || isNaN(to) || isNaN(dur) || dur <= 0) { alert("Number Counter: enter valid From / To / Seconds."); return; }
            each(function (l, comp) {
                if (getTemplate(l) === null) { ensureControls(l); sourceText(l).expression = buildExpression(tpl.text); }
                // Pick the smallest multiplier that keeps sliders inside +/-1,000,000.
                var big = Math.max(Math.abs(from), Math.abs(to)), mi = 1, mulv = [1, 1e3, 1e6, 1e9];
                while (mi < 4 && big / mulv[mi - 1] > 1000000) mi++;
                fx(l, "Mode").property(1).setValue(2);
                fx(l, "Multiplier").property(1).setValue(mi);
                setValueOrKeys(fx(l, "From").property(1), from / mulv[mi - 1]);
                setValueOrKeys(fx(l, "To").property(1), to / mulv[mi - 1]);
                var p = fx(l, "Progress %").property(1);
                for (var k = p.numKeys; k >= 1; k--) p.removeKey(k);
                var t0 = comp.time, t1 = t0 + dur;
                p.setValueAtTime(t0, 0); p.setValueAtTime(t1, 100);
                var e = dEase.selection ? dEase.selection.index : 1;
                var k1 = p.nearestKeyIndex(t0), k2 = p.nearestKeyIndex(t1);
                if (e === 0) {
                    p.setInterpolationTypeAtKey(k1, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
                    p.setInterpolationTypeAtKey(k2, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
                } else {
                    var avg = 100 / dur, z = new KeyframeEase(0, 0.1);
                    var outE = e === 1 ? new KeyframeEase(avg * 3, 33) : new KeyframeEase(0, e === 2 ? 75 : 85);
                    var inE = e === 3 ? new KeyframeEase(avg * 3, 33) : new KeyframeEase(0, e === 2 ? 75 : 85);
                    p.setInterpolationTypeAtKey(k1, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
                    p.setInterpolationTypeAtKey(k2, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
                    p.setTemporalEaseAtKey(k1, [z], [outE]);
                    p.setTemporalEaseAtKey(k2, [inE], [z]);
                }
            }, "Number Counter: Animate");
        };

        bBake.onClick = function () {
            each(function (l, comp) {
                var st = sourceText(l);
                if (st.expression.indexOf(TAG) !== 0) return;
                var fd = comp.frameDuration, t0 = Math.max(0, l.inPoint), t1 = Math.min(comp.duration, l.outPoint);
                var times = [], docs = [], last = null;
                for (var t = t0; t < t1 - fd / 2; t += fd) {
                    var d = st.valueAtTime(t, false);
                    if (d.text !== last) { times.push(t); docs.push(d); last = d.text; }
                }
                st.expression = "";
                for (var j = 0; j < times.length; j++) st.setValueAtTime(times[j], docs[j]);
                removeControls(l);
            }, "Number Counter: Freeze");
        };

        function removeControls(l) {
            for (var i = CONTROLS.length - 1; i >= 0; i--) {
                var e = fx(l, CONTROLS[i][0]);
                if (e) e.remove();
            }
        }

        bRemove.onClick = function () {
            each(function (l) {
                var st = sourceText(l);
                if (st.expression.indexOf(TAG) === 0) {
                    var cur = st.value; st.expression = ""; st.setValue(cur);
                }
                removeControls(l);
            }, "Number Counter: Remove");
        };

        w.onResizing = w.onResize = function () { this.layout.resize(); };
        if (w instanceof Window) { w.center(); w.show(); } else { w.layout.layout(true); }
        return w;
    }

    buildUI(thisObj);
})(this);
