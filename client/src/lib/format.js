export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function groupConversationsByDate(conversations) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const oneDay = 24 * 60 * 60 * 1000;

  const groups = [
    { label: 'Today', items: [] },
    { label: 'Yesterday', items: [] },
    { label: 'Previous 7 days', items: [] },
    { label: 'Older', items: [] },
  ];

  for (const conv of conversations) {
    const time = conv.updatedAt ? new Date(conv.updatedAt).getTime() : 0;
    if (time >= startOfToday) {
      groups[0].items.push(conv);
    } else if (time >= startOfToday - oneDay) {
      groups[1].items.push(conv);
    } else if (time >= startOfToday - 7 * oneDay) {
      groups[2].items.push(conv);
    } else {
      groups[3].items.push(conv);
    }
  }

  return groups.filter((group) => group.items.length > 0);
}

export function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function normalizeMessages(conversation) {
  // Backend schema uses singular `message` array
  const raw = conversation?.message ?? conversation?.messages ?? [];
  if (!Array.isArray(raw)) return [];
  return raw.map((msg, idx) => ({
    id: msg.id || msg._id || `msg-${idx}-${msg.role}`,
    role: msg.role === 'assistant' ? 'assistant' : 'user',
    content: typeof msg.content === 'string' ? msg.content : '',
    createdAt: msg.createdAt || null,
  }));
}
