'use client';

import * as React from 'react';
import { AiChat, ChatContext } from './ai-chat';
import { Button } from '@/components/ui/button';
import { MessageSquare, X, ChevronDown, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FloatingAiChatProps {
  context?: ChatContext;
  contextId?: number;
  contextData?: {
    simulationName?: string;
    batteryAssetName?: string;
    strategyName?: string;
    netPnl?: string;
    status?: string;
  };
  defaultOpen?: boolean;
}

export function FloatingAiChat({
  context = 'general',
  contextId,
  contextData,
  defaultOpen = true
}: FloatingAiChatProps) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);

  return (
    <>
      {/* Floating Chat Panel */}
      <div
        className={cn(
          'fixed bottom-24 right-6 z-50 transition-all duration-300 ease-in-out transform-gpu',
          // Responsive width
          'w-[calc(100vw-3rem)] sm:w-[420px]',
          // Max width on mobile
          'max-w-[420px]',
          isOpen
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
        )}
      >
        <div className="relative shadow-2xl rounded-xl border border-border bg-card overflow-hidden">
          {/* Header with minimize button */}
          <div className="absolute top-3 right-12 z-10">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-full hover:bg-accent/80"
              onClick={() => setIsOpen(false)}
              title="Minimize"
            >
              <ChevronDown className="h-4 w-4" />
              <span className="sr-only">Minimize chat</span>
            </Button>
          </div>

          <AiChat
            context={context}
            contextId={contextId}
            contextData={contextData}
          />
        </div>
      </div>

      {/* Floating Action Button (FAB) - Prominent AI Assistant */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'fixed bottom-6 right-6 z-50 transition-all duration-300 transform-gpu',
          'hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
          'shadow-lg hover:shadow-xl',
          isOpen
            ? 'h-14 w-14 rounded-full bg-muted text-muted-foreground hover:bg-muted/80'
            : 'h-auto rounded-full bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 bg-[length:200%_100%] animate-gradient text-white px-5 py-3.5'
        )}
      >
        {isOpen ? (
          <X className="h-6 w-6 mx-auto" />
        ) : (
          <div className="flex items-center gap-2.5">
            {/* Pulsing glow effect */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 opacity-75 blur-md animate-pulse" />

            <div className="relative flex items-center gap-2.5">
              <div className="relative">
                <Sparkles className="h-5 w-5 animate-pulse" />
              </div>
              <span className="font-semibold text-sm whitespace-nowrap">Ask AI Assistant</span>
              {/* Notification badge */}
              <span className="flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-2.5 w-2.5 rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
              </span>
            </div>
          </div>
        )}
        <span className="sr-only">{isOpen ? 'Close AI Assistant' : 'Open AI Assistant'}</span>
      </button>
    </>
  );
}
