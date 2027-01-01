import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Compass,
  Copy,
  Lightbulb,
  Loader2,
  Menu,
  Moon,
  PanelLeftOpen,
  PenLine,
  RefreshCw,
  Square,
  SquarePen,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { conversationApi } from '../lib/api.js';
import { formatTime, getInitials, normalizeMessages } from '../lib/format.js';
import BrandLogo from './BrandLogo.jsx';
import MarkdownMessage from './MarkdownMessage.jsx';
import Sidebar from './Sidebar.jsx';

const MAX_MESSAGE_LENGTH = 10000;

// Kept concise so they also satisfy the current backend title maxlength: 60 schema
const STARTER_PROMPTS = [
  {
    icon: Lightbulb,
    label: 'Explain a concept',
    prompt: 'Explain async/await in JavaScript simply',
  },
  {
    icon: Code2,
    label: 'Write code',
    prompt: 'Build a React debounce hook example',
  },
  {
    icon: Compass,
    label: 'Plan & organize',
    prompt: 'Give me a 7-day plan to learn MongoDB',
  },
  {
    icon: PenLine,
    label: 'Draft & polish',
    prompt: 'Write a short follow-up email after an interview',
  },
];

function MessageRow({ message, userName, onCopy, copiedId, onRetry }) {
  const isUser = message.role === 'user';
  const isCopied = copiedId === message.id;

  return (
    <div className={`message-row ${isUser ? 'user' : 'assistant'}`}>
      <div className="message-avatar" aria-hidden="true">
        {isUser ? (
          <span>{getInitials(userName)}</span>
        ) : (
          <BrandLogo size={28} />
        )}
      </div>

      <div className="message-content-wrap">
        <div className="message-meta">
          <span className="message-author">{isUser ? 'You' : 'Sah Bot'}</span>
          {message.createdAt && (
            <span className="message-time">{formatTime(message.createdAt)}</span>
          )}
        </div>

        <div
          className={`message-bubble ${isUser ? 'user-bubble' : 'assistant-bubble'} ${
            message.isError ? 'error-bubble' : ''
          }`}
        >
          {isUser ? (
            <p className="user-text">{message.content}</p>
          ) : message.content ? (
            <>
              <MarkdownMessage content={message.content} />
              {message.isStreaming && <span className="stream-cursor" aria-hidden="true" />}
            </>
          ) : message.isStreaming ? (
            <div className="typing-dots" aria-label="Sah Bot is thinking">
              <span />
              <span />
              <span />
            </div>
          ) : message.isError ? (
            <div className="inline-error-msg">
              <AlertCircle size={15} />
              <span>{message.errorText || 'Failed to generate response.'}</span>
            </div>
          ) : null}

          {message.content && message.isError && (
            <div className="inline-error-msg inline-error-footer">
              <AlertCircle size={14} />
              <span>{message.errorText || 'Response was interrupted.'}</span>
            </div>
          )}
        </div>

        {!isUser && !message.isStreaming && (
          <div className="message-actions">
            {message.content && (
              <button
                type="button"
                className="msg-action-btn"
                onClick={() => onCopy(message.id, message.content)}
                aria-label="Copy message"
              >
                {isCopied ? <Check size={14} /> : <Copy size={14} />}
                <span>{isCopied ? 'Copied' : 'Copy'}</span>
              </button>
            )}
            {message.isError && message.retryPrompt && (
              <button
                type="button"
                className="msg-action-btn"
                onClick={() => onRetry(message.retryPrompt)}
                aria-label="Retry message"
              >
                <RefreshCw size={14} />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChatWorkspace({ theme, onToggleTheme }) {
  const { user, logout } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  const [activeConversationId, setActiveConversationId] = useState(null);
  const [activeTitle, setActiveTitle] = useState('');
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const abortRef = useRef(null);
  const textareaRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const stickToBottomRef = useRef(true);
  const activeIdRef = useRef(null);

  useEffect(() => {
    activeIdRef.current = activeConversationId;
  }, [activeConversationId]);

  const loadConversations = useCallback(async () => {
    try {
      const list = await conversationApi.list();
      setConversations(list);
    } catch (err) {
      setBannerError(err?.message || 'Could not load conversation history.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadConversations]);

  const scrollToBottom = useCallback((behavior = 'auto') => {
    const el = scrollAreaRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    stickToBottomRef.current = true;
    setShowScrollBtn(false);
  }, []);

  useEffect(() => {
    if (stickToBottomRef.current) {
      scrollToBottom(isStreaming ? 'auto' : 'smooth');
    }
  }, [messages, isStreaming, scrollToBottom]);

  const handleScroll = () => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNearBottom = distanceFromBottom < 120;
    stickToBottomRef.current = isNearBottom;
    setShowScrollBtn(!isNearBottom && messages.length > 0);
  };

  // Auto-resize composer textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 180)}px`;
  }, [input]);

  const upsertConversationInSidebar = useCallback((conv) => {
    if (!conv?.id) return;
    setConversations((prev) => {
      const item = {
        id: conv.id,
        title: conv.title || 'New conversation',
        updatedAt: conv.updatedAt || new Date().toISOString(),
      };
      const rest = prev.filter((c) => c.id !== conv.id);
      return [item, ...rest];
    });
  }, []);

  const handleStopStreaming = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const handleNewChat = useCallback(() => {
    handleStopStreaming();
    setActiveConversationId(null);
    activeIdRef.current = null;
    setActiveTitle('');
    setMessages([]);
    setBannerError('');
    setIsStreaming(false);
    setLoadingMessages(false);
    setShowScrollBtn(false);
    stickToBottomRef.current = true;
    textareaRef.current?.focus();
  }, [handleStopStreaming]);

  const handleSelectConversation = useCallback(
    async (conversationId) => {
      if (conversationId === activeIdRef.current && !loadingMessages) return;
      handleStopStreaming();
      setBannerError('');
      setActiveConversationId(conversationId);
      activeIdRef.current = conversationId;
      setLoadingMessages(true);
      setIsStreaming(false);
      stickToBottomRef.current = true;

      const known = conversations.find((c) => c.id === conversationId);
      setActiveTitle(known?.title || '');

      try {
        const conv = await conversationApi.getById(conversationId);
        if (activeIdRef.current !== conversationId) return;
        if (conv) {
          setActiveTitle(conv.title || '');
          setMessages(normalizeMessages(conv));
        } else {
          setMessages([]);
        }
      } catch (err) {
        if (activeIdRef.current !== conversationId) return;
        setBannerError(err?.message || 'Failed to load this conversation.');
        setMessages([]);
      } finally {
        if (activeIdRef.current === conversationId) {
          setLoadingMessages(false);
        }
      }
    },
    [conversations, handleStopStreaming, loadingMessages]
  );

  const handleSend = useCallback(
    async (rawText) => {
      const content = (rawText ?? input).trim();
      if (!content || isStreaming) return;

      if (content.length > MAX_MESSAGE_LENGTH) {
        setBannerError(`Message must be under ${MAX_MESSAGE_LENGTH} characters.`);
        return;
      }

      setBannerError('');
      setInput('');
      stickToBottomRef.current = true;

      const targetConvId = activeIdRef.current;
      const nowIso = new Date().toISOString();
      const tempUserId = `temp-user-${Date.now()}`;
      const tempAssistantId = `temp-ai-${Date.now()}`;

      setMessages((prev) => [
        ...prev,
        { id: tempUserId, role: 'user', content, createdAt: nowIso },
        {
          id: tempAssistantId,
          role: 'assistant',
          content: '',
          createdAt: nowIso,
          isStreaming: true,
        },
      ]);

      if (!targetConvId) {
        setActiveTitle(content.slice(0, 60));
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);

      let streamFailedMessage = '';

      try {
        await conversationApi.streamMessage({
          conversationId: targetConvId,
          message: content,
          signal: controller.signal,
          onConversation: (conv) => {
            if (!targetConvId && conv?.id) {
              setActiveConversationId(conv.id);
              activeIdRef.current = conv.id;
            }
            if (conv?.title) {
              setActiveTitle(conv.title);
            }
            upsertConversationInSidebar(conv);
          },
          onToken: (token) => {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === tempAssistantId
                  ? { ...msg, content: msg.content + token }
                  : msg
              )
            );
          },
          onDone: (finalConv) => {
            if (finalConv) {
              if (finalConv.id) {
                setActiveConversationId(finalConv.id);
                activeIdRef.current = finalConv.id;
              }
              if (finalConv.title) {
                setActiveTitle(finalConv.title);
              }
              upsertConversationInSidebar(finalConv);
              const normalized = normalizeMessages(finalConv);
              if (normalized.length > 0) {
                setMessages(normalized);
                return;
              }
            }
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === tempAssistantId ? { ...msg, isStreaming: false } : msg
              )
            );
          },
          onError: (errMsg) => {
            streamFailedMessage = errMsg;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === tempAssistantId
                  ? {
                      ...msg,
                      isStreaming: false,
                      isError: true,
                      errorText: errMsg,
                      retryPrompt: content,
                    }
                  : msg
              )
            );
          },
        });

        // Cleanly finalize if stream ended without an explicit done/error event
        if (!streamFailedMessage) {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAssistantId && msg.isStreaming
                ? { ...msg, isStreaming: false }
                : msg
            )
          );
        }
      } catch (err) {
        if (err?.name === 'AbortError') {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAssistantId
                ? {
                    ...msg,
                    isStreaming: false,
                    content: msg.content || '',
                    isError: !msg.content,
                    errorText: !msg.content ? 'Generation stopped.' : undefined,
                  }
                : msg
            )
          );
        } else {
          const messageText =
            err?.message || 'Could not send message. Please try again.';
          setBannerError(messageText);
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAssistantId
                ? {
                    ...msg,
                    isStreaming: false,
                    isError: true,
                    errorText: messageText,
                    retryPrompt: content,
                  }
                : msg
            )
          );
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
        textareaRef.current?.focus();
      }
    },
    [input, isStreaming, upsertConversationInSidebar]
  );

  const handleRetry = useCallback(
    (prompt) => {
      handleSend(prompt);
    },
    [handleSend]
  );

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopyMessage = async (id, content) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const firstName = (user?.name || 'there').trim().split(/\s+/)[0];
  const isNearLimit = input.length > MAX_MESSAGE_LENGTH * 0.85;
  const isNewConvLongTitle = !activeConversationId && input.trim().length > 60;

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        conversations={conversations}
        loading={loadingList}
        activeId={activeConversationId}
        open={sidebarOpen}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onToggleDesktop={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onLogout={logout}
      />

      <div className="chat-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>

            {!sidebarOpen && (
              <button
                type="button"
                className="icon-btn desktop-expand-btn"
                onClick={() => setSidebarOpen(true)}
                title="Open sidebar"
                aria-label="Open sidebar"
              >
                <PanelLeftOpen size={18} />
              </button>
            )}

            <h1 className="topbar-title">
              {activeTitle || 'New conversation'}
            </h1>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="icon-btn"
              onClick={handleNewChat}
              title="New chat"
              aria-label="New chat"
            >
              <SquarePen size={18} />
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        {bannerError && (
          <div className="workspace-banner" role="alert">
            <div className="workspace-banner-inner">
              <AlertCircle size={16} />
              <span>{bannerError}</span>
              <button
                type="button"
                className="banner-close"
                onClick={() => setBannerError('')}
                aria-label="Dismiss error"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        )}

        <main
          className="messages-scroll"
          ref={scrollAreaRef}
          onScroll={handleScroll}
        >
          {loadingMessages ? (
            <div className="loading-state">
              <Loader2 size={24} className="spin" />
              <span>Loading conversation…</span>
            </div>
          ) : messages.length === 0 ? (
            <section className="welcome-view">
              <div className="welcome-logo">
                <BrandLogo size={54} />
              </div>
              <h2>Hello, {firstName}</h2>
              <p className="welcome-subtitle">
                How can Sah Bot help you today?
              </p>

              <div className="starter-grid">
                {STARTER_PROMPTS.map(({ icon: Icon, label, prompt }) => (
                  <button
                    key={prompt}
                    type="button"
                    className="starter-card"
                    onClick={() => handleSend(prompt)}
                  >
                    <div className="starter-icon">
                      <Icon size={17} />
                    </div>
                    <span className="starter-label">{label}</span>
                    <span className="starter-prompt">{prompt}</span>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <div className="messages-container">
              {messages.map((msg) => (
                <MessageRow
                  key={msg.id}
                  message={msg}
                  userName={user?.name}
                  onCopy={handleCopyMessage}
                  copiedId={copiedId}
                  onRetry={handleRetry}
                />
              ))}
            </div>
          )}
        </main>

        {showScrollBtn && (
          <button
            type="button"
            className="scroll-bottom-btn"
            onClick={() => scrollToBottom('smooth')}
            aria-label="Scroll to latest message"
          >
            <ArrowDown size={17} />
          </button>
        )}

        <footer className="composer-region">
          <div className="composer-inner">
            <div className="composer-box">
              <textarea
                ref={textareaRef}
                rows={1}
                placeholder="Ask Sah Bot anything…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={MAX_MESSAGE_LENGTH}
                aria-label="Message input"
              />

              {isStreaming ? (
                <button
                  type="button"
                  className="send-btn stop-btn"
                  onClick={handleStopStreaming}
                  title="Stop generating"
                  aria-label="Stop generating"
                >
                  <Square size={14} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="button"
                  className="send-btn"
                  onClick={() => handleSend()}
                  disabled={!input.trim()}
                  title="Send message"
                  aria-label="Send message"
                >
                  <ArrowUp size={18} />
                </button>
              )}
            </div>

            <div className="composer-hints">
              <span>
                {isNewConvLongTitle
                  ? 'Tip: Keep your first prompt under 60 characters until the server title limit is raised.'
                  : 'Press Enter to send, Shift + Enter for a new line'}
              </span>
              {isNearLimit && (
                <span className="char-counter">
                  {input.length} / {MAX_MESSAGE_LENGTH}
                </span>
              )}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
