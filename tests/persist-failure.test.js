const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const app = fs.readFileSync("app.js", "utf8");
const start = app.indexOf("let lastPersistFailureNoticeAt");
const end = app.indexOf("function showToast", start);
assert(start >= 0 && end > start, "persistLibrary failure handling is missing");
const source = app.slice(start, end);

function run(storage) {
  const toasts = [];
  const context = {
    STORAGE_KEY: "lyrictube.library.v3",
    library: { songs: [{ id: "1", title: "track" }] },
    localStorage: storage,
    showToast: (message, duration) => toasts.push({ message, duration }),
    console: { error() {} },
  };
  const persistLibrary = vm.runInNewContext(source + ";persistLibrary", context);
  return { persistLibrary, toasts };
}

// 保存成功時は true を返し、通知しない
{
  let saved = "";
  const { persistLibrary, toasts } = run({
    setItem: (key, value) => { saved = value; },
  });
  assert.equal(persistLibrary(), true);
  assert.match(saved, /track/);
  assert.equal(toasts.length, 0);
}

// 保存失敗（容量不足など）は例外を投げず false を返し、画面に通知する
{
  const { persistLibrary, toasts } = run({
    setItem: () => { throw new Error("QuotaExceededError"); },
  });
  assert.equal(persistLibrary(), false);
  assert.equal(toasts.length, 1);
  assert.match(toasts[0].message, /保存できませんでした/);
  assert.ok(toasts[0].duration >= 6000, "failure notice should stay visible longer");

  // 連続失敗でも通知を連打しない
  assert.equal(persistLibrary(), false);
  assert.equal(toasts.length, 1);
}

console.log("Persist failure notice tests passed");
