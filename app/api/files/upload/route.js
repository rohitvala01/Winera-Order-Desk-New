import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { FileMeta, FileChunk } from "@/models/FileChunk";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    await connectDB();
    const formData = await request.formData();

    const fileId = String(formData.get("fileId") || "");
    const chunkIndex = Number(formData.get("chunkIndex"));
    const totalChunks = Number(formData.get("totalChunks"));
    const name = String(formData.get("name") || "file");
    const fileType = String(formData.get("fileType") || "application/octet-stream");
    const size = Number(formData.get("size") || 0);
    const chunkFile = formData.get("chunk");

    if (!fileId || isNaN(chunkIndex) || isNaN(totalChunks) || !chunkFile) {
      return NextResponse.json({ error: "Invalid chunk upload payload." }, { status: 400 });
    }

    const arrayBuf = await chunkFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);

    await FileChunk.findOneAndUpdate(
      { fileId, n: chunkIndex },
      { fileId, n: chunkIndex, data: buffer },
      { upsert: true }
    );

    if (chunkIndex === totalChunks - 1) {
      await FileMeta.findOneAndUpdate(
        { fileId },
        { fileId, name, fileType, size, totalChunks },
        { upsert: true }
      );
    }

    return NextResponse.json({ success: true, chunkIndex });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Chunk upload failed." }, { status: 500 });
  }
}
