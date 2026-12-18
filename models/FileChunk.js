import mongoose from "mongoose";

const FileMetaSchema = new mongoose.Schema(
  {
    fileId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    fileType: { type: String, default: "application/octet-stream" },
    size: { type: Number, default: 0 },
    totalChunks: { type: Number, default: 1 },
  },
  { timestamps: true }
);

const FileChunkSchema = new mongoose.Schema({
  fileId: { type: String, required: true, index: true },
  n: { type: Number, required: true },
  data: { type: Buffer, required: true },
});

FileChunkSchema.index({ fileId: 1, n: 1 }, { unique: true });

export const FileMeta =
  mongoose.models.FileMeta || mongoose.model("FileMeta", FileMetaSchema);
export const FileChunk =
  mongoose.models.FileChunk || mongoose.model("FileChunk", FileChunkSchema);
