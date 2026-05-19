import { create } from 'zustand'
import type { TimeRange } from '../types'

interface UIStore {
  theme: 'light' | 'dark'
  sidebarOpen: boolean
  toggleTheme: () => void
  toggleSidebar: () => void
}

export const useUIStore = create<UIStore>((set) => ({
  theme: 'light',
  sidebarOpen: true,
  toggleTheme: () =>
    set((s) => {
      const next = s.theme === 'light' ? 'dark' : 'light'
      document.documentElement.classList.toggle('dark', next === 'dark')
      return { theme: next }
    }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
}))

interface ChartStore {
  timeRange: TimeRange
  activeIndicators: string[]
  setTimeRange: (r: TimeRange) => void
  toggleIndicator: (name: string) => void
}

export const useChartStore = create<ChartStore>((set) => ({
  timeRange: '6mo',
  activeIndicators: ['MA'],
  setTimeRange: (r) => set({ timeRange: r }),
  toggleIndicator: (name) =>
    set((s) => ({
      activeIndicators: s.activeIndicators.includes(name)
        ? s.activeIndicators.filter((i) => i !== name)
        : [...s.activeIndicators, name],
    })),
}))

interface SearchStore {
  query: string
  isOpen: boolean
  setQuery: (q: string) => void
  setOpen: (o: boolean) => void
}

export const useSearchStore = create<SearchStore>((set) => ({
  query: '',
  isOpen: false,
  setQuery: (q) => set({ query: q }),
  setOpen: (o) => set({ isOpen: o }),
}))

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface ChatStore {
  messages: ChatMessage[]
  isStreaming: boolean
  conversationId: string | null
  addMessage: (m: ChatMessage) => void
  appendDelta: (delta: string) => void
  setStreaming: (v: boolean) => void
  setConversationId: (id: string) => void
  clearChat: () => void
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],
  isStreaming: false,
  conversationId: null,
  addMessage: (m) => set((s) => ({ messages: [...s.messages, m] })),
  appendDelta: (delta) =>
    set((s) => {
      const msgs = [...s.messages]
      const last = msgs[msgs.length - 1]
      if (last && last.role === 'assistant') {
        msgs[msgs.length - 1] = { ...last, content: last.content + delta }
      } else {
        msgs.push({ role: 'assistant', content: delta })
      }
      return { messages: msgs }
    }),
  setStreaming: (v) => set({ isStreaming: v }),
  setConversationId: (id) => set({ conversationId: id }),
  clearChat: () => set({ messages: [], conversationId: null }),
}))
