import { useEffect, useRef } from 'react'
import { useChatStore } from '../../stores'

export default function ChatWindow() {
  const messages = useChatStore((s) => s.messages)
  const isStreaming = useChatStore((s) => s.isStreaming)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ minHeight: 300, maxHeight: 500 }}>
      {messages.length === 0 && (
        <p className="text-center text-sm text-[var(--muted-foreground)]">
          输入问题开始AI股票对话
        </p>
      )}
      {messages.map((m, i) => (
        <div
          key={i}
          className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          <div
            className={`max-w-[80%] rounded-lg px-4 py-2.5 text-sm whitespace-pre-wrap ${
              m.role === 'user'
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                : 'bg-[var(--muted)]'
            }`}
          >
            {m.content}
            {isStreaming && i === messages.length - 1 && m.role === 'assistant' && (
              <span className="inline-block w-1.5 h-4 ml-0.5 animate-pulse bg-[var(--primary)]" />
            )}
          </div>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
