import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { Plus, Megaphone, Calendar, AlertCircle, Info, BookOpen, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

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

const AnnouncementList = () => {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const { userRole } = useAuth();

  useEffect(() => {
    fetchAnnouncements();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('public:announcements')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, payload => {
        if (payload.eventType === 'INSERT') {
          setAnnouncements(prev => [payload.new, ...prev]);
        } else if (payload.eventType === 'DELETE') {
          setAnnouncements(prev => prev.filter(a => a.id !== payload.old.id));
        } else if (payload.eventType === 'UPDATE') {
          setAnnouncements(prev => prev.map(a => a.id === payload.new.id ? payload.new : a));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userRole]);

  const fetchAnnouncements = async () => {
    try {
      let query = supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false });

      // If not admin/teacher, filter by role (or 'all')
      if (userRole === 'student') {
        query = query.in('target_role', ['all', userRole]);
      }

      const { data, error } = await query;
      
      if (error) throw error;
      setAnnouncements(data || []);
    } catch (error) {
      console.error('Error fetching announcements:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this announcement?')) return;
    try {
      const { error } = await supabase.from('announcements').delete().eq('id', id);
      if (error) throw error;
      // Realtime will remove it from UI, but we can optimistically remove it too
      setAnnouncements(prev => prev.filter(a => a.id !== id));
    } catch (error) {
      console.error('Failed to delete announcement', error);
      alert('Failed to delete announcement');
    }
  };

  const getCategoryIcon = (category) => {
    switch(category.toLowerCase()) {
      case 'urgent': return <AlertCircle className="h-5 w-5 text-red-500" />;
      case 'event': return <Calendar className="h-5 w-5 text-blue-500" />;
      case 'exam': return <BookOpen className="h-5 w-5 text-orange-500" />;
      default: return <Info className="h-5 w-5 text-gray-500" />;
    }
  };

  if (loading) {
    return <div className="p-6 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <Megaphone className="mr-2 h-6 w-6 text-primary" />
          Announcements
        </h1>
        {(userRole === 'admin' || userRole === 'teacher') && (
          <Link 
            to="/announcements/new" 
            className="flex items-center px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-light transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">New Post</span>
          </Link>
        )}
      </div>

      {announcements.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm border border-gray-200">
          <Megaphone className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No announcements</h3>
          <p className="mt-1 text-sm text-gray-500">There are currently no active announcements to display.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <div key={announcement.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      {getCategoryIcon(announcement.category)}
                    </div>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">{announcement.title}</h3>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(announcement.created_at).toLocaleDateString(undefined, {
                          weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                        })}
                        {announcement.class_id && ` • Class: ${announcement.class_id}`}
                        {` • For: ${announcement.target_role}`}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium uppercase tracking-wide
                    ${announcement.category.toLowerCase() === 'urgent' ? 'bg-red-100 text-red-800' : 
                      announcement.category.toLowerCase() === 'event' ? 'bg-blue-100 text-blue-800' : 
                      'bg-gray-100 text-gray-800'}
                  `}>
                    {announcement.category}
                  </span>
                  
                  {userRole === 'admin' && (
                    <div className="ml-4 flex items-center space-x-2">
                      <button 
                        onClick={() => handleDelete(announcement.id)}
                        className="text-gray-400 hover:text-red-600 transition-colors"
                        title="Delete Announcement"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="mt-4 text-sm text-gray-700 whitespace-pre-line">
                  {renderTextWithLinks(announcement.body)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AnnouncementList;
