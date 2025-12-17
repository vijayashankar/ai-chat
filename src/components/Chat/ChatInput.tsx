"use client";

import React, { useRef, useEffect } from "react";
import { useChat } from "@/context/ChatContext";
import { Send, Loader2 } from "lucide-react";

export function ChatInput() {
    const { sendMessage, isLoading } = useChat();
    const [content, setContent] = React.useState("");
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const handleSubmit = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!content.trim() || isLoading) return;

        const msg = content;
        setContent("");
        if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
        }

        await sendMessage(msg);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
    };

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
        }
    }, [content]);

    return (
        <div className="relative">
            <div className="bg-gray-800/80 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-2 shadow-2xl flex items-end gap-2 ring-1 ring-white/5 focus-within:ring-blue-500/50 transition-all duration-300">
                <textarea
                    ref={textareaRef}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Message AI Chat..."
                    rows={1}
                    className="w-full bg-transparent border-none text-gray-100 placeholder-gray-500 resize-none max-h-[200px] min-h-[50px] py-3 px-4 focus:ring-0 leading-relaxed scrollbar-hide"
                />
                <button
                    onClick={() => handleSubmit()}
                    disabled={!content.trim() || isLoading}
                    className="p-3 mb-1 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed text-white shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center group"
                >
                    {isLoading ? (
                        <Loader2 size={20} className="animate-spin" />
                    ) : (
                        <Send size={20} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    )}
                </button>
            </div>
            <div className="flex justify-center mt-2">
                <p className="text-xs text-gray-500">
                    AI can make mistakes. Please check sensitive info.
                </p>
            </div>
        </div>
    );
}
