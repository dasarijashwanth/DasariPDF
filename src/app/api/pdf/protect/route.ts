import { NextRequest, NextResponse } from "next/server";
import muhammara from "muhammara";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const userPassword = formData.get("userPassword") as string;
    const ownerPassword = formData.get("ownerPassword") as string;
    
    const allowPrinting = formData.get("allowPrinting") === "true";
    const allowModifying = formData.get("allowModifying") === "true";
    const allowCopying = formData.get("allowCopying") === "true";
    const allowFillingForms = formData.get("allowFillingForms") === "true";

    if (!file || !userPassword) {
      return NextResponse.json({ error: "File and open password are required" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    // Compute standard PDF permission flag
    let P = 0xFFFFF000 | 0x000000C0; // Required bits 13-32 and 7-8
    P |= 32;   // Allow annotations
    P |= 512;  // Allow extraction
    P |= 1024; // Allow assembly
    P |= 2048; // Allow high-quality print

    if (allowPrinting) P |= 4;
    if (allowModifying) P |= 8;
    if (allowCopying) P |= 16;
    if (allowFillingForms) P |= 256;

    // Muhammara recrypt parameters
    const input = new muhammara.PDFRStreamForBuffer(inputBuffer);
    const output = new muhammara.PDFWStreamForBuffer();

    muhammara.recrypt(input, output, {
      userPassword: userPassword,
      ownerPassword: ownerPassword || userPassword,
      userProtectionFlag: P
    });

    const encryptedBytes = output.buffer;

    return new NextResponse(encryptedBytes as any, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="protected_${file.name}"`,
      },
    });
  } catch (error: any) {
    console.error("Error in PDF protect route:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to password protect PDF." },
      { status: 500 }
    );
  }
}
