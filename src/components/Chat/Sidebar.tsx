"use client";

import React from "react";
import { useChat } from "@/context/ChatContext";
import { MessageSquare, Plus, ChevronDown, Check } from "lucide-react";

export function Sidebar({ onCloseMobile }: { onCloseMobile: () => void }) {
    const { availableModels, selectedModel, setSelectedModel, setMessages } = useChat();
    const [isModelDropdownOpen, setIsModelDropdownOpen] = React.useState(false);

    const handleNewChat = () => {
        setMessages([]);
        onCloseMobile();
    };

    return (
        <div className="w-64 h-full bg-gray-950 border-r border-gray-800 flex flex-col p-4 shadow-xl">
            <div className="mb-6">
                <button
                    onClick={handleNewChat}
                    className="w-full flex items-center justify-center gap-2 p-3 bg-blue-600 hover:bg-blue-700 rounded-xl transition-all font-medium text-white shadow-lg shadow-blue-500/20"
                >
                    <Plus size={18} />
                    New Chat
                </button>
            </div>

            <div className="mb-6 relative">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">
                    Model
                </label>
                <div className="relative">
                    <button
                        onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
                        className="w-full flex items-center justify-between p-2 bg-gray-900 border border-gray-800 rounded-lg hover:border-gray-700 transition"
                    >
                        <span className="truncate">{selectedModel || "Select a model..."}</span>
                        <ChevronDown size={14} className="text-gray-500" />
                    </button>

                    {isModelDropdownOpen && (
                        <div className="absolute top-full left-0 w-full mt-1 bg-gray-900 border border-gray-800 rounded-lg shadow-2xl z-50 max-h-48 overflow-y-auto">
                            {availableModels.length === 0 ? (
                                <div className="p-2 text-gray-500 text-sm">No models found</div>
                            ) : (
                                availableModels.map((m) => (
                                    <button
                                        key={m}
                                        onClick={() => {
                                            setSelectedModel(m);
                                            setIsModelDropdownOpen(false);
                                        }}
                                        className="w-full text-left p-2 hover:bg-gray-800 text-sm flex items-center justify-between group"
                                    >
                                        <span className={selectedModel === m ? "text-blue-400" : "text-gray-300"}>{m}</span>
                                        {selectedModel === m && <Check size={14} className="text-blue-400" />}
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    History (Memory Only)
                </div>
                <div className="space-y-1">
                    <div className="p-2 rounded-lg bg-gray-900/50 text-sm text-gray-400 border border-transparent hover:border-gray-800 cursor-pointer">
                        Previous chat session...
                    </div>
                </div>
            </div>
        </div>
    );
}
