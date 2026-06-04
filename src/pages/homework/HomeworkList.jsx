import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { BookOpen, Plus, Calendar, Clock } from 'lucide-react';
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

const HomeworkList = () => {
  const [homework, setHomework] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState('10-A'); // For teacher view
  const { userRole, currentUser, userProfile } = useAuth();

  useEffect(() => {
    fetchHomework();

    const channel = supabase
      .channel('public:homework')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'homework' }, payload => {
        fetchHomework();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userRole, currentUser, userProfile, selectedClass]);

  const fetchHomework = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('homework')
        .select('*')
        .order('due_date', { ascending: true });

      if (userRole === 'teacher') {
        // Teachers see what they posted
        query = query.eq('posted_by', currentUser.id);
      }

      const { data, error } = await query;
      if (error) throw error;

      let filtered = data || [];

      if (userRole === 'student') {
        if (userProfile?.class_id) {
          // Fetch student's class name & section
          const { data: cls } = await supabase
            .from('classes')
            .select('name, section')
            .eq('id', userProfile.class_id)
            .single();
          if (cls) {
            const classStr1 = `${cls.name} - ${cls.section}`;
            const classStr2 = `${cls.name}-${cls.section}`;
            filtered = filtered.filter(h => h.class_id === classStr1 || h.class_id === classStr2);
          } else {
            filtered = [];
          }
        } else {
          filtered = [];
        }
      }

      setHomework(filtered);
    } catch (error) {
      console.error('Error fetching homework:', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <BookOpen className="mr-2 h-6 w-6 text-primary" />
          Homework & Assignments
        </h1>
        {(userRole === 'admin' || userRole === 'teacher') && (
          <Link 
            to="/homework/new" 
            className="flex items-center px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-light transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Add Homework</span>
          </Link>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : homework.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg shadow-sm border border-gray-200">
          <BookOpen className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No homework</h3>
          <p className="mt-1 text-sm text-gray-500">There are no active homework assignments.</p>
        </div>
      ) : (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {homework.map((item) => {
            const dueDate = new Date(item.due_date);
            const isOverdue = dueDate < new Date() && dueDate.toDateString() !== new Date().toDateString();

            return (
              <div key={item.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col">
                <div className="p-5 flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {item.subject}
                    </span>
                    {(userRole === 'admin' || userRole === 'teacher') && (
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        Class {item.class_id}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 line-clamp-2">{item.title}</h3>
                  <p className="mt-2 text-sm text-gray-600 line-clamp-3 whitespace-pre-line">
                    {renderTextWithLinks(item.description)}
                  </p>
                </div>
                <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 flex items-center justify-between">
                  <div className={`flex items-center text-sm ${isOverdue ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                    <Calendar className="h-4 w-4 mr-1.5" />
                    Due: {dueDate.toLocaleDateString()}
                  </div>
                  {isOverdue && (
                    <span className="text-xs font-semibold text-red-600 flex items-center">
                      <Clock className="h-3 w-3 mr-1" /> Overdue
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default HomeworkList;
