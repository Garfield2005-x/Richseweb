import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const blobUrl = searchParams.get("url");

    if (!blobUrl) {
      return new NextResponse("Missing URL", { status: 400 });
    }

    // Security: Only allow fetching product images from our Vercel Blob Storage
    if (!blobUrl.includes("vercel-storage.com") || !blobUrl.includes("/products/")) {
      return new NextResponse("Invalid URL", { status: 403 });
    }

    const response = await fetch(blobUrl, {
      headers: {
        Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return new NextResponse("Failed to fetch image", { status: response.status });
    }

    const contentType = response.headers.get("content-type") || "image/jpeg";
    const blobData = await response.arrayBuffer();

    return new NextResponse(blobData, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error) {
    console.error("Product image proxy error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
