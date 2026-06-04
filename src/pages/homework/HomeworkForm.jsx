import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';

const HomeworkForm = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const [classId, setClassId] = useState('');
  const [dueDate, setDueDate] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchFormData();
  }, []);

  const fetchFormData = async () => {
    try {
      const [classRes, subRes] = await Promise.all([
        supabase.from('classes').select('*').order('name'),
        supabase.from('subjects').select('*').order('name')
      ]);

      if (classRes.data && classRes.data.length > 0) {
        setClasses(classRes.data);
        setClassId(`${classRes.data[0].name} - ${classRes.data[0].section}`);
      }
      
      if (subRes.data && subRes.data.length > 0) {
        setSubjects(subRes.data);
        setSubject(subRes.data[0].name);
      }
    } catch (err) {
      console.error('Error fetching form data', err);
    } finally {
      setDataLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error: insertError } = await supabase.from('homework').insert([
        {
          title,
          description,
          subject,
          class_id: classId,
          due_date: dueDate,
          posted_by: currentUser.id,
        }
      ]);

      if (insertError) throw insertError;

      // Auto-create notification
      try {
        const { data: students } = await supabase
          .from('users')
          .select('id')
          .eq('role', 'student');
        
        if (students && students.length > 0) {
          const notifications = students.map(s => ({
            user_id: s.id,
            title: `New Homework: ${subject}`,
            message: title,
            type: 'homework',
            link: '/homework'
          }));
          await supabase.from('notifications').insert(notifications);
        }
      } catch (notifErr) {
        console.error('Error sending notifications:', notifErr);
      }
      
      navigate('/homework');
    } catch (err) {
      console.error(err);
      setError('Failed to post homework. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  if (dataLoading) return <div className="p-12 max-w-3xl mx-auto"><Skeleton type="card" /></div>;

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto animate-fade-in">
      <div className="flex items-center mb-6">
        <Link to="/homework" className="mr-4 p-2 bg-white rounded-full shadow-sm hover:bg-gray-50 transition-colors border border-gray-100">
          <ArrowLeft className="h-5 w-5 text-gray-500" />
        </Link>
        <h1 className="text-2xl font-bold text-text-primary">Add Homework</h1>
      </div>

      <form onSubmit={handleSubmit} className="card-3d p-6 md:p-8 animate-slide-up">
        {error && (
          <div className="bg-error/10 border border-error/20 text-error px-4 py-3 rounded-xl text-sm mb-6 animate-fade-in">
            {error}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-text-secondary mb-1">Assignment Title</label>
            <input
              type="text"
              id="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary"
              placeholder="E.g., Chapter 4 Exercise Questions"
            />
          </div>

          <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-3">
            <div>
              <label htmlFor="subject" className="block text-sm font-medium text-text-secondary mb-1">Subject</label>
              <select
                id="subject"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary bg-white"
              >
                {subjects.length === 0 && <option value="">No subjects found</option>}
                {subjects.map(s => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="classId" className="block text-sm font-medium text-text-secondary mb-1">Class</label>
              <select
                id="classId"
                required
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary bg-white"
              >
                {classes.length === 0 && <option value="">No classes found</option>}
                {classes.map(c => (
                  <option key={c.id} value={`${c.name} - ${c.section}`}>{c.name} - Section {c.section}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dueDate" className="block text-sm font-medium text-text-secondary mb-1">Due Date</label>
              <input
                type="date"
                id="dueDate"
                required
                min={today}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-text-secondary mb-1">Description / Instructions</label>
            <textarea
              id="description"
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary resize-none"
              placeholder="Details about what the students need to do..."
            />
          </div>

          <div className="flex justify-end pt-6 border-t border-gray-100">
            <button
              type="button"
              onClick={() => navigate('/homework')}
              className="px-6 py-2 bg-white text-text-secondary rounded-xl border border-gray-200 hover:bg-gray-50 mr-3 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center px-6 py-2 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl btn-3d font-medium disabled:opacity-50"
            >
              {loading ? 'Saving...' : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Homework
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default HomeworkForm;
