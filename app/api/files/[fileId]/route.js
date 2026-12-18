import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { FileMeta, FileChunk } from "@/models/FileChunk";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  try {
    await connectDB();
    const { fileId } = params;
    const meta = await FileMeta.findOne({ fileId }).lean();
    if (!meta) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for (let n = 0; n < meta.totalChunks; n++) {
            const chunk = await FileChunk.findOne({ fileId, n }).lean();
            if (!chunk || !chunk.data) {
              controller.error(new Error(`Missing chunk ${n}`));
              return;
            }
            const buf = Buffer.isBuffer(chunk.data)
              ? chunk.data
              : Buffer.from(chunk.data.buffer || chunk.data);
            controller.enqueue(new Uint8Array(buf));
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    const headers = new Headers();
    headers.set("Content-Type", meta.fileType || "application/octet-stream");
    if (meta.size) headers.set("Content-Length", String(meta.size));
    headers.set(
      "Content-Disposition",
      `inline; filename="${encodeURIComponent(meta.name || "file")}"`
    );
    headers.set("Cache-Control", "public, max-age=31536000, immutable");

    return new Response(stream, { status: 200, headers });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const { fileId } = params;
    await Promise.all([
      FileMeta.deleteOne({ fileId }),
      FileChunk.deleteMany({ fileId }),
    ]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
