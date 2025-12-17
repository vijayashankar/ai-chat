import { NextResponse } from "next/server";
import { ollama } from "@/lib/ollama-client";

export async function GET() {
    try {
        const tags = await ollama.getTags();
        return NextResponse.json({ models: tags });
    } catch (error) {
        return NextResponse.json(
            { error: "Failed to fetch tags" },
            { status: 500 }
        );
    }
}
