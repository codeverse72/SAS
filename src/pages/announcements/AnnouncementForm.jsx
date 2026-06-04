import React, { useState } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { Link } from 'react-router-dom';

const AnnouncementForm = () => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('General');
  const [targetRole, setTargetRole] = useState('all');
  const [classId, setClassId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error: insertError } = await supabase.from('announcements').insert([
        {
          title,
          body,
          category,
          target_role: targetRole,
          class_id: classId || null,
          posted_by: currentUser.id,
        }
      ]);

      if (insertError) throw insertError;
      
      // Auto-create notification for target users
      try {
        let usersQuery = supabase.from('users').select('id');
        if (targetRole !== 'all') {
          usersQuery = usersQuery.eq('role', targetRole);
        }
        const { data: targetUsers } = await usersQuery;
        
        if (targetUsers && targetUsers.length > 0) {
          const notifications = targetUsers.map(u => ({
            user_id: u.id,
            title: `New ${category} Announcement`,
            message: title,
            type: 'announcement',
            link: '/announcements'
          }));
          await supabase.from('notifications').insert(notifications);
        }
      } catch (notifErr) {
        console.error('Error sending notifications:', notifErr);
      }
      
      navigate('/announcements');
    } catch (err) {
      console.error(err);
      setError('Failed to post announcement. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <div className="flex items-center mb-6">
        <Link to="/announcements" className="mr-4 text-gray-500 hover:text-gray-700">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">New Announcement</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white shadow-sm rounded-lg border border-gray-200 p-6 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded text-sm">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700">Title</label>
          <input
            type="text"
            id="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border"
            placeholder="E.g., Tomorrow is a public holiday"
          />
        </div>

        <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700">Category</label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border bg-white"
            >
              <option value="General">General</option>
              <option value="Event">Event</option>
              <option value="Exam">Exam</option>
              <option value="Holiday">Holiday</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>

          <div>
            <label htmlFor="targetRole" className="block text-sm font-medium text-gray-700">Target Audience</label>
            <select
              id="targetRole"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border bg-white"
            >
              <option value="all">Everyone</option>
              <option value="student">Students Only</option>
              <option value="teacher">Teachers Only</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="classId" className="block text-sm font-medium text-gray-700">
            Target Class (Optional)
          </label>
          <select
            id="classId"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border bg-white"
          >
            <option value="">All Classes</option>
            {/* Placeholder values for Phase 2 */}
            <option value="10-A">10-A</option>
            <option value="10-B">10-B</option>
            <option value="9-A">9-A</option>
            <option value="9-B">9-B</option>
          </select>
          <p className="mt-1 text-xs text-gray-500">Leave empty to post to the whole school.</p>
        </div>

        <div>
          <label htmlFor="body" className="block text-sm font-medium text-gray-700">Message Body</label>
          <textarea
            id="body"
            required
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border"
            placeholder="Type your message here..."
          />
        </div>

        <div className="flex justify-end pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate('/announcements')}
            className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary mr-3"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
          >
            {loading ? 'Posting...' : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Post Announcement
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AnnouncementForm;
