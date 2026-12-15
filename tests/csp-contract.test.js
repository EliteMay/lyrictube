const assert = require("node:assert/strict");
const fs = require("node:fs");

const index = fs.readFileSync("index.html", "utf8");
const csp = index.match(/Content-Security-Policy" content="([^"]*)"/)?.[1] || "";
assert(csp, "CSP meta tag is missing");

// 必須の制限
assert.match(csp, /default-src 'self'/);
assert.match(csp, /object-src 'none'/);
assert.match(csp, /base-uri 'self'/);
// インラインスクリプトと eval は許可しない
assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
assert.doesNotMatch(csp, /'unsafe-eval'/);

// 実際に使う外部接続先が許可されていること（壊さないため）
for (const host of [
  "https://www.youtube.com",        // iframe_api と埋め込み
  "https://www.youtube-nocookie.com",
  "https://i.ytimg.com",            // サムネイル
  "https://lrclib.net",             // 歌詞検索
  "https://api.lyrics.ovh",
  "https://api.synclrc.dev",
  "https://www.googleapis.com",     // YouTube検索
  "https://ctktkyxuzkrsigwoswoc.supabase.co", // クラウド同期
]) {
  assert(csp.includes(host), `CSP must allow ${host}`);
}
assert.match(csp, /media-src 'self' blob:/); // ローカル音源再生

// title だけのボタンには aria-label も付ける
for (const tag of index.match(/<button[^>]*title="[^"]*"[^>]*>/g) || []) {
  assert(tag.includes("aria-label"), `button missing aria-label: ${tag}`);
}

console.log("CSP contract tests passed");
