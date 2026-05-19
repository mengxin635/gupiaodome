import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Moon, Sun, Menu } from 'lucide-react'
import { useUIStore, useSearchStore } from '../../stores'

export default function Header() {
  const navigate = useNavigate()
  const [inputValue, setInputValue] = useState('')
  const theme = useUIStore((s) => s.theme)
  const toggleTheme = useUIStore((s) => s.toggleTheme)
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const setQuery = useSearchStore((s) => s.setQuery)

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputValue.trim()) {
      setQuery(inputValue.trim())
      navigate(`/search?q=${encodeURIComponent(inputValue.trim())}`)
    }
  }

  return (
    <header className="h-14 border-b border-[var(--border)] flex items-center justify-between px-4 sticky top-0 z-10 bg-[var(--card)]">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="lg:hidden p-1.5 rounded hover:bg-[var(--muted)]"
        >
          <Menu size={20} />
        </button>
        <form onSubmit={handleSearch} className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
          />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="搜索股票代码或名称..."
            className="w-80 pl-9 pr-4 py-2 rounded-lg text-sm border border-[var(--border)] bg-[var(--muted)] outline-none transition-colors focus:ring-2"
          />
        </form>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-[var(--muted)] transition-colors"
          title={theme === 'light' ? '切换暗色模式' : '切换亮色模式'}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
      </div>
    </header>
  )
}
