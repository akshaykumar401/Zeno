import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../../hooks/CustomLoginHook.jsx';
import {
  fetchConversations,
  fetchMessages,
  sendMessage,
  fetchMyFollowing,
  setActiveConversation,
  appendOptimisticMessage,
} from '../../features/message/messageSlice.js';
import {
  SearchIcon,
  SendIcon,
  ImageIcon,
  CheckBadgeIcon,
} from '../../components/ui/Icons.jsx';

const Message = () => {
  const dispatch = useDispatch();
  const { user, getToken } = useAuth();
  const { profile } = useSelector((state) => state.user);

  const {
    conversations = [],
    activeConversation,
    messages = [],
    myFollowing = [],
    isLoading,
    isSending,
    isFollowingLoading,
  } = useSelector((state) => state.messages);

  const [inputMessage, setInputMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Fetch conversation threads on load
  useEffect(() => {
    let isMounted = true;
    const loadThreads = async () => {
      try {
        const token = await getToken();
        if (token && isMounted) {
          dispatch(fetchConversations(token));
        }
      } catch (err) {
        console.warn('Could not load conversations:', err?.message);
      }
    };
    loadThreads();
    return () => {
      isMounted = false;
    };
  }, [dispatch, getToken]);

  // Fetch messages when active conversation changes
  useEffect(() => {
    let isMounted = true;
    const loadConversationMessages = async () => {
      if (activeConversation?._id) {
        try {
          const token = await getToken();
          if (token && isMounted) {
            dispatch(fetchMessages({ token, conversationId: activeConversation._id }));
          }
        } catch (err) {
          console.warn('Could not load messages:', err?.message);
        }
      }
    };
    loadConversationMessages();
    return () => {
      isMounted = false;
    };
  }, [activeConversation, dispatch, getToken]);

  // Fetch followed creators when "+ New" modal is opened
  useEffect(() => {
    let isMounted = true;
    if (showNewChatModal) {
      const loadFollowing = async () => {
        try {
          const token = await getToken();
          if (token && isMounted) {
            dispatch(fetchMyFollowing(token));
          }
        } catch (err) {
          console.warn('Could not load following:', err?.message);
        }
      };
      loadFollowing();
    }
    return () => {
      isMounted = false;
    };
  }, [showNewChatModal, dispatch, getToken]);

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputMessage.trim()) return;

    const messageText = inputMessage.trim();
    setInputMessage('');

    // 1. Optimistic instant message in chat
    const optimisticMsg = {
      _id: `temp-${Date.now()}`,
      text: messageText,
      sender: {
        _id: profile?._id,
        clerkId: user?.id,
        fullName: profile?.fullName || user?.fullName || 'You',
        username: profile?.username || user?.username || 'you',
        avatar: profile?.avatar || user?.imageUrl,
      },
      optimistic: true,
      createdAt: new Date().toISOString(),
    };
    dispatch(appendOptimisticMessage(optimisticMsg));

    try {
      const token = await getToken();
      const hasTarget =
        activeConversation?._id ||
        activeConversation?.recipientId ||
        activeConversation?.partner?._id;

      if (token && hasTarget) {
        const payload = activeConversation._id
          ? {
              conversationId: activeConversation._id,
              text: messageText,
            }
          : {
              recipientId: activeConversation.recipientId || activeConversation.partner?._id,
              text: messageText,
            };

        await dispatch(
          sendMessage({
            token,
            messageData: payload,
          })
        ).unwrap();

        // Refresh threads to keep sidebar synchronized
        const refreshed = await dispatch(fetchConversations(token)).unwrap();
        if (!activeConversation._id && Array.isArray(refreshed) && refreshed.length > 0) {
          const partnerId = activeConversation.recipientId || activeConversation.partner?._id;
          const matching = refreshed.find(
            (c) =>
              (partnerId && c.partner?._id === partnerId) ||
              (activeConversation.partner?.username &&
                c.partner?.username?.toLowerCase() ===
                  activeConversation.partner?.username?.toLowerCase())
          );
          if (matching) {
            dispatch(setActiveConversation(matching));
          }
        }
      }
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  const handleSelectNewPartner = (partner) => {
    const partnerId = partner._id || partner.id;
    const existing = conversations.find(
      (c) =>
        (partnerId && c.partner?._id === partnerId) ||
        (partner.username &&
          c.partner?.username?.toLowerCase() === partner.username.toLowerCase())
    );
    if (existing) {
      dispatch(setActiveConversation(existing));
    } else {
      dispatch(
        setActiveConversation({
          _id: null,
          recipientId: partnerId,
          name: partner.fullName || partner.username,
          handle: partner.username ? `@${partner.username}` : '@user',
          avatar: partner.avatar,
          online: true,
          partner,
          participants: [partner],
        })
      );
    }
    setShowNewChatModal(false);
  };

  const filteredConversations = conversations.filter((c) => {
    const name = c.name || c.partner?.fullName || '';
    const handle = c.handle || c.partner?.username || '';
    return (
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      handle.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const activeChatPartner =
    activeConversation?.partner ||
    activeConversation?.participants?.find((p) => p._id !== profile?._id) ||
    activeConversation ||
    {};

  const activePartnerName =
    activeChatPartner.fullName || activeChatPartner.name || activeConversation?.name || 'Chat Partner';
  const activePartnerHandle = activeChatPartner.username
    ? `@${activeChatPartner.username}`
    : activeChatPartner.handle || activeConversation?.handle || '@user';
  const activePartnerAvatar =
    activeChatPartner.avatar ||
    activeConversation?.avatar ||
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120';

  return (
    <div className="w-full h-[calc(100vh-8.5rem)] min-h-[500px] bg-zinc-900/50 border border-white/5 rounded-2xl backdrop-blur-md overflow-hidden flex min-w-0 shadow-2xl relative">
      {/* Left Column: Conversations List */}
      <div
        className={`w-full md:w-80 lg:w-96 shrink-0 border-r border-white/5 flex flex-col bg-[#0B0C10]/95 ${
          activeConversation ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* Header & Search */}
        <div className="p-4 border-b border-white/5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white tracking-tight">Messages</h2>
            <button
              type="button"
              onClick={() => setShowNewChatModal(true)}
              className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold hover:bg-indigo-500/30 transition cursor-pointer"
            >
              + New
            </button>
          </div>

          <div className="relative flex items-center">
            <SearchIcon className="w-4 h-4 absolute left-3 text-zinc-500 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search direct messages..."
              className="w-full bg-zinc-900 text-xs text-zinc-200 placeholder-zinc-500 pl-9 pr-3 py-2 rounded-xl border border-white/5 focus:outline-hidden focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Conversations Scrollable List */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/5">
          {isLoading && conversations.length === 0 ? (
            <div className="p-8 text-center text-zinc-500 text-xs flex items-center justify-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
              <span>Loading messages...</span>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-zinc-500 text-xs">
              {searchQuery
                ? 'No matching conversations found.'
                : 'No conversations yet. Click "+ New" to message someone you follow.'}
            </div>
          ) : (
            filteredConversations.map((item) => {
              const partner =
                item.partner ||
                item.participants?.find((p) => p._id !== profile?._id) ||
                item;
              const isSelected = activeConversation?._id === item._id;
              const name = item.name || partner.fullName || 'User';
              const avatar =
                item.avatar ||
                partner.avatar ||
                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120';
              const lastText = item.lastMessage?.text || item.lastMessage || 'Direct message thread';

              return (
                <div
                  key={item._id || item.id}
                  onClick={() => dispatch(setActiveConversation(item))}
                  className={`p-3.5 flex items-start gap-3 transition cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-800/80 border-l-2 border-indigo-500'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={avatar}
                      alt={name}
                      className="w-11 h-11 rounded-full object-cover ring-1 ring-white/10"
                    />
                    {item.online && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[#0B0C10]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs font-semibold text-white truncate">{name}</span>
                      <span className="text-[10px] text-zinc-500">{item.time || 'now'}</span>
                    </div>
                    <p className="text-xs text-zinc-400 line-clamp-1 leading-snug">
                      {lastText}
                    </p>
                  </div>

                  {item.unread > 0 && (
                    <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                      {item.unread}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Active Conversation Pane */}
      <div
        className={`flex-1 flex flex-col bg-[#07080B] min-w-0 ${
          !activeConversation ? 'hidden md:flex' : 'flex'
        }`}
      >
        {activeConversation ? (
          <>
            {/* Conversation Header */}
            <div className="h-16 px-4 sm:px-6 border-b border-white/5 flex items-center justify-between bg-[#0B0C10]/80 backdrop-blur-md">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => dispatch(setActiveConversation(null))}
                  className="md:hidden p-1.5 -ml-1 text-zinc-400 hover:text-white cursor-pointer"
                  aria-label="Back to conversations"
                >
                  ←
                </button>
                <div className="relative shrink-0">
                  <img
                    src={activePartnerAvatar}
                    alt={activePartnerName}
                    className="w-9 h-9 rounded-full object-cover ring-1 ring-white/10"
                  />
                  <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-[#0B0C10]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-white truncate">
                      {activePartnerName}
                    </span>
                    <CheckBadgeIcon className="w-3.5 h-3.5 text-indigo-400" />
                  </div>
                  <span className="text-[11px] text-zinc-500 truncate">
                    Active on Zeno • {activePartnerHandle}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-zinc-400">
                <button
                  type="button"
                  className="p-2 hover:text-white hover:bg-white/5 rounded-lg transition cursor-pointer"
                  title="Voice room"
                >
                  📞
                </button>
              </div>
            </div>

            {/* Messages Scroll View */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-center my-2">
                <span className="text-[10px] text-zinc-500 bg-zinc-900/80 px-3 py-1 rounded-full border border-white/5">
                  Today
                </span>
              </div>

              {messages.map((m, idx) => {
                const senderId = m.sender?._id || m.sender?.clerkId || m.sender;
                const isMe =
                  senderId === profile?._id ||
                  senderId === user?.id ||
                  senderId === 'me' ||
                  m.optimistic === true;

                const timeText = m.createdAt
                  ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : m.time || 'now';

                return (
                  <div
                    key={m._id || m.id || idx}
                    className={`flex flex-col max-w-[85%] sm:max-w-md ${
                      isMe ? 'self-end items-end' : 'self-start items-start'
                    }`}
                  >
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                        isMe
                          ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-br-xs shadow-md shadow-indigo-600/20'
                          : 'bg-zinc-800/80 text-zinc-200 border border-white/5 rounded-bl-xs'
                      }`}
                    >
                      {m.text}
                    </div>
                    <span className="text-[10px] text-zinc-500 mt-1 px-1 font-mono flex items-center gap-1">
                      <span>{timeText}</span>
                      {m.optimistic && <span className="text-[9px] text-indigo-400 font-sans">✓</span>}
                    </span>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="p-3 sm:p-4 border-t border-white/5 bg-[#0B0C10]/90 backdrop-blur-md">
              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <button
                  type="button"
                  className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition cursor-pointer"
                  title="Attach media"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>

                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={`Write a message to ${activePartnerName.split(' ')[0]}...`}
                  className="flex-1 bg-zinc-900 border border-white/5 rounded-full px-4 py-2.5 text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-hidden focus:border-indigo-500"
                />

                <button
                  type="submit"
                  disabled={!inputMessage.trim() || isSending}
                  className="p-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:hover:bg-indigo-600 text-white transition active:scale-95 cursor-pointer shadow-md shadow-indigo-600/30 flex items-center justify-center"
                  aria-label="Send message"
                >
                  <SendIcon className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-zinc-500 gap-3">
            <span className="text-3xl">💬</span>
            <p className="text-sm font-semibold text-zinc-300">No conversation selected</p>
            <p className="text-xs text-zinc-500 max-w-xs">
              Select an existing thread from the left or click &quot;+ New&quot; to start a discussion.
            </p>
          </div>
        )}
      </div>

      {/* New Conversation Modal */}
      {showNewChatModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowNewChatModal(false)}
        >
          <div
            className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-5 shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
              <h3 className="text-sm font-bold text-white tracking-tight">Start a New Conversation</h3>
              <button
                type="button"
                onClick={() => setShowNewChatModal(false)}
                className="text-zinc-500 hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              Select someone you follow on Zeno to message:
            </p>

            <div className="flex flex-col gap-2 overflow-y-auto max-h-72">
              {isFollowingLoading ? (
                <div className="py-8 text-center text-zinc-500 text-xs flex items-center justify-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                  <span>Loading followed creators...</span>
                </div>
              ) : myFollowing.length === 0 ? (
                <div className="py-6 px-4 text-center flex flex-col items-center gap-2.5">
                  <span className="text-2xl">👥</span>
                  <p className="text-xs font-semibold text-zinc-200">You aren&apos;t following anyone yet</p>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Follow creators on Zeno to start a direct message thread.
                  </p>
                  <Link
                    to="/explore"
                    onClick={() => setShowNewChatModal(false)}
                    className="mt-1 px-4 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    Explore Creators
                  </Link>
                </div>
              ) : (
                myFollowing.map((creator) => (
                  <div
                    key={creator._id || creator.username}
                    onClick={() => handleSelectNewPartner(creator)}
                    className="p-2.5 rounded-xl bg-zinc-800/50 hover:bg-zinc-800 border border-white/5 flex items-center justify-between gap-3 cursor-pointer transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={creator.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120'}
                        alt={creator.fullName || creator.username}
                        className="w-9 h-9 rounded-full object-cover shrink-0 ring-1 ring-white/10"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <p className="text-xs font-semibold text-white truncate">
                            {creator.fullName || creator.username}
                          </p>
                          {creator.isVerified && (
                            <CheckBadgeIcon className="w-3 h-3 text-indigo-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[10px] text-zinc-400 truncate">@{creator.username}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-indigo-400 shrink-0">Chat →</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Message;
