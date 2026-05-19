import { useState } from 'react'
import { Send, Square } from 'lucide-react'

interface Props {
  onSend: (message: string) => void
  onCancel: () => void
  isStreaming: boolean
}

export default function ChatInput({ onSend, onCancel, isStreaming }: Props) {
  const [value, setValue] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (value.trim() && !isStreaming) {
      onSend(value.trim())
      setValue('')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 p-3 border-t border-[var(--border)]">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="问任何关于这只股票的问题..."
        disabled={isStreaming}
        className="flex-1 px-3 py-2 rounded-lg text-sm border border-[var(--border)] bg-[var(--muted)] outline-none focus:ring-2 disabled:opacity-50"
      />
      {isStreaming ? (
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg font-medium text-sm transition-colors flex items-center gap-1 bg-[#ef4444] text-white"
        >
          <Square size={14} fill="#fff" /> 停止
        </button>
      ) : (
        <button
          type="submit"
          disabled={!value.trim()}
          className="px-4 py-2 rounded-lg font-medium text-sm transition-colors flex items-center gap-1 disabled:opacity-50 bg-[var(--primary)] text-[var(--primary-foreground)]"
        >
          <Send size={14} /> 发送
        </button>
      )}
    </form>
  )
}
