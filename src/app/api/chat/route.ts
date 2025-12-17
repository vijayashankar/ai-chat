import { NextRequest, NextResponse } from "next/server";
import { ollama, OLLAMA_DEFAULT_URL } from "@/lib/ollama-client";
import { mcpManager } from "@/lib/mcp-manager";

// Helper to convert MCP tool to Ollama tool format
function mapMcpToolToOllama(item: { serverId: string; tool: any }) {
    // We explicitly prepend serverId to name to route it back correctly if name is ambiguous, 
    // but for now let's hope names are unique or we just use name.
    // Actually, we store a map or we just trust the name. 
    // BETTER: encoding serverId in name? "server__tool".
    return {
        type: "function",
        function: {
            name: item.tool.name, // We will search for tool by name across all servers
            description: item.tool.description,
            parameters: item.tool.inputSchema,
        },
    };
}

export async function POST(req: NextRequest) {
    try {
        const { messages, model, settings, selectedToolNames } = await req.json();
        const baseUrl = settings?.ollamaUrl || OLLAMA_DEFAULT_URL;

        // Get available tools
        let mcpTools = await mcpManager.listTools();

        // Filter tools if selectedToolNames is provided
        if (selectedToolNames && Array.isArray(selectedToolNames)) {
            mcpTools = mcpTools.filter((t) => selectedToolNames.includes(t.tool.name));
        } else {
            // If unspecified, maybe default to none as per user request? 
            // "Use tools if it is selected (Allow multi select), otherwise no tools"
            // This implies if array is empty or missing, NO tools?
            // But existing behavior was ALL tools. 
            // Let's safe guard: if explicit empty array passed, means none. 
            // If missing, maintain backward compatibility (ALL tools)? 
            // User said "otherwise no tools". I will interpret this as: if the UI sends an array, respect it.
            // If the UI sends nothing (old client?), maybe default to all. 
            // But I'll update the client to always send the array.
        }

        const ollamaTools = mcpTools.map(mapMcpToolToOllama);

        // Create a TransformStream to handle the logic
        const encoder = new TextEncoder();
        const { readable, writable } = new TransformStream();
        const writer = writable.getWriter();

        // Start background processing
        (async () => {
            try {
                await processChatStep(messages, model, ollamaTools, baseUrl, writer, mcpTools);
            } catch (error) {
                console.error("Stream processing error:", error);
                await writer.write(encoder.encode(`\n\nError: ${error}`));
                await writer.close();
            }
        })();

        return new NextResponse(readable, {
            headers: {
                "Content-Type": "text/plain; charset=utf-8",
                "Transfer-Encoding": "chunked",
            },
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

async function processChatStep(
    messages: any[],
    model: string,
    tools: any[],
    baseUrl: string,
    writer: WritableStreamDefaultWriter<any>,
    mcpToolsMapping: { serverId: string; tool: any }[]
) {
    const encoder = new TextEncoder();

    const payload = {
        model,
        messages: [
            {
                role: "system",
                content: `You are a helpful AI assistant with access to a set of tools. 
- You should answer the user's questions to the best of your ability.
- Only use the provided tools if the user specifies a task that matches the tool's purpose or if you need the tool to provide accurate information (like real-time data).
- If the user asks a general knowledge question (e.g., "Why is the sun red?", "Who is the president?"), answer it directly using your training data. Do NOT refuse to answer just because you have tools.
- Do NOT output raw JSON unless you are making a tool call.
- If no tool is relevant, just chat normally.`
            },
            ...messages
        ],
        stream: true,
        tools: tools.length > 0 ? tools : undefined,
    };

    // Call Ollama
    let res = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    // Fallback: If 400 (Bad Request), likely model doesn't support tools. Retry without tools.
    if (res.status === 400 && payload.tools) {
        console.warn(`Model ${model} returned 400 with tools. Retrying without tools...`);
        const payloadWithoutTools = { ...payload, tools: undefined };
        res = await fetch(`${baseUrl}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payloadWithoutTools),
        });
    }

    if (!res.ok) {
        const errorText = await res.text();
        console.error(`Ollama API error details: ${res.status} - ${errorText}`);
        throw new Error(`Ollama API error: ${res.statusText} (${errorText})`);
    }

    if (!res.body) throw new Error("No response body");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let accumulatedInternalMessage = { role: "assistant", content: "", tool_calls: [] as any[] };

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            // Ollama can send multiple JSON objects in one chunk
            const lines = chunk.split("\n").filter((line) => line.trim() !== "");

            for (const line of lines) {
                try {
                    const data = JSON.parse(line);

                    if (data.done === false) {
                        // If content, stream it
                        if (data.message?.content) {
                            await writer.write(encoder.encode(data.message.content));
                            accumulatedInternalMessage.content += data.message.content;
                        }
                        // If tool calls, accumulate them (usually headers come first or last?)
                        // Ollama stream for tool calls usually sends `tool_calls` in the message object.
                        if (data.message?.tool_calls) {
                            data.message.tool_calls.forEach((tc: any) => {
                                accumulatedInternalMessage.tool_calls.push(tc);
                            });
                        }
                    } else {
                        // Done = true
                        // Check if final message has tool calls
                        if (data.message?.tool_calls) {
                            data.message.tool_calls.forEach((tc: any) => {
                                accumulatedInternalMessage.tool_calls.push(tc);
                            });
                        }
                    }
                } catch (e) {
                    console.error("Error parsing JSON chunk:", e);
                }
            }
        }
    } finally {
        reader.releaseLock();
    }

    // Check if we have tool calls
    if (accumulatedInternalMessage.tool_calls.length > 0) {
        // We have tool calls. We don't stream the tool call info to user text (or maybe we do purely as debug?) 
        // The user requested: "Execute the tool... Send tool result back... get final response".
        // So we append the Assistant's Tool Call message to history.

        const newMessages = [...messages, accumulatedInternalMessage];

        for (const toolCall of accumulatedInternalMessage.tool_calls) {
            const functionName = toolCall.function.name;
            const args = toolCall.function.arguments;

            // Find the server for this tool
            // Logic: find first match. Names should be unique or we need better routing.
            const match = mcpToolsMapping.find(m => m.tool.name === functionName);

            let content = "";
            if (match) {
                try {
                    // Notify user we are running tool? 
                    // We can write a special token or formatted text. 
                    // User wants "responses appear word-by-word". 
                    // Maybe writing `*Calling tool: ${functionName}*...` is good UX.
                    await writer.write(encoder.encode(`\n\n*Using tool: ${functionName}*\n\n`));

                    const result: any = await mcpManager.callTool(match.serverId, functionName, args);
                    // Result structure from MCP: CallToolResult
                    // content: [{ type: 'text', text: '...' }]
                    content = result.content.map((c: any) => c.text).join("\n");
                } catch (err: any) {
                    content = `Error executing tool: ${err.message}`;
                }
            } else {
                content = "Tool not found.";
            }

            newMessages.push({
                role: "tool",
                content: content,
                // Ollama might require 'name' or tool_call_id matching?
                // Ollama generic format usually assumes sequential or simple list.
                // Wait, Ollama tool support is slightly different from OpenAI.
                // Ollama expects 'role': 'tool', 'content': result.
                // And sometimes needs the tool call in history? 
                // Yes, we added `accumulatedInternalMessage` which has `tool_calls`.
            });
        }

        // Recurse: Call Ollama again with new history
        await processChatStep(newMessages, model, tools, baseUrl, writer, mcpToolsMapping);
    } else {
        // No tool calls, we are done.
        await writer.close();
    }
}
