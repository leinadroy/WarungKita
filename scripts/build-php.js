// Build tampilan React untuk versi PHP (app-tanpa-nodejs/):
// path aset relatif (base "./"), index.html disimpan sebagai app.html (disajikan oleh index.php).
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const tmp = path.join(root, ".build-php");
const target = path.join(root, "app-tanpa-nodejs");

execSync(`npx vite build --base ./ --outDir "${tmp}" --emptyOutDir`, {
  cwd: path.join(root, "client"),
  stdio: "inherit",
});

fs.rmSync(path.join(target, "assets"), { recursive: true, force: true });
fs.cpSync(path.join(tmp, "assets"), path.join(target, "assets"), { recursive: true });
fs.copyFileSync(path.join(tmp, "index.html"), path.join(target, "app.html"));
fs.rmSync(tmp, { recursive: true, force: true });
console.log("Tampilan versi PHP diperbarui di app-tanpa-nodejs/");
