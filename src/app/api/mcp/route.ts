import { NextRequest, NextResponse } from "next/server";
import { mcpManager } from "@/lib/mcp-manager";

export async function GET() {
    const tools = await mcpManager.listTools();
    const servers = await mcpManager.listServers();
    return NextResponse.json({ tools, servers });
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { action, config, id } = body;

        if (action === "add") {
            await mcpManager.connect(config);
            return NextResponse.json({ success: true });
        } else if (action === "remove") {
            // Disconnect only
            await mcpManager.disconnect(id);
            return NextResponse.json({ success: true });
        } else if (action === "delete") {
            // Completely remove
            await mcpManager.removeServer(id);
            return NextResponse.json({ success: true });
        }

        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    } catch (error: any) {
        console.error("API Error:", error);
        return NextResponse.json({ error: error.message || "Unknown server error" }, { status: 500 });
    }
}
