// backend/app.js

const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
const port = 21865;
const baseDir = "D:\\素材";

app.use(express.json());
app.use(express.urlencoded({ extended: true })); // for parsing application/x-www-form-urlencoded
app.use(cors());

// 对外暴露上传的图片（注意：在生产环境下请做好权限和安全处理）
app.use("/uploads", express.static(path.join(baseDir, "uploads")));
// 设置静态文件目录为 public 文件夹
app.use(express.static(path.join(__dirname, "public")));

// 配置 multer 存储（支持上传到指定文件夹）
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // 如果传递过来 req.body.folder，则存放到该文件夹中（相对于 uploads）
    const targetFolder = req.body.folder || "";
    const uploadPath = path.join(baseDir, "uploads", targetFolder);
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const filename = decodeURIComponent(file.originalname);
    const { name, ext } = path.parse(filename);
    // 文件名加时间戳，避免重复
    cb(null, name + "_" + Date.now() + ext);
  },
});
const upload = multer({ storage });

// 上传图片（支持同时上传多张图片，字段名建议为 images）
app.post("/upload", upload.array("images", 20), (req, res) => {
  res.json({ message: "Images uploaded successfully", files: req.files });
});

// ------------------------- 文件夹管理 -------------------------

// 新建文件夹
app.post("/folders", (req, res) => {
  const folderName = req.body.name;
  if (!folderName) {
    return res.status(400).json({ message: "Folder name is required" });
  }
  const folderPath = path.join(baseDir, "uploads", folderName);
  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath);
    res.json({ message: "Folder created successfully" });
  } else {
    res.status(400).json({ message: "Folder already exists" });
  }
});

// 重命名文件夹 (请求 URL 参数为旧名称，body 传 newName)
app.put("/folders/:oldName", (req, res) => {
  const oldName = req.params.oldName;
  const newName = req.body.newName;
  const oldPath = path.join(baseDir, "uploads", oldName);
  const newPath = path.join(baseDir, "uploads", newName);
  if (fs.existsSync(oldPath)) {
    fs.renameSync(oldPath, newPath);
    res.json({ message: "Folder renamed successfully" });
  } else {
    res.status(404).json({ message: "Folder not found" });
  }
});

// 删除文件夹
app.delete("/folders/:name", (req, res) => {
  const folderPath = path.join(baseDir, "uploads", req.params.name);
  if (fs.existsSync(folderPath)) {
    fs.rmSync(folderPath, { recursive: true, force: true });
    res.json({ message: "Folder deleted successfully" });
  } else {
    res.status(404).json({ message: "Folder not found" });
  }
});

// 列出所有文件夹（列出 uploads 目录下的所有子目录）
app.get("/folders", (req, res) => {
  const uploadDir = path.join(baseDir, "uploads");
  if (!fs.existsSync(uploadDir)) {
    return res.json([]);
  }
  const folders = fs.readdirSync(uploadDir).filter((file) => {
    return fs.lstatSync(path.join(uploadDir, file)).isDirectory();
  });
  res.json(folders);
});

// ------------------------- 图片管理 -------------------------

// 列出某个文件夹中的所有图片，支持排序（如果存在 order.json 文件）
app.get("/folders/:folderName/images", (req, res) => {
  const folderPath = path.join(baseDir, "uploads", req.params.folderName);
  if (!fs.existsSync(folderPath)) {
    return res.status(404).json({ message: "Folder not found" });
  }
  let images = fs.readdirSync(folderPath).filter((file) => {
    const ext = path.extname(file).toLowerCase();
    return ![".json"].includes(ext);
  });
  // let images = fs.readdirSync(folderPath);
  // 如果存在 order.json 文件，则按照顺序返回
  const orderFile = path.join(folderPath, "order.json");
  if (fs.existsSync(orderFile)) {
    const order = JSON.parse(fs.readFileSync(orderFile, "utf8"));
    images.sort((a, b) => {
      let indexA = order.indexOf(a);
      let indexB = order.indexOf(b);
      if (indexA === -1) indexA = Number.MAX_SAFE_INTEGER;
      if (indexB === -1) indexB = Number.MAX_SAFE_INTEGER;
      return indexA - indexB;
    });
  }
  // 将文件名转换成可访问的 URL 路径
  images = images.map((file) => `/uploads/${req.params.folderName}/${file}`);
  res.json(images);
});

// 批量移动图片
// 请求体格式：{ images: ["/uploads/oldFolder/filename.jpg", ...], targetFolder: "目标文件夹" }
app.post("/images/move", (req, res) => {
  const { images, targetFolder } = req.body;
  if (!images || !targetFolder) {
    return res
      .status(400)
      .json({ message: "Both images and targetFolder are required" });
  }
  images.forEach((imgPath) => {
    // imgPath 格式：/uploads/currentFolder/filename
    const parts = imgPath.split("/");
    const fileName = parts.pop(); // 文件名
    const currentFolder = parts.pop(); // 当前文件夹
    const oldPath = path.join(baseDir, "uploads", currentFolder, fileName);
    const newFolderPath = path.join(baseDir, "uploads", targetFolder);
    if (!fs.existsSync(newFolderPath)) {
      fs.mkdirSync(newFolderPath, { recursive: true });
    }
    const newPath = path.join(newFolderPath, fileName);
    if (fs.existsSync(oldPath)) {
      fs.renameSync(oldPath, newPath);
    }
  });
  res.json({ message: "Images moved successfully" });
});

// 批量删除图片
// 请求体格式：{ images: ["/uploads/folderName/filename.jpg", ...] }
app.delete("/images", (req, res) => {
  const { images } = req.body;
  if (!images) {
    return res.status(400).json({ message: "Images are required" });
  }
  images.forEach((imgPath) => {
    const fullPath = path.join(baseDir, imgPath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  });
  res.json({ message: "Images deleted successfully" });
});

// 重命名图片
// 请求体格式：{ image: "/uploads/folderName/oldName.jpg", newName: "newName.jpg" }
// app.put("/images/rename", (req, res) => {
//   const { renames } = req.body;
//   if (!Array.isArray(renames) || renames.length === 0) {
//     return res.status(400).json({ message: "renames 参数必须为非空数组" });
//   }

//   // renames  [{image:'',newName:''}]
//   // const { image, newName } = req.body;
//   // if (!image || !newName) {
//   //   return res
//   //     .status(400)
//   //     .json({ message: "Both image path and new name are required" });
//   // }
//   // const fullPath = path.join(baseDir, image);
//   // const folder = path.dirname(fullPath);
//   // const newPath = path.join(folder, newName);
//   // if (fs.existsSync(fullPath)) {
//   //   fs.renameSync(fullPath, newPath);
//   //   res.json({ message: "Image renamed successfully" });
//   // } else {
//   //   res.status(404).json({ message: "Image not found" });
//   // }
// });
app.put("/images/rename", (req, res) => {
  const { renames } = req.body;

  if (!Array.isArray(renames) || renames.length === 0) {
    return res.status(400).json({ message: "renames 参数必须为非空数组" });
  }

  // 存放每个操作的结果
  const results = [];
  // 使用一个特殊前缀作为临时文件名标识，避免与正常文件冲突
  const tempPrefix = "__tmp__";

  try {
    // 第一遍：将所有原始文件重命名为临时文件
    for (const { image, newName } of renames) {
      if (!image || !newName) {
        results.push({
          image,
          success: false,
          message: "缺少 image 或 newName 参数",
        });
        continue;
      }

      // 计算原始文件的完整路径
      const fullPath = path.join(baseDir, image);
      const folder = path.dirname(fullPath);
      // 构造临时文件名，例如：__tmp__2.png
      const tempPath = path.join(folder, tempPrefix + newName);

      if (!fs.existsSync(fullPath)) {
        results.push({
          image,
          success: false,
          message: "源文件不存在",
        });
        continue;
      }

      try {
        fs.renameSync(fullPath, tempPath);
        results.push({
          image,
          success: true,
          message: "临时重命名成功",
          tempPath,
        });
      } catch (err) {
        results.push({
          image,
          success: false,
          message: "临时重命名失败：" + err.message,
        });
      }
    }

    // 第二遍：将所有临时文件重命名为最终新名称
    for (const { image, newName } of renames) {
      // 由于文件已被重命名为临时文件，所以需要根据 newName 得到对应的临时文件名
      const fullPath = path.join(baseDir, image);
      const folder = path.dirname(fullPath);
      const tempPath = path.join(folder, tempPrefix + newName);
      const finalPath = path.join(folder, newName);

      if (!fs.existsSync(tempPath)) {
        // 如果临时文件不存在，可能已经报错过，直接跳过
        continue;
      }

      try {
        fs.renameSync(tempPath, finalPath);
      } catch (err) {
        // 本次重命名出错时记录错误信息
        results.push({
          image,
          success: false,
          message: "最终重命名失败：" + err.message,
        });
      }
    }

    res.json({
      message: "批量重命名操作完成",
      results,
    });
  } catch (err) {
    res.status(500).json({
      message: "服务器错误",
      error: err.message,
    });
  }
});

// 保存排序后的图片顺序（保存到 order.json 文件）
// 请求 URL 参数：文件夹名称，body 格式：{ order: ["file1.jpg", "file2.png", ...] }
app.put("/folders/:folderName/reorder", (req, res) => {
  const folderName = req.params.folderName;
  const { order } = req.body;
  const folderPath = path.join(baseDir, "uploads", folderName);
  if (!fs.existsSync(folderPath)) {
    return res.status(404).json({ message: "Folder not found" });
  }
  fs.writeFileSync(path.join(folderPath, "order.json"), JSON.stringify(order));
  res.json({ message: "Order updated successfully" });
});

// 对于所有其他路由，返回 React 的 index.html
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
app.listen(port, () =>
  console.log(`Server is running on http://localhost:${port}`)
);
