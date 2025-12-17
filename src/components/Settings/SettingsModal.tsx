"use client";

import React, { useState } from "react";
import { useChat } from "@/context/ChatContext";
import { X, Server, Plus } from "lucide-react";

export function SettingsModal() {
    const { settings, setSettings, setIsSettingsOpen, refreshTools, availableTools } = useChat();
    const [ollamaUrl, setOllamaUrl] = useState(settings.ollamaUrl);
    const [serverLocation, setServerLocation] = useState("");
    const [isAdding, setIsAdding] = useState(false);

    const handleSave = () => {
        setSettings((prev) => ({ ...prev, ollamaUrl }));
        setIsSettingsOpen(false);
    };

    const addServer = async () => {
        if (!serverLocation) return;
        setIsAdding(true);

        try {
            let configObj;
            try {
                configObj = JSON.parse(serverLocation);
            } catch (e) {
                alert("Invalid JSON format");
                setIsAdding(false);
                return;
            }

            const servers = configObj.mcpServers;
            if (!servers) {
                alert("Missing 'mcpServers' key in JSON");
                setIsAdding(false);
                return;
            }

            for (const [key, value] of Object.entries(servers)) {
                const serverConfig: any = value;
                const type = serverConfig.url ? "sse" : "stdio";
                const location = serverConfig.url || serverConfig.command;
                const args = serverConfig.args || [];

                const newConfig = {
                    id: key,
                    type,
                    location,
                    args
                };

                const res = await fetch("/api/mcp", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "add", config: newConfig })
                });

                if (!res.ok) {
                    const data = await res.json();
                    console.error(`Failed to add ${key}:`, data.error);
                    alert(`Failed to add server '${key}': ${data.error}`);
                    continue; // Skip refresh for this one
                }
            }

            refreshTools();
            alert("Servers imported successfully!");
            setServerLocation("");
        } catch (e) {
            alert("Failed to connect to server: " + e);
        } finally {
            setIsAdding(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-gray-800 flex justify-between items-center bg-gray-900">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Server className="text-blue-500" /> Settings
                    </h2>
                    <button onClick={() => setIsSettingsOpen(false)} className="text-gray-400 hover:text-white transition">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-8">
                    {/* Ollama Config */}
                    <section>
                        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Core</h3>
                        <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700">
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                Ollama Base URL
                            </label>
                            <input
                                type="text"
                                value={ollamaUrl}
                                onChange={(e) => setOllamaUrl(e.target.value)}
                                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 outline-none transition"
                                placeholder="http://10.0.0.16:11434"
                            />
                        </div>
                    </section>

                    {/* MCP Servers */}
                    <section>
                        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex justify-between items-center">
                            MCP Servers
                            <span className="text-xs normal-case bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/20">
                                {availableTools.length} tools available
                            </span>
                        </h3>

                        <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700 space-y-4">
                            <div className="flex flex-col gap-4">
                                {/* Server List */}
                                <div className="space-y-2">
                                    {/* @ts-ignore */}
                                    {useChat().connectedServers.length > 0 && useChat().connectedServers.map((server: any) => (
                                        <div key={server.id} className="bg-gray-800 p-3 rounded-lg flex items-center justify-between border border-gray-700">
                                            <div className="flex flex-col">
                                                <span className="text-white font-medium text-sm">{server.id}</span>
                                                <span className="text-xs text-gray-500 font-mono">
                                                    {server.config.type} • {server.config.type === "stdio" ? server.config.location.split("/").pop() : server.config.location}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <label className="relative inline-flex items-center cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        className="sr-only peer"
                                                        checked={server.status === "connected"}
                                                        onChange={async () => {
                                                            const action = server.status === "connected" ? "remove" : "add";
                                                            const payload = { action, id: server.id, config: server.config };
                                                            try {
                                                                const res = await fetch("/api/mcp", {
                                                                    method: "POST",
                                                                    headers: { "Content-Type": "application/json" },
                                                                    body: JSON.stringify(payload)
                                                                });
                                                                if (!res.ok) {
                                                                    const data = await res.json();
                                                                    throw new Error(data.error || "API failed");
                                                                }
                                                                refreshTools();
                                                            } catch (e: any) {
                                                                console.error("Toggle failed", e);
                                                                alert(`Toggle failed: ${e.message}`);
                                                            }
                                                        }}
                                                    />
                                                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                                </label>

                                                <button
                                                    onClick={async () => {
                                                        if (!confirm("Delete this server configuration?")) return;
                                                        await fetch("/api/mcp", {
                                                            method: "POST",
                                                            headers: { "Content-Type": "application/json" },
                                                            body: JSON.stringify({ action: "delete", id: server.id })
                                                        });
                                                        refreshTools();
                                                    }}
                                                    className="text-red-400 hover:text-red-300 p-2 hover:bg-red-500/10 rounded"
                                                >
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <label className="text-xs text-gray-500 font-mono">Import MCP Configuration (JSON)</label>
                                <textarea
                                    value={serverLocation}
                                    onChange={(e) => setServerLocation(e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 outline-none transition font-mono text-xs min-h-[100px]"
                                    placeholder={`{
  "mcpServers": {
    "time": {
      "command": "uvx",
      "args": ["mcp-server-time"]
    }
  }
}`}
                                />
                                <div className="flex justify-end">
                                    <button
                                        onClick={addServer}
                                        disabled={!serverLocation || isAdding}
                                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg font-medium transition flex items-center gap-2"
                                    >
                                        {isAdding ? "Processing..." : <><Plus size={18} /> Import JSON Config</>}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                <div className="p-6 border-t border-gray-800 bg-gray-900 flex justify-end">
                    <button
                        onClick={handleSave}
                        className="bg-white text-black hover:bg-gray-200 px-6 py-2 rounded-lg font-bold transition"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
