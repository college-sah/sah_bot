import { useMemo, useState } from 'react';
import {
  LogOut,
  MessageSquare,
  PanelLeftClose,
  Plus,
  Search,
  X,
} from 'lucide-react';
import BrandLogo from './BrandLogo.jsx';
import { getInitials, groupConversationsByDate } from '../lib/format.js';

export default function Sidebar({
  user,
  conversations,
  loading,
  activeId,
  open,
  mobileOpen,
  onCloseMobile,
  onToggleDesktop,
  onNewChat,
  onSelectConversation,
  onLogout,
}) {
  const [search, setSearch] = useState('');

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conv) =>
      (conv.title || '').toLowerCase().includes(query)
    );
  }, [conversations, search]);

  const grouped = useMemo(
    () => groupConversationsByDate(filteredConversations),
    [filteredConversations]
  );

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${open ? '' : 'desktop-collapsed'} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
        aria-label="Conversation history"
      >
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <BrandLogo size={30} />
            <span>Sah Bot</span>
          </div>

          <button
            type="button"
            className="icon-btn sidebar-close-desktop"
            onClick={onToggleDesktop}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose size={18} />
          </button>

          <button
            type="button"
            className="icon-btn sidebar-close-mobile"
            onClick={onCloseMobile}
            title="Close sidebar"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-actions">
          <button
            type="button"
            className="new-chat-btn"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
          >
            <Plus size={17} />
            <span>New chat</span>
          </button>

          <div className="sidebar-search">
            <Search size={15} className="sidebar-search-icon" />
            <input
              type="text"
              placeholder="Search chats…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search conversations"
            />
            {search && (
              <button
                type="button"
                className="sidebar-search-clear"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <nav className="sidebar-list">
          {loading ? (
            <div className="sidebar-skeletons" aria-label="Loading conversations">
              <div className="skeleton-line" />
              <div className="skeleton-line short" />
              <div className="skeleton-line" />
              <div className="skeleton-line mid" />
            </div>
          ) : grouped.length === 0 ? (
            <div className="sidebar-empty">
              <MessageSquare size={22} />
              <p>
                {search.trim()
                  ? 'No matching conversations'
                  : 'Your conversations will appear here'}
              </p>
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.label} className="conv-group">
                <div className="conv-group-label">{group.label}</div>
                {group.items.map((conv) => {
                  const isActive = conv.id === activeId;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      className={`conv-item ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        onSelectConversation(conv.id);
                        onCloseMobile();
                      }}
                      title={conv.title}
                    >
                      <MessageSquare size={15} className="conv-item-icon" />
                      <span className="conv-item-title">
                        {conv.title || 'New conversation'}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar" aria-hidden="true">
              {getInitials(user?.name)}
            </div>
            <div className="user-meta">
              <span className="user-name">{user?.name || 'User'}</span>
              <span className="user-email">{user?.email || ''}</span>
            </div>
            <button
              type="button"
              className="icon-btn logout-btn"
              onClick={onLogout}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
