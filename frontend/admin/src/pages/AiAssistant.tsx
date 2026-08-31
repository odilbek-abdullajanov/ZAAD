import { useState, useRef, useEffect } from 'react'
import { api } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Brain, Send, Bot, User, Trash2, Sparkles } from 'lucide-react'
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userText = input.trim()
    setInput('')
    
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    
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
    <div className="space-y-6 max-w-4xl h-[calc(100vh-8rem)] flex flex-col font-outfit pb-6">
      {/* Title Header Banner */}
      <div className="flex items-center justify-between p-6 rounded-[2rem] bg-white/90 dark:bg-[#24211E]/90 border border-stone-200/90 dark:border-stone-800 shadow-soft-md backdrop-blur-xl shrink-0">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#FFE4E1] dark:bg-[#FFB7B2]/15 border border-[#FFB7B2]/40 text-[#292524] dark:text-[#FFB7B2] text-[11px] font-semibold tracking-wide shadow-soft-sm">
            <Brain className="w-3.5 h-3.5" />
            <span>AI Boshqaruv Maslahatchisi</span>
          </div>
          <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FDFCF8] tracking-tight">
            AI Biznes Yordamchi
          </h1>
          <p className="text-xs text-[#78716C] dark:text-[#A8A29E] font-medium">
            Restoraningiz tahlillari va menyu bo'yicha shaxsiy AI maslahatchi
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={clearChat} className="rounded-2xl border-stone-200 dark:border-stone-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-xs font-bold">
          <Trash2 className="h-4 w-4 mr-1.5" />
          Tozalash
        </Button>
      </div>

      {/* Chat Area Card */}
      <Card className="flex-1 flex flex-col border border-stone-200/90 dark:border-stone-800 overflow-hidden bg-white/95 dark:bg-[#24211E]/95 rounded-[2rem] shadow-soft-md">
        <CardHeader className="py-3.5 px-6 border-b border-stone-100 dark:border-stone-800 shrink-0 bg-stone-50/50 dark:bg-stone-900/30">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-[#292524] dark:text-[#FDFCF8]">
            <Bot className="h-4 w-4 text-[#292524] dark:text-[#FFB7B2]" />
            Llama-3.3 Biznes Konsultant
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0 bg-stone-50/30 dark:bg-stone-950/20 custom-scrollbar">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 max-w-[85%] ${
                msg.sender === 'admin' ? 'ml-auto flex-row-reverse' : 'mr-auto'
              }`}
            >
              {/* Avatar */}
              <div
                className={`h-9 w-9 rounded-2xl flex items-center justify-center shrink-0 shadow-soft-sm font-bold ${
                  msg.sender === 'admin'
                    ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524]'
                    : 'bg-[#FFE4E1] text-[#292524] border border-[#FFB7B2]/40 dark:bg-stone-800 dark:text-[#FFB7B2]'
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
                  <div className="rounded-[1.5rem] px-4 py-3 text-xs font-semibold leading-relaxed bg-[#E8EFE8] border border-stone-200 text-[#292524] dark:bg-stone-800 dark:text-[#FDFCF8] rounded-tl-none shadow-soft-sm flex items-center gap-2">
                    <span>{msg.text}</span>
                  </div>
                ) : (
                  <div
                    className={`rounded-[1.5rem] px-4 py-3 text-sm leading-relaxed shadow-soft-sm font-medium ${
                      msg.sender === 'admin'
                        ? 'bg-[#292524] text-white dark:bg-[#FFB7B2] dark:text-[#292524] rounded-tr-none'
                        : 'bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 text-[#292524] dark:text-[#FDFCF8] rounded-tl-none'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </div>
                )}
                <div
                  className={`text-[10px] text-[#78716C] dark:text-stone-500 px-1 font-semibold ${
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
              <div className="h-9 w-9 rounded-2xl bg-[#FFE4E1] border border-[#FFB7B2]/40 text-[#292524] flex items-center justify-center shrink-0 animate-pulse font-bold">
                <Bot className="h-4 w-4" />
              </div>
              <div className="bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-[1.5rem] rounded-tl-none px-4 py-3 shadow-soft-sm flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-[#292524] dark:bg-[#FFB7B2] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-[#292524] dark:bg-[#FFB7B2] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-[#292524] dark:bg-[#FFB7B2] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </CardContent>

        {/* Input Bar */}
        <div className="p-4 border-t border-stone-100 dark:border-stone-800 shrink-0 bg-white/50 dark:bg-stone-900/40">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Maslahatchiga savol yozing... (masalan: 'bugungi sotuvlarimizni tahlil qilib ber')"
              className="flex-1 rounded-2xl border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900"
              required
              disabled={loading}
            />
            <Button type="submit" disabled={loading || !input.trim()} className="bg-[#292524] hover:bg-[#3d3835] text-white dark:bg-[#FFB7B2] dark:hover:bg-[#ffa9a3] dark:text-[#292524] font-bold rounded-2xl shadow-soft px-5">
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  )
}
