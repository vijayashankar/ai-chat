"use client";

import React, { useEffect, useRef } from "react";
import { useChat } from "@/context/ChatContext";
import { MessageBubble } from "./MessageBubble";
import { Loader2 } from "lucide-react";

export function MessageList() {
    const { messages, isLoading } = useChat();
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    return (
        <div className="flex-1 w-full max-w-4xl mx-auto">
            {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-500 opacity-50 mt-20">
                    <div className="text-4xl font-bold mb-4 text-gray-700">AI Chat</div>
                    <p>Select a model and start chatting.</p>
                </div>
            ) : (
                messages.map((msg, idx) => (
                    <MessageBubble key={idx} message={msg} />
                ))
            )}
            {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
                <div className="flex items-center gap-2 text-gray-500 text-sm ml-12 animate-pulse">
                    <Loader2 size={16} className="animate-spin" />
                    AI Chat is thinking...
                </div>
            )}
            <div ref={bottomRef} className="h-4" />
        </div>
    );
}
