import { useCallback, useRef } from 'react'
import { useChatStore } from '../stores'

export function useAIChat() {
  const addMessage = useChatStore((s) => s.addMessage)
  const appendDelta = useChatStore((s) => s.appendDelta)
  const setStreaming = useChatStore((s) => s.setStreaming)
  const setConversationId = useChatStore((s) => s.setConversationId)
  const abortRef = useRef<AbortController | null>(null)

  const sendMessage = useCallback(
    async (symbol: string, message: string, modelId = '', market = 'us') => {
      abortRef.current?.abort()
      abortRef.current = new AbortController()

      addMessage({ role: 'user', content: message })
      setStreaming(true)

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ symbol, message, market, model_id: modelId }),
          signal: abortRef.current.signal,
        })

        const reader = response.body!.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6))
                if (data.delta) appendDelta(data.delta)
                if (data.done && data.conversation_id) {
                  setConversationId(data.conversation_id)
                }
              } catch {}
            }
          }
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          appendDelta(`\n\n[请求失败: ${err.message}]`)
        }
      } finally {
        setStreaming(false)
      }
    },
    [addMessage, appendDelta, setStreaming, setConversationId]
  )

  const cancel = useCallback(() => {
    abortRef.current?.abort()
    setStreaming(false)
  }, [setStreaming])

  return { sendMessage, cancel }
}
