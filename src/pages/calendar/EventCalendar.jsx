import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { Calendar as CalendarIcon, Plus, Info, AlertCircle } from 'lucide-react';

const EventCalendar = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  // Form state
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [type, setType] = useState('event');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  const { userRole, currentUser } = useAuth();

  useEffect(() => {
    fetchEvents();

    const channel = supabase
      .channel('public:events')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, payload => {
        if (payload.eventType === 'INSERT') {
          setEvents(prev => [...prev, payload.new].sort((a, b) => new Date(a.date) - new Date(b.date)));
        } else if (payload.eventType === 'DELETE') {
          setEvents(prev => prev.filter(e => e.id !== payload.old.id));
        } else if (payload.eventType === 'UPDATE') {
          setEvents(prev => prev.map(e => e.id === payload.new.id ? payload.new : e).sort((a, b) => new Date(a.date) - new Date(b.date)));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .gte('date', today) // Get upcoming events
        .order('date', { ascending: true });

      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      console.error('Error fetching events:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { error } = await supabase.from('events').insert([
        {
          title,
          date,
          type,
          description,
          created_by: currentUser.id
        }
      ]);
      
      if (error) throw error;
      
      // Reset form
      setTitle('');
      setDate('');
      setType('event');
      setDescription('');
      setShowForm(false);
    } catch (err) {
      console.error('Error adding event:', err);
      alert('Failed to add event');
    } finally {
      setSubmitting(false);
    }
  };

  const getEventStyles = (type) => {
    switch(type.toLowerCase()) {
      case 'exam': return 'bg-orange-100 border-orange-200 text-orange-800';
      case 'holiday': return 'bg-green-100 border-green-200 text-green-800';
      case 'event': return 'bg-blue-100 border-blue-200 text-blue-800';
      case 'sports': return 'bg-purple-100 border-purple-200 text-purple-800';
      default: return 'bg-gray-100 border-gray-200 text-gray-800';
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <CalendarIcon className="mr-2 h-6 w-6 text-primary" />
          School Calendar
        </h1>
        {userRole === 'admin' && (
          <button 
            className="flex items-center px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-light transition-colors"
            onClick={() => setShowForm(!showForm)}
          >
            <Plus className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">{showForm ? 'Cancel' : 'Add Event'}</span>
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleAddEvent} className="bg-white shadow-sm rounded-lg border border-gray-200 p-6 mb-8 space-y-4">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Create New Event</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Event Title</label>
              <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Date</label>
              <input type="date" required min={new Date().toISOString().split('T')[0]} value={date} onChange={e => setDate(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Type</label>
              <select value={type} onChange={e => setType(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border bg-white">
                <option value="event">General Event</option>
                <option value="exam">Exam</option>
                <option value="holiday">Holiday</option>
                <option value="sports">Sports</option>
              </select>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Description (Optional)</label>
            <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border" />
          </div>
          
          <div className="flex justify-end">
            <button type="submit" disabled={submitting} className="flex items-center px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-light transition-colors disabled:opacity-50">
              {submitting ? 'Saving...' : 'Save Event'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg shadow-sm border border-gray-200">
          <CalendarIcon className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No upcoming events</h3>
          <p className="mt-1 text-sm text-gray-500">There are no school events scheduled at the moment.</p>
        </div>
      ) : (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const eventDate = new Date(event.date);
            const dateStr = eventDate.toLocaleDateString(undefined, {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            });

            return (
              <div key={event.id} className={`rounded-lg border p-5 ${getEventStyles(event.type)}`}>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold">{event.title}</h3>
                    <p className="text-sm opacity-80 mt-1">{dateStr}</p>
                  </div>
                  <span className="uppercase text-xs font-bold tracking-wider opacity-80 px-2 py-1 rounded bg-white/50 border border-white/20">
                    {event.type}
                  </span>
                </div>
                {event.description && (
                  <p className="text-sm opacity-90 mt-2">
                    {event.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EventCalendar;
