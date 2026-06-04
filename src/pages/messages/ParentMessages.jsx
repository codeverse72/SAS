import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { Mail, Send, Check, User, Search } from 'lucide-react';

const renderTextWithLinks = (text) => {
  if (!text) return '';
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, i) => {
    if (urlRegex.test(part)) {
      return (
        <a 
          key={i} 
          href={part} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="text-primary hover:underline font-bold break-all"
        >
          {part}
        </a>
      );
    }
    return part;
  });
};

const ParentMessages = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('inbox');
  const [showCompose, setShowCompose] = useState(false);
  const [myUserId, setMyUserId] = useState(null); // Resolved BIGINT from DB
  
  // Compose state
  const [receiverId, setReceiverId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  
  const { currentUser, userRole, userProfile } = useAuth();

  // Step 1: Resolve the current user's BIGINT id from the database
  useEffect(() => {
    if (!currentUser) return;

    const resolveMyId = async () => {
      // Try userProfile first (instant if available)
      if (userProfile?.id) {
        setMyUserId(userProfile.id);
        return;
      }
      // Fallback: call the get_my_user_id() database function via RPC
      try {
        const { data, error } = await supabase.rpc('get_my_user_id');
        if (!error && data !== null) {
          console.log('Resolved my BIGINT user ID via RPC:', data);
          setMyUserId(data);
        } else {
          console.error('Failed to resolve user ID via RPC:', error);
          // Last resort: query users table directly
          const { data: userData } = await supabase
            .from('users')
            .select('id')
            .ilike('email', currentUser.email)
            .single();
          if (userData) setMyUserId(userData.id);
        }
      } catch (err) {
        console.error('Error resolving user ID:', err);
      }
    };

    resolveMyId();
  }, [currentUser, userProfile]);

  // Step 2: Fetch messages and users once we have a resolved ID
  useEffect(() => {
    if (!currentUser) return;

    fetchMessages();
    fetchUsers();

    // Realtime: always refresh on any messages change (RLS handles filtering)
    const channel = supabase
      .channel('public:messages')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => {
        fetchMessages();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser, myUserId]);

  const fetchMessages = async () => {
    setLoading(true);
    try {
      // RLS on the database filters to only our sent/received messages
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      console.log('Fetched messages successfully:', data);
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      // Fetch users to populate the "To" dropdown and resolve names
      let query = supabase.from('users').select('*');
      
      if (userRole === 'teacher') {
        query = query.in('role', ['admin', 'student', 'teacher']);
      } else if (userRole === 'student') {
        query = query.in('role', ['teacher', 'admin']);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error.message);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!receiverId) {
      alert("Please select a recipient");
      return;
    }

    if (!myUserId) {
      alert('Could not identify your account. Please refresh and try again.');
      return;
    }
    setSending(true);
    try {
      const { error } = await supabase.from('messages').insert([
        {
          sender_id: myUserId,
          receiver_id: parseInt(receiverId, 10),
          subject,
          body,
        }
      ]);
      
      if (error) throw error;
      
      // Auto-create notification for the receiver
      const receiver = users.find(u => u.id === receiverId);
      const senderName = userProfile.name || currentUser.user_metadata?.name || currentUser.email;
      await supabase.from('notifications').insert([
        {
          user_id: receiverId,
          title: `New Message from ${senderName}`,
          message: subject,
          type: 'message',
          link: '/messages'
        }
      ]);
      
      setShowCompose(false);
      setReceiverId('');
      setSubject('');
      setBody('');
    } catch (err) {
      console.error('Error sending message:', err);
      alert('Failed to send message: ' + (err.message || JSON.stringify(err)));
    } finally {
      setSending(false);
    }
  };

  const markAsRead = async (msgId) => {
    try {
      await supabase.from('messages').update({ is_read: true }).eq('id', msgId);
      // Realtime will update the list
    } catch (err) {
      console.error(err);
    }
  };

  // Always use the DB-resolved BIGINT id for filtering — never the Auth UUID
  const inboxMessages = messages.filter(m => Number(m.receiver_id) === Number(myUserId));
  const outboxMessages = messages.filter(m => Number(m.sender_id) === Number(myUserId));
  
  const displayMessages = activeTab === 'inbox' ? inboxMessages : outboxMessages;

  const getUserDetails = (id) => {
    // If not in our simple users list, just return ID (in a real app, we'd join)
    const user = users.find(u => u.id === id);
    return user ? (user.name || user.email) : 'Unknown User';
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <Mail className="mr-2 h-6 w-6 text-primary" />
          Messages
        </h1>
        
        <button 
          onClick={() => setShowCompose(!showCompose)}
          className="w-full sm:w-auto flex items-center justify-center px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-light transition-colors"
        >
          {showCompose ? 'Cancel' : (
            <>
              <Send className="h-4 w-4 mr-2" />
              Compose Message
            </>
          )}
        </button>
      </div>

      {showCompose && (
        <form onSubmit={handleSend} className="bg-white shadow-sm rounded-lg border border-gray-200 p-6 mb-8 space-y-4">
          <h2 className="text-lg font-medium text-gray-900 mb-4">New Message</h2>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">To:</label>
            <select 
              required
              value={receiverId} 
              onChange={e => setReceiverId(e.target.value)} 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border bg-white"
            >
              <option value="" disabled>Select Recipient...</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.name || u.email} ({u.role})
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Subject</label>
            <input 
              type="text" 
              required 
              value={subject} 
              onChange={e => setSubject(e.target.value)} 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border" 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Message</label>
            <textarea 
              rows={4} 
              required
              value={body} 
              onChange={e => setBody(e.target.value)} 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border" 
            />
          </div>
          
          <div className="flex justify-end">
            <button type="submit" disabled={sending} className="flex items-center px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-light transition-colors disabled:opacity-50">
              {sending ? 'Sending...' : 'Send Message'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex">
            <button
              onClick={() => setActiveTab('inbox')}
              className={`w-1/2 py-4 px-1 text-center border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'inbox'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Inbox ({inboxMessages.filter(m => !m.is_read).length} unread)
            </button>
            <button
              onClick={() => setActiveTab('outbox')}
              className={`w-1/2 py-4 px-1 text-center border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'outbox'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Sent
            </button>
          </nav>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : displayMessages.length === 0 ? (
          <div className="text-center py-16">
            <Mail className="mx-auto h-12 w-12 text-gray-300" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No messages</h3>
            <p className="mt-1 text-sm text-gray-500">
              {activeTab === 'inbox' ? 'Your inbox is empty.' : 'You have not sent any messages.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {displayMessages.map((msg) => (
              <li 
                key={msg.id} 
                className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer ${activeTab === 'inbox' && !msg.is_read ? 'bg-blue-50/50' : ''}`}
                onClick={() => {
                  if (activeTab === 'inbox' && !msg.is_read) markAsRead(msg.id);
                }}
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-center">
                    <div className={`flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center text-white font-bold
                      ${activeTab === 'inbox' ? 'bg-primary' : 'bg-gray-400'}`}>
                      <User className="h-5 w-5" />
                    </div>
                    <div className="ml-4">
                      <p className={`text-sm font-medium text-gray-900 ${activeTab === 'inbox' && !msg.is_read ? 'font-bold' : ''}`}>
                        {activeTab === 'inbox' ? `From: ${getUserDetails(msg.sender_id)}` : `To: ${getUserDetails(msg.receiver_id)}`}
                      </p>
                      <p className="text-sm font-bold text-gray-900 mt-1">{msg.subject}</p>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 whitespace-nowrap ml-4">
                    {new Date(msg.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="mt-2 text-sm text-gray-600 pl-14 whitespace-pre-line">
                  {renderTextWithLinks(msg.body)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default ParentMessages;
