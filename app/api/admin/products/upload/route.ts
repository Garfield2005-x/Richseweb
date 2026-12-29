import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { put } from "@vercel/blob";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const MAX_SIZE_MB = 10;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "jpg",
  "image/heif": "jpg",
  "image/avif": "avif",
};

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as { role?: string }).role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "ไม่พบไฟล์ที่ส่งมา" }, { status: 400 });
    }

    const sizeMB = file.size / (1024 * 1024);
    if (sizeMB > MAX_SIZE_MB) {
      return NextResponse.json(
        { error: `รูปมีขนาดใหญ่เกินไป (${sizeMB.toFixed(2)}MB) จำกัดไม่เกิน ${MAX_SIZE_MB}MB` },
        { status: 413 }
      );
    }

    if (!(file.type in MIME_TO_EXT)) {
      return NextResponse.json(
        { error: `ไม่รองรับไฟล์ประเภท ${file.type} กรุณาใช้ไฟล์รูปภาพ (JPG, PNG, WEBP, GIF)` },
        { status: 400 }
      );
    }

    const ext = MIME_TO_EXT[file.type] ?? "jpg";
    const filename = `products/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

    // If Vercel Blob token is configured, upload to Vercel Blob
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      try {
        const blob = await put(filename, file, {
          access: "public",
          contentType: file.type,
          token: process.env.BLOB_READ_WRITE_TOKEN,
        });
        return NextResponse.json({ url: blob.url });
      } catch (publicErr) {
        // Fallback to private blob + public product image proxy if store is private-only
        try {
          const blob = await put(filename, file, {
            access: "private",
            contentType: file.type,
            token: process.env.BLOB_READ_WRITE_TOKEN,
          });
          return NextResponse.json({
            url: `/api/images/product?url=${encodeURIComponent(blob.url)}`,
          });
        } catch (privateErr) {
          console.error("Vercel Blob error:", publicErr, privateErr);
          const msg = privateErr instanceof Error ? privateErr.message : "Blob upload failed";
          return NextResponse.json({ error: "อัปโหลดรูปไม่สำเร็จ: " + msg }, { status: 500 });
        }
      }
    }

    // Local fallback when BLOB_READ_WRITE_TOKEN is not configured
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const localDir = path.join(process.cwd(), "public", "uploads", "products");
    await mkdir(localDir, { recursive: true });
    const localFilename = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    await writeFile(path.join(localDir, localFilename), buffer);

    return NextResponse.json({ url: `/uploads/products/${localFilename}` });
  } catch (err) {
    console.error("Product upload error:", err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "เกิดข้อผิดพลาด: " + msg }, { status: 500 });
  }
}
