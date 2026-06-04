import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { CheckCircle, XCircle, Clock, Calendar } from 'lucide-react';

const AttendanceView = () => {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, present: 0, absent: 0, late: 0, percentage: 0 });
  const { currentUser, userRole } = useAuth();

  useEffect(() => {
    fetchAttendance();

    // Subscribe to realtime updates for this student's attendance
    const channel = supabase
      .channel('public:attendance')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance', filter: `student_id=eq.${currentUser.id}` }, payload => {
        fetchAttendance(); // Reload stats and list
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser]);

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      // If parent, we'd look up linked student ID. For Phase 2, we just use currentUser.id (assuming student logs in)
      // or show empty for now if parent is logged in without linked ID.
      const targetId = currentUser.id;

      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('student_id', targetId)
        .order('date', { ascending: false });

      if (error) throw error;
      
      const records = data || [];
      setAttendance(records);

      if (records.length > 0) {
        const present = records.filter(r => r.status === 'present').length;
        const absent = records.filter(r => r.status === 'absent').length;
        const late = records.filter(r => r.status === 'late').length;
        // Count late as present for percentage, or half? Usually counts as present but noted.
        const percentage = Math.round(((present + late) / records.length) * 100);

        setStats({ total: records.length, present, absent, late, percentage });
      }
    } catch (error) {
      console.error('Error fetching attendance:', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <Calendar className="mr-2 h-6 w-6 text-primary" />
          My Attendance
        </h1>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : attendance.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg shadow-sm border border-gray-200">
          <Calendar className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No records found</h3>
          <p className="mt-1 text-sm text-gray-500">Your attendance has not been marked yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex flex-col items-center justify-center">
              <span className="text-sm text-gray-500 mb-1">Percentage</span>
              <span className={`text-2xl font-bold ${stats.percentage < 75 ? 'text-red-600' : 'text-primary'}`}>
                {stats.percentage}%
              </span>
            </div>
            <div className="bg-green-50 rounded-lg shadow-sm border border-green-100 p-4 flex flex-col items-center justify-center">
              <span className="text-sm text-green-600 mb-1 flex items-center"><CheckCircle className="w-4 h-4 mr-1" /> Present</span>
              <span className="text-2xl font-bold text-green-700">{stats.present}</span>
            </div>
            <div className="bg-red-50 rounded-lg shadow-sm border border-red-100 p-4 flex flex-col items-center justify-center">
              <span className="text-sm text-red-600 mb-1 flex items-center"><XCircle className="w-4 h-4 mr-1" /> Absent</span>
              <span className="text-2xl font-bold text-red-700">{stats.absent}</span>
            </div>
            <div className="bg-yellow-50 rounded-lg shadow-sm border border-yellow-100 p-4 flex flex-col items-center justify-center">
              <span className="text-sm text-yellow-600 mb-1 flex items-center"><Clock className="w-4 h-4 mr-1" /> Late</span>
              <span className="text-2xl font-bold text-yellow-700">{stats.late}</span>
            </div>
          </div>

          {/* Warning */}
          {stats.percentage < 75 && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-md">
              <div className="flex">
                <div className="flex-shrink-0">
                  <XCircle className="h-5 w-5 text-red-400" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-700">
                    Your attendance is below the required 75%. Please ensure you attend classes regularly to avoid penalties.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* History List */}
          <div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
            <div className="px-4 py-5 border-b border-gray-200 sm:px-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Recent History</h3>
            </div>
            <ul className="divide-y divide-gray-200">
              {attendance.map((record) => (
                <li key={record.id} className="px-4 py-4 sm:px-6 hover:bg-gray-50 flex items-center justify-between">
                  <div className="text-sm font-medium text-gray-900">
                    {new Date(record.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </div>
                  <div>
                    {record.status === 'present' && <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" /> Present</span>}
                    {record.status === 'absent' && <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800"><XCircle className="w-3 h-3 mr-1" /> Absent</span>}
                    {record.status === 'late' && <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3 mr-1" /> Late</span>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceView;
