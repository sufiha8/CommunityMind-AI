import { useState, useRef, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListGeminiConversations, 
  useCreateGeminiConversation, 
  useGetGeminiConversation,
  getListGeminiConversationsQueryKey,
  getGetGeminiConversationQueryKey
} from "@workspace/api-client-react";
import { Bot, User, Send, Plus, Trash2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

export function Chat() {
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamContent, setStreamContent] = useState("");
  
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: conversations, isLoading: loadingConvos } = useListGeminiConversations();
  const createConvo = useCreateGeminiConversation();
  
  // Use enabled: !!activeId to only fetch when an ID is selected
  const { data: activeConversation, isLoading: loadingChat } = useGetGeminiConversation(
    activeId!,
    { query: { enabled: !!activeId, queryKey: getGetGeminiConversationQueryKey(activeId!) } }
  );

  // Auto-select first conversation if none selected
  useEffect(() => {
    if (conversations && conversations.length > 0 && !activeId && !loadingConvos) {
      setActiveId(conversations[0].id);
    }
  }, [conversations, activeId, loadingConvos]);

  // Scroll to bottom when messages change or streaming
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConversation?.messages, streamContent]);

  const handleNewChat = () => {
    createConvo.mutate(
      { data: { title: "New Analysis " + new Date().toLocaleTimeString() } },
      {
        onSuccess: (newConvo) => {
          queryClient.invalidateQueries({ queryKey: getListGeminiConversationsQueryKey() });
          setActiveId(newConvo.id);
        }
      }
    );
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeId || isStreaming) return;

    const userMsg = input.trim();
    setInput("");
    
    // Optimistically update local cache with user message
    queryClient.setQueryData(getGetGeminiConversationQueryKey(activeId), (old: any) => {
      if (!old) return old;
      return {
        ...old,
        messages: [...old.messages, { id: Date.now(), role: "user", content: userMsg, createdAt: new Date().toISOString() }]
      };
    });

    setIsStreaming(true);
    setStreamContent("");

    try {
      const response = await fetch(`/api/gemini/conversations/${activeId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: userMsg })
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.done) {
                // Done streaming, refetch to get official db record
                queryClient.invalidateQueries({ queryKey: getGetGeminiConversationQueryKey(activeId) });
              } else if (data.content) {
                accumulated += data.content;
                setStreamContent(accumulated);
              }
            } catch (e) {
              // ignore parse error on partial chunks if any
            }
          }
        }
      }
    } catch (error) {
      console.error("Stream error:", error);
    } finally {
      setIsStreaming(false);
      setStreamContent("");
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] bg-card border border-border rounded-xl shadow-sm flex overflow-hidden">
      {/* Sidebar for conversations */}
      <div className="w-64 border-r border-border bg-secondary/30 flex flex-col">
        <div className="p-4 border-b border-border flex justify-between items-center bg-card">
          <span className="font-bold text-sm tracking-tight text-foreground">Threads</span>
          <Button variant="ghost" size="icon" onClick={handleNewChat} disabled={createConvo.isPending} className="h-8 w-8 text-chart-3">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <ScrollArea className="flex-1 p-3">
          {loadingConvos ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <div className="space-y-1">
              {conversations?.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm truncate transition-colors ${
                    activeId === c.id 
                      ? "bg-chart-3/20 text-chart-3 font-semibold shadow-sm" 
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {c.title}
                </button>
              ))}
              {conversations?.length === 0 && (
                <div className="text-xs text-muted-foreground text-center p-4">No threads yet.</div>
              )}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col bg-background relative">
        <div className="p-4 border-b border-border bg-card/50 flex items-center gap-3 backdrop-blur-sm sticky top-0 z-10">
          <div className="bg-chart-3/20 p-1.5 rounded-md">
            <ShieldAlert className="w-5 h-5 text-chart-3" />
          </div>
          <div>
            <h2 className="font-bold text-sm text-foreground">Decision Intelligence AI</h2>
            <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Powered by Gemini</p>
          </div>
        </div>

        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 space-y-6"
        >
          {loadingChat && activeId ? (
            <div className="space-y-4">
              <Skeleton className="h-16 w-3/4 ml-auto rounded-xl rounded-tr-sm" />
              <Skeleton className="h-24 w-3/4 rounded-xl rounded-tl-sm" />
            </div>
          ) : activeConversation?.messages?.length === 0 && !isStreaming ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-60">
              <ShieldAlert className="w-16 h-16 text-chart-3 mb-4" />
              <h3 className="text-xl font-bold mb-2">How can I assist operations?</h3>
              <p className="text-sm max-w-sm">Ask about complaint trends, request predictions, or analyze civic data anomalies.</p>
            </div>
          ) : (
            <>
              {activeConversation?.messages?.map((m) => (
                <MessageBubble key={m.id} role={m.role} content={m.content} />
              ))}
              {isStreaming && (
                <MessageBubble role="model" content={streamContent || "..."} streaming />
              )}
            </>
          )}
        </div>

        <div className="p-4 bg-card border-t border-border">
          <form onSubmit={sendMessage} className="relative flex items-center">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Query intelligence database..."
              className="pr-12 bg-secondary border-secondary-border focus-visible:ring-chart-3 h-12 rounded-xl"
              disabled={isStreaming || !activeId}
            />
            <Button 
              type="submit" 
              size="icon" 
              disabled={!input.trim() || isStreaming || !activeId}
              className="absolute right-1.5 h-9 w-9 bg-chart-3 hover:bg-chart-3/90 text-primary-foreground rounded-lg"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ role, content, streaming }: { role: string, content: string, streaming?: boolean }) {
  const isUser = role === "user";
  
  return (
    <div className={`flex gap-3 max-w-[85%] ${isUser ? "ml-auto flex-row-reverse" : ""}`}>
      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
        isUser ? "bg-primary text-primary-foreground" : "bg-chart-3/20 text-chart-3 border border-chart-3/30"
      }`}>
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>
      <div className={`p-4 rounded-2xl ${
        isUser 
          ? "bg-primary text-primary-foreground rounded-tr-sm" 
          : "bg-secondary text-foreground rounded-tl-sm border border-border"
      } ${streaming ? "animate-pulse" : ""}`}>
        <div className="prose prose-sm dark:prose-invert prose-p:leading-relaxed max-w-none whitespace-pre-wrap">
          {content}
        </div>
      </div>
    </div>
  );
}
