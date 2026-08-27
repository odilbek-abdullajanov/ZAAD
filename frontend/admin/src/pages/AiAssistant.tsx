import { useState, useRef, useEffect } from 'react'
import { api } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Brain, Send, Bot, User, Trash2 } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'

interface Message {
  sender: 'admin' | 'ai'
  text: string
  time: string
}

interface ActionExecuted {
  action: string
  payload: any
  result: string
}

interface ChatResponse {
  response: string
  action_executed: ActionExecuted | null
}

export function AiAssistantPage() {
  const qc = useQueryClient()
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'ai',
      text: "Salom! Men sizning shaxsiy AI biznes maslahatchingizman. Restoraningiz faoliyati, bugungi tushum, sharhlar yoki menyuni yaxshilash haqida nimalarni bilmoqchisiz?",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userText = input.trim()
    setInput('')
    
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    
    // Add user message
    setMessages((prev) => [...prev, { sender: 'admin', text: userText, time: timeNow }])
    setLoading(true)

    try {
      const res = await api.post<ChatResponse>('/admin/ai/chat', { message: userText })
      
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: res.data.response,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ])

      if (res.data.action_executed && res.data.action_executed.result === 'success') {
        const action = res.data.action_executed
        let actionMsg = ''
        if (action.action === 'add_menu_item') {
          actionMsg = `Menyuga yangi taom muvaffaqiyatli qo'shildi: ${action.payload.name_uz} (${Number(action.payload.price).toLocaleString()} so'm)`
        } else if (action.action === 'delete_menu_item') {
          actionMsg = `Taom menyudan muvaffaqiyatli o'chirildi.`
        } else if (action.action === 'update_reservation_status') {
          actionMsg = `Bron holati muvaffaqiyatli o'zgartirildi: ${action.payload.status === 'confirmed' ? 'Tasdiqlandi' : action.payload.status === 'cancelled' ? 'Bekor qilindi' : 'Yakunlandi'}`
        } else if (action.action === 'update_theme') {
          actionMsg = `Restoran sahifasi dizayni (Theme) muvaffaqiyatli yangilandi!`
        }

        if (actionMsg) {
          setTimeout(() => {
            setMessages((prev) => [
              ...prev,
              {
                sender: 'ai',
                text: `🔔 [TIZIM AMALI]: ${actionMsg}`,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ])
          }, 400)
        }

        // Hot-reload all dashboard screens
        qc.invalidateQueries()
      }
    } catch (err) {
      console.error(err)
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: "Kechirasiz, so'rovingizni qayta ishlashda xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring.",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  function clearChat() {
    setMessages([
      {
        sender: 'ai',
        text: "Suhbat tarixi tozalandi. Qanday yordam bera olaman?",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ])
  }

  return (
    <div className="space-y-6 max-w-4xl h-[calc(100vh-8rem)] flex flex-col">
      {/* Page Header */}
      <div className="flex items-center justify-between border-b border-border/20 pb-4 shrink-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Brain className="h-7 w-7 text-accent" />
            AI Biznes Yordamchi
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Restoraningiz tahlillari va menyu bo'yicha shaxsiy AI maslahatchi
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={clearChat} className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20">
          <Trash2 className="h-4 w-4 mr-1.5" />
          Tozalash
        </Button>
      </div>

      {/* Chat Area Card */}
      <Card className="flex-1 flex flex-col border-border/40 overflow-hidden glass">
        <CardHeader className="py-3 px-4 border-b border-border/20 shrink-0 bg-surface/30">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Bot className="h-4 w-4 text-accent" />
            Llama-3.3 Biznes Konsultant
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 bg-surface/10">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 max-w-[85%] ${
                msg.sender === 'admin' ? 'ml-auto flex-row-reverse' : 'mr-auto'
              }`}
            >
              {/* Avatar */}
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                  msg.sender === 'admin'
                    ? 'bg-accent text-white'
                    : 'bg-surface-elevated border border-border/40 text-accent'
                }`}
              >
                {msg.sender === 'admin' ? (
                  <User className="h-4 w-4" />
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </div>

              {/* Message Bubble */}
              <div className="space-y-1">
                {msg.text.startsWith('🔔') ? (
                  <div className="rounded-2xl px-4 py-3 text-sm font-semibold leading-relaxed bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 rounded-tl-none shadow-sm flex items-center gap-2">
                    <span>{msg.text}</span>
                  </div>
                ) : (
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                      msg.sender === 'admin'
                        ? 'bg-accent text-white rounded-tr-none'
                        : 'bg-surface-elevated border border-border/30 text-text rounded-tl-none'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </div>
                )}
                <div
                  className={`text-[10px] text-text-muted px-1 ${
                    msg.sender === 'admin' ? 'text-right' : 'text-left'
                  }`}
                >
                  {msg.time}
                </div>
              </div>
            </div>
          ))}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex gap-3 max-w-[85%] mr-auto">
              <div className="h-8 w-8 rounded-full bg-surface-elevated border border-border/40 text-accent flex items-center justify-center shrink-0 animate-pulse">
                <Bot className="h-4 w-4" />
              </div>
              <div className="bg-surface-elevated border border-border/30 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </CardContent>

        {/* Input Bar */}
        <div className="p-3 border-t border-border/20 shrink-0 bg-surface/30">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Maslahatchiga savol yozing... (masalan: 'bugungi sotuvlarimizni tahlil qilib ber')"
              className="flex-1"
              required
              disabled={loading}
            />
            <Button type="submit" disabled={loading || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  )
}
