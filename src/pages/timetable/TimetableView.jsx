import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { Calendar, Clock, User, BookOpen, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

const TimetableView = () => {
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const { userRole, userProfile } = useAuth();

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  useEffect(() => {
    fetchClasses();
  }, [userProfile]);

  useEffect(() => {
    if (selectedClass) {
      fetchTimetable();

      const channel = supabase
        .channel('public:timetable')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'timetable' }, payload => {
          fetchTimetable(); // Refresh the whole table to re-sort easily
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [selectedClass]);

  const fetchClasses = async () => {
    try {
      const { data, error } = await supabase.from('classes').select('*').order('name');
      if (error) throw error;
      setClasses(data || []);

      if (userRole === 'student' && userProfile?.class_id) {
        setSelectedClass(String(userProfile.class_id));
      } else if (data && data.length > 0) {
        setSelectedClass(String(data[0].id));
      }
    } catch (err) {
      console.error('Error fetching classes:', err);
    }
  };

  const fetchTimetable = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('timetable')
        .select('*')
        .eq('class_id', selectedClass)
        .order('period_number', { ascending: true });
        
      if (error) throw error;
      setTimetable(data || []);
    } catch (error) {
      console.error('Error fetching timetable:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const getCellData = (day, period) => {
    return timetable.find(t => t.day_of_week === day && t.period_number === period);
  };

  const getClassName = (classId) => {
    const cls = classes.find(c => String(c.id) === String(classId));
    return cls ? `${cls.name} - Section ${cls.section}` : `Class ${classId}`;
  };

  // Determine max periods
  const maxPeriods = timetable.length > 0 ? Math.max(...timetable.map(t => t.period_number)) : 0;
  const periods = Array.from({ length: maxPeriods > 0 ? maxPeriods : 6 }, (_, i) => i + 1);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <Calendar className="mr-2 h-6 w-6 text-primary" />
          Class Timetable
        </h1>
        
        <div className="flex items-center space-x-4 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-48">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
            >
              {classes.length === 0 && <option value="">No classes found</option>}
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name} - Section {c.section}</option>
              ))}
            </select>
          </div>
          
          {(userRole === 'admin') && (
            <Link 
              to="/timetable/edit" 
              className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-light transition-colors text-sm font-medium whitespace-nowrap"
            >
              Edit Timetable
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : timetable.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg shadow-sm border border-gray-200">
          <Calendar className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No timetable found</h3>
          <p className="mt-1 text-sm text-gray-500">There is no timetable data available for {getClassName(selectedClass)}.</p>
        </div>
      ) : (
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32 border-r border-gray-200">
                    Period
                  </th>
                  {daysOfWeek.map(day => (
                    <th key={day} scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200 last:border-0">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {periods.map((period) => (
                  <tr key={period} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 border-r border-gray-200 bg-gray-50/50 text-center">
                      Period {period}
                    </td>
                    {daysOfWeek.map(day => {
                      const cell = getCellData(day, period);
                      return (
                        <td key={`${day}-${period}`} className="px-4 py-4 whitespace-nowrap border-r border-gray-200 last:border-0 min-w-[200px] text-center">
                          {cell ? (
                            <div className="flex flex-col items-center justify-center p-2 rounded-lg border border-primary/20 bg-primary/5 hover:bg-primary/10 transition-colors">
                              <span className="font-bold text-primary flex items-center mb-1">
                                <BookOpen className="w-3 h-3 mr-1" />
                                {cell.subject}
                              </span>
                              <span className="text-xs text-gray-600 flex items-center mb-1">
                                <User className="w-3 h-3 mr-1" />
                                {cell.teacher_name}
                              </span>
                              <span className="text-xs text-gray-500 flex items-center bg-white px-2 py-0.5 rounded-full shadow-sm border border-gray-100">
                                <Clock className="w-3 h-3 mr-1 text-accent" />
                                {cell.time_range}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-300 text-xs">- Free -</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimetableView;
