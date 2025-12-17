"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import useSWR from "swr";

export interface Message {
    role: "user" | "assistant" | "system" | "tool";
    content: string;
}

export interface Settings {
    ollamaUrl: string;
    mcpServers: { id: string; type: "stdio" | "sse"; location: string }[];
}

interface ChatContextType {
    messages: Message[];
    setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
    sendMessage: (content: string) => Promise<void>;
    isLoading: boolean;
    selectedModel: string;
    setSelectedModel: (model: string) => void;
    availableModels: string[];
    settings: Settings;
    setSettings: React.Dispatch<React.SetStateAction<Settings>>;
    isSettingsOpen: boolean;
    setIsSettingsOpen: (open: boolean) => void;
    availableTools: any[];
    refreshTools: () => void;
    connectedServers: any[];
    selectedToolNames: Set<string>;
    setSelectedToolNames: React.Dispatch<React.SetStateAction<Set<string>>>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
    const [selectedToolNames, setSelectedToolNames] = useState<Set<string>>(new Set());
    const [connectedServers, setConnectedServers] = useState<any[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedModel, setSelectedModel] = useState<string>("");
    const [settings, setSettings] = useState<Settings>({
        ollamaUrl: "http://10.0.0.16:11434",
        mcpServers: [],
    });
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    // Fetch models
    const { data: tagsData } = useSWR("/api/tags", (url) =>
        fetch(url).then((res) => res.json())
    );

    const availableModels = tagsData?.models?.map((m: any) => m.name) || [];

    // Fetch tools and servers
    const { data: mcpData, mutate: refreshTools } = useSWR("/api/mcp", (url) =>
        fetch(url).then((res) => res.json())
    );

    const availableTools = mcpData?.tools || [];

    // Sync servers
    useEffect(() => {
        if (mcpData?.servers) {
            setConnectedServers(mcpData.servers);
        }
    }, [mcpData]);

    useEffect(() => {
        if (availableModels.length > 0 && !selectedModel) {
            setSelectedModel(availableModels[0]);
        }
    }, [availableModels, selectedModel]);

    // Check new tools and select them by default if they weren't before? 
    // Or just let user manually select? 
    // "Use tools if it is selected (Allow multi select), otherwise no tools"
    // implies opt-in or opt-out. Defaulting to all seems safer for UX unless specified otherwise.
    // But user said "Allow multi select".
    // I will auto-select all newly discovered tools for convenience, 
    // but the user can deselect them.
    useEffect(() => {
        if (availableTools.length > 0) {
            // Only add if we haven't initialized? Or always add new ones?
            // Let's add any new tools to the set.
            setSelectedToolNames(prev => {
                const newSet = new Set(prev);
                availableTools.forEach((t: any) => newSet.add(t.tool.name));
                return newSet;
            });
        }
    }, [availableTools.length]); // dependency on length to detect new tools

    const sendMessage = async (content: string) => {
        if (!content.trim() || !selectedModel) return;

        const userMessage: Message = { role: "user", content };
        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        setIsLoading(true);

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: newMessages,
                    model: selectedModel,
                    settings: { ollamaUrl: settings.ollamaUrl },
                    selectedToolNames: Array.from(selectedToolNames), // Pass active tools
                }),
            });

            if (!response.ok) throw new Error("Failed to send message");
            if (!response.body) throw new Error("No response body");

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let assistantMessage: Message = { role: "assistant", content: "" };

            setMessages((prev) => [...prev, assistantMessage]);

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const text = decoder.decode(value, { stream: true });

                assistantMessage = {
                    ...assistantMessage,
                    content: assistantMessage.content + text
                };

                // Update the last message in state
                setMessages((prev) => {
                    const copy = [...prev];
                    copy[copy.length - 1] = assistantMessage;
                    return copy;
                });
            }
        } catch (error) {
            console.error("Error sending message:", error);
            setMessages((prev) => [
                ...prev,
                { role: "assistant", content: "Error: Failed to get response." },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <ChatContext.Provider
            value={{
                messages,
                setMessages,
                sendMessage,
                isLoading,
                selectedModel,
                setSelectedModel,
                availableModels,
                settings,
                setSettings,
                isSettingsOpen,
                setIsSettingsOpen,
                availableTools,
                refreshTools,
                connectedServers,
                selectedToolNames,
                setSelectedToolNames
            }}
        >
            {children}
        </ChatContext.Provider>
    );
}

export function useChat() {
    const context = useContext(ChatContext);
    if (!context) throw new Error("useChat must be used within a ChatProvider");
    return context;
}
