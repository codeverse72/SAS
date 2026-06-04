import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { sendChatMessage } from '../services/geminiService';
import { Bot, X, Send, Loader2, Sparkles, User, ChevronDown } from 'lucide-react';

const SUGGESTED_PROMPTS = {
  student: [
    'Explain photosynthesis simply',
    'Help me understand fractions',
    'Write 5 exam tips for me',
    'What is the water cycle?',
  ],
  teacher: [
    'Generate 5 MCQs on World War II',
    'Write a homework assignment on quadratic equations',
    'Create a lesson plan for Chapter 3',
    'Summarize Newton\'s laws for class 8',
  ],
  admin: [
    'Draft a school announcement',
    'Tips for effective school management',
    'Ideas for student engagement',
  ],
};

const AIAssistant = () => {
  const { userRole, currentUser } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'model',
      text: `Assalam-o-Alaikum! 👋 I'm **Ilmi**, your AI school assistant.\n\nI can help you with studies, answer questions, generate content, and more. How can I assist you today?`,
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasNewMessage, setHasNewMessage] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const suggestions = SUGGESTED_PROMPTS[userRole] || SUGGESTED_PROMPTS.student;

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 100);
      setHasNewMessage(false);
    }
  }, [isOpen, messages]);

  const formatText = (text) => {
    if (!text) return '';
    
    // 1. Escape basic HTML tags to prevent XSS (excluding tags we generate below)
    let escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // 2. Parse markdown links [text](url) -> <a> link
    let formatted = escaped.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-secondary hover:underline font-bold">$1</a>');
    
    // 3. Parse plain URLs that are not already inside an anchor tag
    const parts = formatted.split(/(<a[^>]*>.*?<\/a>)/g);
    formatted = parts.map(part => {
      if (part.startsWith('<a')) {
        return part;
      }
      return part.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-secondary hover:underline font-bold">$1</a>');
    }).join('');

    // 4. Simple markdown formatting (bold, italic, list bullet points, newlines)
    return formatted
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/^- (.+)/gm, '• $1')
      .replace(/\n/g, '<br/>');
  };

  const buildHistory = () => {
    return messages
      .filter(m => m.role === 'user' || m.role === 'model')
      .map(m => ({
        // OpenRouter uses 'assistant' not 'model'
        role: m.role === 'model' ? 'assistant' : 'user',
        content: m.text
      }));
  };

  const sendMessage = async (text) => {
    const messageText = text || input.trim();
    if (!messageText || loading) return;

    const userMsg = { role: 'user', text: messageText };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = buildHistory();
      const response = await sendChatMessage(history, messageText);
      setMessages(prev => [...prev, { role: 'model', text: response }]);
      if (!isOpen) setHasNewMessage(true);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'model',
        text: `Sorry, I encountered an error: ${err.message}. Please try again.`,
        isError: true,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([{
      role: 'model',
      text: `Chat cleared! I'm ready for a new conversation. How can I help you?`,
    }]);
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 right-5 md:bottom-6 md:right-6 z-50 h-14 w-14 rounded-full bg-gradient-to-tr from-primary to-primary-light shadow-3d-hover flex items-center justify-center text-white hover:scale-110 transition-transform duration-200 animate-fade-in"
          title="Open AI Assistant"
        >
          <Bot className="h-7 w-7" />
          {hasNewMessage && (
            <span className="absolute top-0 right-0 h-4 w-4 bg-secondary rounded-full border-2 border-white animate-ping" />
          )}
        </button>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div className={`fixed z-50 bottom-20 right-4 md:bottom-6 md:right-6 w-[22rem] sm:w-96 flex flex-col rounded-2xl shadow-3d-hover border border-white/20 dark:border-gray-700 overflow-hidden transition-all duration-300 animate-slide-up ${isMinimized ? 'h-14' : 'h-[560px]'}`}>

          {/* Header */}
          <div className="bg-gradient-to-r from-primary to-primary-light px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 bg-white/20 rounded-full flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-white font-bold text-sm leading-none">Ilmi AI</p>
                <p className="text-white/70 text-[10px] mt-0.5">Powered by NVIDIA Nemotron · OpenRouter</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title={isMinimized ? 'Expand' : 'Minimize'}
              >
                <ChevronDown className={`h-4 w-4 transition-transform ${isMinimized ? 'rotate-180' : ''}`} />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-gray-900">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.role === 'model' && (
                      <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center flex-shrink-0 mt-1">
                        <Bot className="h-4 w-4 text-white" />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-r from-primary to-primary-light text-white rounded-tr-sm'
                          : msg.isError
                          ? 'bg-error/10 text-error border border-error/20 rounded-tl-sm'
                          : 'bg-white dark:bg-gray-800 text-text-primary dark:text-gray-100 shadow-sm border border-gray-100 dark:border-gray-700 rounded-tl-sm'
                      }`}
                      dangerouslySetInnerHTML={{ __html: formatText(msg.text) }}
                    />
                    {msg.role === 'user' && (
                      <div className="h-7 w-7 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0 mt-1">
                        <User className="h-4 w-4 text-gray-500" />
                      </div>
                    )}
                  </div>
                ))}

                {loading && (
                  <div className="flex gap-2 justify-start">
                    <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center flex-shrink-0">
                      <Bot className="h-4 w-4 text-white" />
                    </div>
                    <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1">
                      <span className="h-2 w-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-2 w-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="h-2 w-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Suggested Prompts (show only on first message) */}
              {messages.length <= 1 && (
                <div className="px-3 py-2 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 flex gap-2 overflow-x-auto flex-shrink-0 custom-scrollbar">
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => sendMessage(s)}
                      className="flex-shrink-0 text-xs bg-primary/10 text-primary font-medium px-3 py-1.5 rounded-full hover:bg-primary/20 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="p-3 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 flex-shrink-0">
                <div className="flex items-end gap-2 bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-600 px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    className="flex-1 bg-transparent text-sm text-text-primary resize-none focus:outline-none placeholder-gray-400 max-h-28"
                    placeholder="Ask Ilmi anything..."
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    style={{ minHeight: '24px' }}
                    onInput={e => {
                      e.target.style.height = 'auto';
                      e.target.style.height = Math.min(e.target.scrollHeight, 112) + 'px';
                    }}
                  />
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => clearChat()}
                      className="p-1 text-gray-400 hover:text-error transition-colors text-xs"
                      title="Clear chat"
                    >
                      ×
                    </button>
                    <button
                      onClick={() => sendMessage()}
                      disabled={!input.trim() || loading}
                      className="h-8 w-8 bg-gradient-to-r from-primary to-primary-light rounded-lg flex items-center justify-center text-white disabled:opacity-40 hover:opacity-90 transition-opacity"
                    >
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <p className="text-[10px] text-gray-400 text-center mt-1.5">Ilmi may make mistakes. Verify important information.</p>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default AIAssistant;
