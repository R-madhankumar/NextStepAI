import React, { useEffect, useRef, useState } from 'react'
import { Logo } from './Logo'
import { assistantService, AssistantMessage } from '../../services/assistantService'

/**
 * Floating assistant chat widget — post-login only (App.tsx gates it via
 * AuthContext.isAuthenticated before rendering).
 *
 * Design decisions:
 * - Fixed bottom-right, draggable by the header bar only (not the chat body)
 *   so text selection inside the conversation still works normally.
 * - Minimized state is just the logo in a circle — clicking re-opens the panel
 *   at the same position without losing the conversation.
 * - backdrop-filter blur gives the "glass" look, readable over any page behind it.
 * - Inline styles used (not classes) so the widget is self-contained and works
 *   regardless of which page's CSS is loaded.
 */
export const AssistantWidget: React.FC = () => {
  const [open, setOpen] = useState(false)
  // Tracked from bottom-right corner, matching `right` and `bottom` CSS props
  const [position, setPosition] = useState({ x: 28, y: 28 })
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      role: 'assistant',
      content:
        "Hey — I'm here if you have questions about your results, the roadmap, or how anything on NextStep works.",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const dragging = useRef(false)
  const dragStart = useRef({ mouseX: 0, mouseY: 0, posX: 0, posY: 0 })

  // Auto-scroll to the latest message whenever messages list changes
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // Focus the input when panel opens
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60)
    }
  }, [open])

  const onDragStart = (e: React.MouseEvent) => {
    dragging.current = true
    dragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      posX: position.x,
      posY: position.y,
    }
    window.addEventListener('mousemove', onDragMove)
    window.addEventListener('mouseup', onDragEnd)
  }

  const onDragMove = (e: MouseEvent) => {
    if (!dragging.current) return
    const dx = e.clientX - dragStart.current.mouseX
    const dy = e.clientY - dragStart.current.mouseY
    // position tracks distance from bottom-right: moving right/down DECREASES offset
    setPosition({
      x: Math.max(8, dragStart.current.posX - dx),
      y: Math.max(8, dragStart.current.posY - dy),
    })
  }

  const onDragEnd = () => {
    dragging.current = false
    window.removeEventListener('mousemove', onDragMove)
    window.removeEventListener('mouseup', onDragEnd)
  }

  const send = async () => {
    if (!input.trim() || loading) return
    const userMessage: AssistantMessage = { role: 'user', content: input.trim() }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setInput('')
    setLoading(true)
    try {
      // Send the running history so the model has conversational context
      const reply = await assistantService.chat(messages, userMessage.content)
      setMessages([...nextMessages, { role: 'assistant', content: reply }])
    } catch {
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          content: "Couldn't reach the AI service just now — try again in a moment.",
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  // ─── Minimized button ───────────────────────────────────────────────────────
  if (!open) {
    return (
      <div
        style={{
          position: 'fixed',
          right: position.x,
          bottom: position.y,
          zIndex: 1000,
        }}
      >
        <button
          id="assistant-widget-toggle"
          onClick={() => setOpen(true)}
          title="Open NextStep AI assistant"
          aria-label="Open NextStep AI assistant"
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            border: '1.5px solid rgba(232, 89, 12, 0.2)',
            background: 'rgba(255, 255, 255, 0.92)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            boxShadow: '0 4px 20px rgba(232, 89, 12, 0.22), 0 1px 4px rgba(0,0,0,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'transform 0.18s ease, box-shadow 0.18s ease',
          }}
          onMouseEnter={(e) => {
            ;(e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.08)'
            ;(e.currentTarget as HTMLButtonElement).style.boxShadow =
              '0 6px 28px rgba(232, 89, 12, 0.32), 0 1px 4px rgba(0,0,0,0.10)'
          }}
          onMouseLeave={(e) => {
            ;(e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'
            ;(e.currentTarget as HTMLButtonElement).style.boxShadow =
              '0 4px 20px rgba(232, 89, 12, 0.22), 0 1px 4px rgba(0,0,0,0.08)'
          }}
        >
          <Logo size={30} variant="mark" />
        </button>
      </div>
    )
  }

  // ─── Expanded panel ──────────────────────────────────────────────────────────
  return (
    <div
      style={{
        position: 'fixed',
        right: position.x,
        bottom: position.y,
        zIndex: 1000,
        width: 344,
        height: 460,
        borderRadius: 18,
        background: 'rgba(255, 251, 248, 0.88)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        border: '1px solid rgba(232, 89, 12, 0.15)',
        boxShadow:
          '0 8px 40px rgba(232, 89, 12, 0.18), 0 2px 8px rgba(0,0,0,0.08)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        animation: 'assistantSlideUp 0.22s ease',
      }}
    >
      <style>{`
        @keyframes assistantSlideUp {
          from { opacity: 0; transform: translateY(12px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      {/* ── Header / drag handle ─────────────────────────────────────────── */}
      <div
        id="assistant-widget-header"
        onMouseDown={onDragStart}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          cursor: 'grab',
          borderBottom: '1px solid rgba(232, 89, 12, 0.10)',
          background: 'rgba(255, 255, 255, 0.55)',
          userSelect: 'none',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Logo size={22} />
          <span
            style={{
              fontFamily: 'var(--font-display, "Space Grotesk", sans-serif)',
              fontWeight: 600,
              fontSize: 13.5,
              color: 'var(--color-text, #1f1b18)',
              letterSpacing: '-0.01em',
            }}
          >
            NextStep Assistant
          </span>
        </div>
        <button
          id="assistant-widget-minimize"
          onClick={() => setOpen(false)}
          aria-label="Minimize assistant"
          style={{
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontSize: 17,
            color: 'var(--color-text-muted, #8a7f78)',
            lineHeight: 1,
            padding: '2px 4px',
            borderRadius: 4,
            transition: 'background 0.12s',
          }}
          onMouseEnter={(e) =>
            ((e.currentTarget as HTMLButtonElement).style.background =
              'rgba(232, 89, 12, 0.08)')
          }
          onMouseLeave={(e) =>
            ((e.currentTarget as HTMLButtonElement).style.background = 'none')
          }
        >
          —
        </button>
      </div>

      {/* ── Message list ──────────────────────────────────────────────────── */}
      <div
        id="assistant-widget-messages"
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '14px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '87%',
              padding: '9px 13px',
              borderRadius: m.role === 'user' ? '14px 14px 3px 14px' : '14px 14px 14px 3px',
              fontSize: 13.5,
              lineHeight: 1.48,
              background:
                m.role === 'user'
                  ? 'var(--color-orange-500, #e8590c)'
                  : 'rgba(255, 255, 255, 0.78)',
              color:
                m.role === 'user'
                  ? 'var(--color-text-inverse, #fff9f5)'
                  : 'var(--color-text, #1f1b18)',
              border:
                m.role === 'user'
                  ? 'none'
                  : '1px solid rgba(232, 89, 12, 0.12)',
              boxShadow:
                m.role === 'user'
                  ? '0 2px 8px rgba(232, 89, 12, 0.22)'
                  : '0 1px 4px rgba(0,0,0,0.05)',
            }}
          >
            {m.content}
          </div>
        ))}

        {loading && (
          <div
            style={{
              alignSelf: 'flex-start',
              fontSize: 12,
              color: 'var(--color-text-muted, #8a7f78)',
              fontStyle: 'italic',
              padding: '4px 8px',
            }}
          >
            thinking…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* ── Input bar ─────────────────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          padding: '10px 12px',
          borderTop: '1px solid rgba(232, 89, 12, 0.10)',
          background: 'rgba(255, 255, 255, 0.40)',
          flexShrink: 0,
        }}
      >
        <input
          ref={inputRef}
          id="assistant-widget-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
          placeholder="Ask a question…"
          disabled={loading}
          style={{
            flex: 1,
            padding: '9px 12px',
            borderRadius: 9,
            border: '1.5px solid rgba(232, 89, 12, 0.20)',
            fontSize: 13.5,
            outline: 'none',
            background: 'rgba(255, 255, 255, 0.85)',
            color: 'var(--color-text, #1f1b18)',
            transition: 'border-color 0.15s',
          }}
          onFocus={(e) =>
            ((e.currentTarget as HTMLInputElement).style.borderColor =
              'var(--color-orange-500, #e8590c)')
          }
          onBlur={(e) =>
            ((e.currentTarget as HTMLInputElement).style.borderColor =
              'rgba(232, 89, 12, 0.20)')
          }
        />
        <button
          id="assistant-widget-send"
          onClick={send}
          disabled={loading || !input.trim()}
          aria-label="Send message"
          style={{
            padding: '8px 14px',
            borderRadius: 9,
            border: 'none',
            background:
              loading || !input.trim()
                ? 'rgba(232, 89, 12, 0.35)'
                : 'var(--color-orange-500, #e8590c)',
            color: '#fff9f5',
            fontSize: 13,
            fontWeight: 600,
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            transition: 'background 0.15s, transform 0.1s',
            fontFamily: 'var(--font-body, Inter, sans-serif)',
          }}
          onMouseEnter={(e) => {
            if (!loading && input.trim())
              (e.currentTarget as HTMLButtonElement).style.background =
                'var(--color-orange-600, #b8430d)'
          }}
          onMouseLeave={(e) => {
            if (!loading && input.trim())
              (e.currentTarget as HTMLButtonElement).style.background =
                'var(--color-orange-500, #e8590c)'
          }}
        >
          Send
        </button>
      </div>
    </div>
  )
}
