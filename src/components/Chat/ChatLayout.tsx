"use client";

import React, { useState } from "react";
import { Sidebar } from "./Sidebar";
import { ChatInput } from "./ChatInput";
import { MessageList } from "./MessageList";
import { SettingsModal } from "../Settings/SettingsModal";
import { ToolsList } from "./ToolsList";
import { useChat } from "@/context/ChatContext";
import { Menu, Wrench } from "lucide-react";

export function ChatLayout() {
    const { isSettingsOpen, setIsSettingsOpen } = useChat();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isToolsOpen, setIsToolsOpen] = useState(false);

    return (
        <div className="flex h-screen bg-gray-900 text-gray-100 font-sans overflow-hidden">
            {/* Mobile Sidebar Toggle */}
            <div className="md:hidden absolute top-4 left-4 z-50">
                <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 bg-gray-800 rounded-md">
                    <Menu size={20} />
                </button>
            </div>

            {/* Sidebar */}
            <div className={`${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-transform fixed md:relative z-40 h-full`}>
                <Sidebar onCloseMobile={() => setIsSidebarOpen(false)} />
            </div>

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col items-center relative w-full">
                <header className="w-full p-4 border-b border-gray-800 flex justify-end md:justify-between items-center bg-gray-900/50 backdrop-blur-md absolute top-0 z-30">
                    <div className="hidden md:block font-bold text-lg text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
                        AI Chat
                    </div>
                    <button
                        onClick={() => setIsSettingsOpen(true)}
                        className="px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors border border-gray-700"
                    >
                        Settings
                    </button>
                </header>

                <main className="flex-1 w-full max-w-4xl pt-16 pb-4 px-4 overflow-hidden flex flex-col">
                    <MessageList />
                </main>

                <footer className="w-full max-w-4xl px-4 pb-6 flex flex-col gap-2">
                    <ChatInput />

                    <div className="flex justify-center">
                        <button
                            onClick={() => setIsToolsOpen(!isToolsOpen)}
                            className="text-xs flex items-center gap-1.5 text-gray-500 hover:text-blue-400 transition-colors py-1 px-3 rounded-full hover:bg-blue-500/10"
                        >
                            <Wrench size={12} />
                            {isToolsOpen ? "Hide Tools" : "Show Tools"}
                        </button>
                    </div>

                    {isToolsOpen && <ToolsList isOpen={isToolsOpen} onClose={() => setIsToolsOpen(false)} />}
                </footer>
            </div>

            {/* Modals */}
            {isSettingsOpen && <SettingsModal />}
        </div>
    );
}
