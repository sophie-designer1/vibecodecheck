// Evaluates the generated Source Text expression outside After Effects
// with stubbed AE globals.  Run:  node ae-number-counter/scripts/check-expression.cjs
const assert = require("assert");
const path = require("path");
const nc = require(path.join(__dirname, "..", "NumberCounter.jsx"));

function run(controls, opts = {}) {
  const tpl = opts.template ?? "{n}";
  const expr = nc.buildExpression(tpl);
  const vals = {};
  for (const [name, , def] of nc.CONTROLS) vals[nc.PREFIX + name] = def;
  for (const k in controls) vals[nc.PREFIX + k] = controls[k];
  const effect = (n) => { if (!(n in vals)) throw new Error("no effect " + n); return () => ({ value: vals[n] }); };
  let seed = 0;
  const seedRandom = (s) => { seed = s; };
  const random = (a, b) => { const x = Math.abs(Math.sin(seed) * 10000) % 1; return a + (b - a) * x; };
  const body = expr.replace(/out;\s*$/, "return out;");
  const fn = new Function("effect", "time", "inPoint", "thisComp", "seedRandom", "random", body);
  return fn(effect, opts.time ?? 0, opts.inPoint ?? 0, { frameDuration: 1 / (opts.fps ?? 30) }, seedRandom, random);
}

const cases = [
  [{ Value: 1234567.891, Decimals: 2 }, {}, "1,234,567.89"],
  [{ Value: 1234567.891, Decimals: 2, Separators: 2 }, {}, "1.234.567,89"],
  [{ Value: 1234567.891, Decimals: 2, Separators: 3 }, {}, "1 234 567,89"],
  [{ Value: 1234567.891, Decimals: 1, Separators: 4 }, {}, "1'234'567.9"],
  [{ Value: 12345678.9, Decimals: 2, Separators: 5 }, {}, "1,23,45,678.90"],
  [{ Value: 1234.5, Separators: 6 }, {}, "1235"],
  [{ Value: 42, "Min Digits": 5 }, {}, "00,042"],
  [{ Value: 42, "Min Digits": 5, Separators: 6 }, {}, "00042"],
  [{ Value: -7.5 }, {}, "-8"],
  [{ Value: 7.9, Rounding: 2 }, {}, "7"],
  [{ Value: 7.1, Rounding: 3 }, {}, "8"],
  [{ Value: -7.9, Rounding: 4 }, {}, "-7"],
  [{ Value: 5, "Plus Sign": 1 }, {}, "+5"],
  [{ Value: 0, "Plus Sign": 1 }, {}, "0"],
  [{ Value: 99 }, { template: "${n} USD" }, "$99 USD"],
  [{ Value: 99 }, { template: "Score: " }, "Score: 99"],
  [{ Value: 50 }, { template: 'say "{n}%" \\ ok' }, 'say "50%" \\ ok'],
  [{ Value: 6, Multiplier: 3 }, {}, "6,000,000"],
  // Range mode: precise at large values
  [{ Mode: 2, From: 0, To: 6000000, "Progress %": 50 }, {}, "3,000,000"],
  [{ Mode: 2, From: 0, To: 6, Multiplier: 4, "Progress %": 12.3456 }, {}, "740,736,000"],
  // Time mode (count up / countdown)
  [{ Mode: 3, Value: 10, Speed: 2 }, { time: 3 }, "16"],
  [{ Mode: 3, Value: 10, Speed: -5 }, { time: 3 }, "-5"],
  [{ Mode: 3, Value: 10, Speed: -5, "Clamp At Zero": 1 }, { time: 3 }, "0"],
  [{ Mode: 3, Value: 10, Speed: 1 }, { time: 5, inPoint: 2 }, "13"],
  // Abbreviated
  [{ Value: 1234, Format: 2, Decimals: 1 }, {}, "1.2K"],
  [{ Value: 3.456, Multiplier: 3, Format: 2, Decimals: 2 }, {}, "3.46M"],
  [{ Value: 999.96, Multiplier: 2, Format: 2, Decimals: 1 }, {}, "1.0M"],
  [{ Value: -2500, Format: 2, Decimals: 1 }, {}, "-2.5K"],
  [{ Value: 999, Format: 2 }, {}, "999"],
  // Time formats (value = seconds)
  [{ Value: 3725, Format: 3 }, {}, "01:02:05"],
  [{ Value: 3725, Format: 4 }, {}, "62:05"],
  [{ Value: 65.25, Format: 4, Decimals: 2 }, {}, "01:05.25"],
  [{ Value: 3725.5, Format: 5 }, { fps: 30 }, "01:02:05:15"],
  [{ Value: 59.996, Format: 4, Decimals: 2 }, {}, "01:00.00"],
  [{ Value: -90, Format: 4 }, {}, "-01:30"],
];

let fail = 0;
for (const [c, o, want] of cases) {
  const got = run(c, o);
  const ok = got === want;
  if (!ok) fail++;
  console.log((ok ? "ok  " : "FAIL") + "  " + JSON.stringify(c) + (o.template ? " tpl=" + o.template : "") + " -> " + JSON.stringify(got) + (ok ? "" : "  want " + JSON.stringify(want)));
}

// Random mode: deterministic per frame tick, within range
const r1 = run({ Mode: 4, Value: 100, Speed: 10 }, { time: 1 });
const r2 = run({ Mode: 4, Value: 100, Speed: 10 }, { time: 1.01 });
const r3 = run({ Mode: 4, Value: 100, Speed: 10 }, { time: 1.2 });
assert.strictEqual(r1, r2, "random should hold within a tick");
assert.ok(+r1 >= 0 && +r1 <= 100 && +r3 >= 0 && +r3 <= 100);
console.log("ok    random mode", r1, r3);

// Template round-trip
for (const t of ["{n}", '$"{n}"', "a\\b {n}", "line1\r{n}"]) {
  assert.strictEqual(nc.readTemplate(nc.buildExpression(t)), t);
}
console.log("ok    template round-trip");

if (fail) { console.error(fail + " failing case(s)"); process.exit(1); }
console.log("all passed");
