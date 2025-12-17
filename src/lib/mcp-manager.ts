import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { Tool } from "@modelcontextprotocol/sdk/types.js";
// @ts-ignore
import { EventSource } from "eventsource";

// Polyfill EventSource for Node.js environment if needed
if (!global.EventSource) {
    // @ts-ignore
    global.EventSource = EventSource;
}

export interface MCPServerConfig {
    id: string;
    type: "stdio" | "sse";
    location: string; // Command for stdio, URL for sse
    args?: string[]; // For stdio
}

export class MCPManager {
    private static instance: MCPManager;
    private clients: Map<string, Client> = new Map();
    private configs: Map<string, MCPServerConfig> = new Map();

    private constructor() { }

    public static getInstance(): MCPManager {
        if (!MCPManager.instance) {
            MCPManager.instance = new MCPManager();
        }
        return MCPManager.instance;
    }

    async connect(config: MCPServerConfig) {
        if (this.clients.has(config.id)) {
            console.log(`Already connected to ${config.id}`);
            return;
        }

        // Store config
        this.configs.set(config.id, config);

        let transport;
        if (config.type === "stdio") {
            const command = config.location;
            const args = config.args || [];
            console.log(`Connecting to stdio server: ${command} ${args.join(" ")}`);
            transport = new StdioClientTransport({
                command,
                args,
            });
        } else {
            console.log(`Connecting to SSE server: ${config.location}`);
            transport = new SSEClientTransport(new URL(config.location), {
                eventSourceInit: {
                    // @ts-ignore
                    rejectUnauthorized: false
                } as any
            });
        }

        const client = new Client(
            {
                name: "ak-chat-client",
                version: "1.0.0",
            },
            {
                capabilities: {
                    sampling: {},
                } as any,
            }
        );

        try {
            await client.connect(transport);
            this.clients.set(config.id, client);
            console.log(`Connected to MCP server: ${config.id}`);
        } catch (error) {
            console.error(`Error connecting to ${config.id}:`, error);
            // We keep the config even if connection failed, so user can retry? 
            // Or maybe logging it is enough.
            throw error;
        }
    }

    async disconnect(id: string) {
        const client = this.clients.get(id);
        if (client) {
            try {
                await client.close();
            } catch (e) {
                console.error(`Error closing client ${id}:`, e);
            }
            this.clients.delete(id);
            console.log(`Disconnected from MCP server: ${id}`);
        }
        // Note: we do NOT remove from this.configs so we can toggle it back on.
    }

    async removeServer(id: string) {
        await this.disconnect(id);
        this.configs.delete(id);
    }

    async listServers() {
        // Return all known servers with status
        const list = [];
        for (const [id, config] of this.configs.entries()) {
            list.push({
                id,
                config,
                status: this.clients.has(id) ? "connected" : "disconnected"
            });
        }
        return list;
    }

    async listTools(): Promise<{ serverId: string; tool: Tool }[]> {
        const allTools: { serverId: string; tool: Tool }[] = [];

        for (const [serverId, client] of this.clients.entries()) {
            try {
                const result = await client.listTools();
                result.tools.forEach((tool) => {
                    allTools.push({ serverId, tool });
                });
            } catch (error) {
                console.error(`Error listing tools for server ${serverId}:`, error);
            }
        }
        return allTools;
    }

    async callTool(serverId: string, toolName: string, args: any) {
        const client = this.clients.get(serverId);
        if (!client) {
            throw new Error(`Server ${serverId} not found`);
        }
        return await client.callTool({
            name: toolName,
            arguments: args,
        });
    }
}

// Global singleton for Next.js hot reload persistence
declare global {
    var mcpManager: MCPManager | undefined;
}

export const mcpManager = global.mcpManager || MCPManager.getInstance();
if (process.env.NODE_ENV !== "production") global.mcpManager = mcpManager;
