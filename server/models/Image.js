// Import Mongoose
const mongoose = require("mongoose");

// Define the Image Schema
const ImageSchema = new mongoose.Schema({
  name: String,
  folder_id: String,
  path: String,
  order: Number, // 上传时默认order为0
});

// Create the Image Model
const Image = mongoose.model("Image", ImageSchema);

// Export the Model
module.exports = Image;
