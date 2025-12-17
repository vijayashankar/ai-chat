import { ChatProvider } from "@/context/ChatContext";
import { ChatLayout } from "@/components/Chat/ChatLayout";

export default function Page() {
    return (
        <ChatProvider>
            <ChatLayout />
        </ChatProvider>
    );
}
