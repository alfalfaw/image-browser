const Service = require("node-windows").Service;
const path = require("path");
const svc = new Service({
  name: "image-browser",
  description: "图片文件夹",
  script: path.join(__dirname, "app.js"),
  // 必须设置的三个环境变量 一个windows主目录，一个linux主目录,一个path
  env: [
    {
      name: "HOME",
      value: process.env.HOME || process.env.USERPROFILE,
    },
    {
      name: "USERPROFILE",
      value: process.env.HOME || process.env.USERPROFILE,
    },
    {
      name: "Path",
      value: process.env.Path,
    },
  ],
});

svc.on("install", function () {
  svc.start();
});
svc.on("uninstall", function () {
  console.log("卸载完成.");
});
// console.log(process.env)
if (process.argv[2] === "install") {
  svc.install();
} else {
  svc.uninstall();
}
