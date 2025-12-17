"use client";

import React from "react";
import { useChat } from "@/context/ChatContext";
import { Wrench } from "lucide-react";

export function ToolsList({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const { availableTools, selectedToolNames, setSelectedToolNames } = useChat();

    if (!isOpen) return null;

    const toggleTool = (name: string) => {
        setSelectedToolNames(prev => {
            const next = new Set(prev);
            if (next.has(name)) next.delete(name);
            else next.add(name);
            return next;
        });
    };

    const toggleAll = () => {
        if (selectedToolNames.size === availableTools.length) {
            setSelectedToolNames(new Set());
        } else {
            const next = new Set<string>();
            availableTools.forEach((t: any) => next.add(t.tool.name));
            setSelectedToolNames(next);
        }
    };

    return (
        <div className="w-full max-w-4xl mx-auto mt-4 px-4">
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                        <Wrench size={16} className="text-blue-400" />
                        Available Tools
                        <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/20">
                            {selectedToolNames.size} / {availableTools.length} selected
                        </span>
                    </h3>
                    <div className="flex items-center gap-3">
                        <button onClick={toggleAll} className="text-xs text-blue-400 hover:text-blue-300">
                            {selectedToolNames.size === availableTools.length ? "Deselect All" : "Select All"}
                        </button>
                        <button onClick={onClose} className="text-gray-500 hover:text-gray-300 text-xs">
                            Hide
                        </button>
                    </div>
                </div>

                {availableTools.length === 0 ? (
                    <div className="text-center text-gray-500 py-4 text-sm">
                        No tools connected. Check Settings to add MCP servers.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {availableTools.map((item: any, idx: number) => {
                            const isSelected = selectedToolNames.has(item.tool.name);
                            return (
                                <div
                                    key={idx}
                                    onClick={() => toggleTool(item.tool.name)}
                                    className={`
                                        border p-3 rounded-lg transition cursor-pointer select-none flex items-start gap-3
                                        ${isSelected ? 'bg-blue-900/20 border-blue-500/50' : 'bg-gray-900 border-gray-800 hover:border-gray-700'}
                                    `}
                                >
                                    <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-colors ${isSelected ? 'bg-blue-500 border-blue-500' : 'border-gray-600 bg-gray-800'}`}>
                                        {isSelected && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                    </div>
                                    <div>
                                        <div className={`font-mono text-sm font-semibold mb-1 ${isSelected ? 'text-blue-300' : 'text-gray-400'}`}>
                                            {item.tool.name}
                                        </div>
                                        <div className="text-xs text-gray-500 line-clamp-2">
                                            {item.tool.description || "No description provided."}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
