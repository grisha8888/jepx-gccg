'use client';

import * as React from 'react';
import { useChat } from 'ai/react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Send, Sparkles, Bot, User, AlertCircle, RefreshCw, BarChart3, LineChart, Zap, Copy, Check, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useToast } from '@/components/ui/use-toast';

// Context types for AI chat
export type ChatContext = 'general' | 'simulation' | 'analysis';

interface AiChatProps {
  context?: ChatContext;
  contextId?: number;
  contextData?: {
    simulationName?: string;
    batteryAssetName?: string;
    strategyName?: string;
    netPnl?: string;
    status?: string;
  };
}

// Suggested prompts vary by context
const SUGGESTED_PROMPTS: Record<ChatContext, string[]> = {
  general: [
    "Tell me about my simulations",
    "Tell me about this platform",
    "What was yesterday's price spread in Kyushu?",
    "Which hours are typically best for charging?",
  ],
  simulation: [
    "Explain why this simulation performed this way",
    "What could improve this strategy's returns?",
    "Compare this to typical market conditions",
    "What were the key profit/loss days?",
  ],
  analysis: [
    "What patterns do you see in recent prices?",
    "Which regions have the best spreads today?",
    "Analyze the demand vs price correlation",
    "What's the weather impact on prices?",
  ],
};

// Context display config
const CONTEXT_CONFIG: Record<ChatContext, { label: string; icon: React.ElementType; color: string }> = {
  general: { label: 'General', icon: MessageSquare, color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' },
  simulation: { label: 'Simulation', icon: BarChart3, color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' },
  analysis: { label: 'Analysis', icon: LineChart, color: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' },
};

export function AiChat({ context = 'general', contextId, contextData }: AiChatProps) {
  // Storage key for persisting chat input
  const storageKey = `chat-input-${context}-${contextId || 'default'}`;

  const [showClearConfirm, setShowClearConfirm] = React.useState(false);
  const [currentChatId, setCurrentChatId] = React.useState<number | null>(null);

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    error,
    setInput,
    reload,
    setMessages,
  } = useChat({
    api: '/api/ai/chat',
    body: {
      context,
      contextId,
      contextData,
    },
    onError: (error) => {
      console.error('Chat error:', error);
    },
    onFinish: async (message, options) => {
      // After each message exchange, try to get the latest chat ID
      // The backend saves messages, so we should fetch the chat list to get the ID
      try {
        const response = await fetch('/api/ai/chats');
        if (response.ok) {
          const data = await response.json();
          if (data.chats && data.chats.length > 0) {
            // Get the most recent chat for this context
            const recentChat = data.chats.find((c: any) => c.context === context);
            if (recentChat) {
              setCurrentChatId(recentChat.id);
            }
          }
        }
      } catch (err) {
        console.error('Failed to fetch chat ID:', err);
      }
    },
  });

  const { toast } = useToast();
  const [copiedMessageId, setCopiedMessageId] = React.useState<string | null>(null);

  const contextConfig = CONTEXT_CONFIG[context];
  const ContextIcon = contextConfig.icon;
  const suggestedPrompts = SUGGESTED_PROMPTS[context];

  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  // Restore chat input from localStorage on mount
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedInput = localStorage.getItem(storageKey);
      if (savedInput && !input) {
        setInput(savedInput);
      }
    }
  }, [storageKey, setInput]);

  // Save chat input to localStorage whenever it changes
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      if (input.trim()) {
        localStorage.setItem(storageKey, input);
      } else {
        localStorage.removeItem(storageKey);
      }
    }
  }, [input, storageKey]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSuggestedPrompt = (prompt: string) => {
    setInput(prompt);
  };

  const handleCopyToClipboard = async (content: string, messageId: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageId(messageId);
      toast({
        title: 'Copied to clipboard',
        description: 'Response text has been copied successfully.',
        duration: 2000,
      });

      // Reset the copied state after 2 seconds
      setTimeout(() => {
        setCopiedMessageId(null);
      }, 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      toast({
        title: 'Copy failed',
        description: 'Failed to copy text to clipboard.',
        variant: 'destructive',
        duration: 3000,
      });
    }
  };

  // Custom submit handler that clears stored input after sending
  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    handleSubmit(e);
    // Clear the stored input after the message is sent
    if (typeof window !== 'undefined') {
      localStorage.removeItem(storageKey);
    }
  };

  // Clear chat handler
  const handleClearChat = async () => {
    // If we have a chat ID, delete it from the database
    if (currentChatId) {
      try {
        const response = await fetch(`/api/ai/chats/${currentChatId}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          console.log('Chat deleted from database:', currentChatId);
        } else {
          console.error('Failed to delete chat:', await response.text());
        }
      } catch (error) {
        console.error('Error deleting chat:', error);
      }
    }

    // Clear local state
    setMessages([]);
    setCurrentChatId(null);
    setShowClearConfirm(false);
    toast({
      title: 'Chat cleared',
      description: 'Conversation has been cleared.',
      duration: 2000,
    });
  };

  return (
    <Card className="flex flex-col h-[520px]">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">AI Assistant</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className={`flex items-center gap-1 ${contextConfig.color}`}>
              <ContextIcon className="h-3 w-3" />
              <span className="text-xs">{contextConfig.label}</span>
            </Badge>
            {messages.length > 0 && !showClearConfirm && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowClearConfirm(true)}
                className="h-7 w-7 p-0"
                title="Clear chat"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
            {showClearConfirm && (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowClearConfirm(false)}
                  className="h-7 px-2 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleClearChat}
                  className="h-7 px-2 text-xs"
                >
                  Clear
                </Button>
              </div>
            )}
          </div>
        </div>
        <CardDescription>
          {context === 'simulation' && contextData?.simulationName
            ? `Discussing: ${contextData.simulationName}`
            : context === 'analysis'
            ? 'Analyze market data and trading patterns'
            : 'Ask questions about JEPX prices, simulations, or trading strategies'}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 overflow-y-auto space-y-4 pb-0">
        {error && (
          <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-lg">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <div className="flex-1 text-sm">
              <p className="font-medium">Connection Error</p>
              <p className="text-xs opacity-80">
                {error.message || 'Failed to connect to AI. Please check your configuration.'}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => reload()}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        )}

        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <Bot className="h-12 w-12 mb-4 opacity-50" />
            <p className="text-sm mb-4">Start a conversation with the AI assistant</p>

            {/* Suggested Prompts */}
            <div className="w-full space-y-2">
              <p className="text-xs text-muted-foreground flex items-center gap-1 justify-center">
                <Sparkles className="h-3 w-3" />
                Suggested prompts
              </p>
              <div className="grid gap-2">
                {suggestedPrompts.map((prompt, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    className="text-xs justify-start h-auto py-2 px-3 whitespace-normal text-left"
                    onClick={() => handleSuggestedPrompt(prompt)}
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages
              .filter((message) => {
                // Skip assistant messages with no content (tool-only intermediate messages)
                if (message.role === 'assistant' && (!message.content || !message.content.trim())) {
                  return false;
                }
                return true;
              })
              .map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 group ${
                  message.role === 'assistant' ? 'justify-start' : 'justify-end'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                )}
                <div className="relative">
                  <div
                    className={`rounded-lg px-4 py-2 max-w-[80%] ${
                      message.role === 'assistant'
                        ? 'bg-muted text-foreground'
                        : 'bg-primary text-primary-foreground'
                    }`}
                  >
                    {message.role === 'assistant' ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-sm">{message.content}</p>
                    )}
                  </div>
                  {message.role === 'assistant' && (
                    <button
                      onClick={() => handleCopyToClipboard(message.content, message.id)}
                      className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-background border border-border rounded-md p-1 shadow-sm hover:bg-accent"
                      title="Copy to clipboard"
                      type="button"
                    >
                      {copiedMessageId === message.id ? (
                        <Check className="h-3.5 w-3.5 text-green-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
                {message.role === 'user' && (
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                    <User className="h-4 w-4 text-primary-foreground" />
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <Bot className="h-4 w-4 text-primary animate-pulse" />
                </div>
                <div className="rounded-lg px-4 py-2 bg-muted">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </CardContent>

      <CardFooter className="pt-4">
        <form onSubmit={handleFormSubmit} className="flex w-full gap-2">
          <Input
            placeholder="Ask about prices, strategies, or simulations..."
            value={input}
            onChange={handleInputChange}
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={isLoading || !input.trim()}>
            <Send className="h-4 w-4" />
            <span className="sr-only">Send message</span>
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
}
