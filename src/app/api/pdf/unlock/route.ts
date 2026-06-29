import { NextRequest, NextResponse } from "next/server";
import muhammara from "muhammara";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const password = formData.get("password") as string;

    if (!file || !password) {
      return NextResponse.json({ error: "File and password are required" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);

    const input = new muhammara.PDFRStreamForBuffer(inputBuffer);
    const output = new muhammara.PDFWStreamForBuffer();

    try {
      muhammara.recrypt(input, output, {
        password: password
      });
    } catch (decryptError: any) {
      // Typically, wrong passwords throw a specific native error
      console.warn("Decryption attempt failed:", decryptError.message);
      return NextResponse.json(
        { error: "Incorrect password. Verification failed." },
        { status: 401 }
      );
    }

    const decryptedBytes = output.buffer;

    return new NextResponse(decryptedBytes as any, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="unlocked_${file.name}"`,
      },
    });
  } catch (error: any) {
    console.error("Error in PDF unlock route:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to decrypt PDF." },
      { status: 500 }
    );
  }
}
