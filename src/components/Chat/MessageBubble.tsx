import React from "react";
import ReactMarkdown from "react-markdown";
import { User, Sparkles, Wrench } from "lucide-react";
import { Message } from "@/context/ChatContext";

export function MessageBubble({ message }: { message: Message }) {
    const isUser = message.role === "user";
    const isTool = message.role === "tool";
    const isAssistant = message.role === "assistant";

    // System messages or others?
    if (message.role === "system") return null; // Or show hidden

    if (isTool) {
        return (
            <div className="flex gap-4 mb-6 px-4 opacity-75">
                <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0 border border-purple-500/20 text-purple-400">
                    <Wrench size={14} />
                </div>
                <div className="flex-1 overflow-hidden">
                    <div className="text-xs font-semibold text-purple-400 mb-1 uppercase tracking-wide">
                        Tool Output
                    </div>
                    <div className="bg-gray-900 border border-purple-500/20 rounded-lg p-3 text-sm font-mono text-gray-300 overflow-x-auto whitespace-pre-wrap">
                        {message.content}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`flex gap-4 mb-8 px-4 ${isUser ? "flex-row-reverse" : ""}`}>
            {/* Avatar */}
            <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-lg ${isUser
                    ? "bg-blue-600 text-white"
                    : "bg-gradient-to-br from-green-400 to-blue-500 text-white"
                    }`}
            >
                {isUser ? <User size={16} /> : <Sparkles size={16} />}
            </div>

            {/* Content */}
            <div className={`flex flex-col max-w-[85%] ${isUser ? "items-end" : "items-start"}`}>
                <div className="font-semibold text-sm text-gray-400 mb-1 px-1">
                    {isUser ? "You" : "AI Chat"}
                </div>
                <div
                    className={`prose prose-invert prose-p:leading-relaxed prose-pre:bg-gray-900 prose-pre:border prose-pre:border-gray-800 max-w-none rounded-2xl px-6 py-4 shadow-sm ${isUser
                        ? "bg-blue-600/10 border border-blue-600/20 text-blue-100 rounded-tr-sm"
                        : "bg-gray-800/50 border border-gray-700/50 text-gray-100 rounded-tl-sm shadow-xl"
                        }`}
                >
                    {isAssistant ? (
                        <ReactMarkdown
                            components={{
                                // Custom components if needed
                                pre: ({ node, ...props }) => <pre className="overflow-auto my-2 rounded-lg bg-black/50 p-0" {...props} />,
                                code: ({ node, ...props }) => {
                                    // A simplistic way to handle inline vs block
                                    // @ts-ignore
                                    const isInline = !String(props.children).includes('\n') && !props.className;
                                    return isInline
                                        ? <code className="bg-gray-700/50 px-1 py-0.5 rounded text-blue-300" {...props} />
                                        : <code {...props} />
                                }
                            }}
                        >
                            {message.content || ""}
                        </ReactMarkdown>
                    ) : (
                        <div className="whitespace-pre-wrap">{message.content}</div>
                    )}
                </div>
            </div>
        </div>
    );
}
