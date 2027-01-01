const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function buildUrl(path) {
  return `${API_BASE}${path}`;
}

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message || 'Something went wrong');
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(buildUrl(path), {
      credentials: 'include',
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      'Unable to reach the server. Make sure the backend is running on port 3000.',
      0
    );
  }

  const data = await parseJsonSafe(res);

  if (!res.ok) {
    throw new ApiError(
      data?.message || `Request failed with status ${res.status}`,
      res.status,
      data
    );
  }

  return data;
}

// ── Auth API ──────────────────────────────────────────────────────────

export const authApi = {
  async getMe() {
    const data = await request('/api/auth/me', { method: 'GET' });
    // Backend authMiddleware can return 200 without user if deleted
    if (!data?.user) {
      throw new ApiError(data?.message || 'Authentication required', 401, data);
    }
    return data.user;
  },

  async login({ email, password }) {
    const data = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return data.user;
  },

  async register({ name, email, password }) {
    const data = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    return data.user;
  },

  async logout() {
    return request('/api/auth/logout', { method: 'POST' });
  },
};

// ── Conversations API ─────────────────────────────────────────────────

export const conversationApi = {
  async list() {
    const data = await request('/api/conversations', { method: 'GET' });
    // Backend returns { conversationsList: [{ id, title, updatedAt }] }
    return Array.isArray(data?.conversationsList) ? data.conversationsList : [];
  },

  async getById(conversationId) {
    const data = await request(`/api/conversations/${encodeURIComponent(conversationId)}`, {
      method: 'GET',
    });
    return data?.conversation || null;
  },

  /**
   * Sends a message to either a new conversation (conversationId = null)
   * or an existing one, and reads the SSE stream cleanly.
   *
   * NOTE: The current backend does not always call res.end() after emitting
   * `event: done` or `event: error`, so we explicitly abort/cancel the stream
   * as soon as either terminal event arrives.
   */
  async streamMessage({
    conversationId,
    message,
    signal,
    onConversation,
    onToken,
    onDone,
    onError,
  }) {
    const path = conversationId
      ? `/api/conversations/${encodeURIComponent(conversationId)}/messages`
      : '/api/conversations';

    const localController = new AbortController();
    const onExternalAbort = () => localController.abort();
    if (signal) {
      if (signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      signal.addEventListener('abort', onExternalAbort, { once: true });
    }

    let reader;
    let receivedTerminalEvent = false;

    try {
      let res;
      try {
        res = await fetch(buildUrl(path), {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: JSON.stringify({ message }),
          signal: localController.signal,
        });
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        throw new ApiError(
          'Unable to reach the server. Make sure the backend is running on port 3000.',
          0
        );
      }

      if (!res.ok) {
        const data = await parseJsonSafe(res);
        throw new ApiError(
          data?.message || `Failed to send message (${res.status})`,
          res.status,
          data
        );
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('text/event-stream') || !res.body) {
        const data = await parseJsonSafe(res);
        throw new ApiError(
          data?.message || 'Unexpected response format from server.',
          res.status,
          data
        );
      }

      reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      const handleBlock = (rawBlock) => {
        const block = rawBlock.trim();
        if (!block) return;

        let eventName = 'message';
        const dataLines = [];

        for (const line of block.split('\n')) {
          if (line.startsWith(':')) continue;
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trimStart());
          }
        }

        if (dataLines.length === 0) return;

        let payload;
        try {
          payload = JSON.parse(dataLines.join('\n'));
        } catch {
          return;
        }

        if (eventName === 'conversation' && payload?.conversation) {
          onConversation?.(payload.conversation);
        } else if (eventName === 'token') {
          if (typeof payload?.token === 'string' && payload.token.length > 0) {
            onToken?.(payload.token);
          }
        } else if (eventName === 'done') {
          receivedTerminalEvent = true;
          onDone?.(payload?.conversation || null);
        } else if (eventName === 'error') {
          receivedTerminalEvent = true;
          onError?.(payload?.message || 'AI response generation failed.');
        }
      };

      while (!receivedTerminalEvent) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        // Normalize CRLF just in case
        buffer = buffer.replace(/\r\n/g, '\n');

        let separatorIndex = buffer.indexOf('\n\n');
        while (separatorIndex !== -1) {
          const block = buffer.slice(0, separatorIndex);
          buffer = buffer.slice(separatorIndex + 2);
          handleBlock(block);
          if (receivedTerminalEvent) break;
          separatorIndex = buffer.indexOf('\n\n');
        }
      }

      if (!receivedTerminalEvent && buffer.trim()) {
        handleBlock(buffer);
      }
    } finally {
      if (signal) {
        signal.removeEventListener('abort', onExternalAbort);
      }
      if (reader) {
        try {
          await reader.cancel();
        } catch {
          // Stream already closed or aborted
        }
      }
      if (!localController.signal.aborted && receivedTerminalEvent) {
        localController.abort();
      }
    }
  },
};
