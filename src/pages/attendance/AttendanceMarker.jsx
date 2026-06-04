import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { CheckCircle, XCircle, Clock, Save, Users } from 'lucide-react';
import Skeleton from '../../components/Skeleton';

const AttendanceMarker = () => {
  const [classId, setClassId] = useState('');
  const [classes, setClasses] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState([]);
  const [attendanceData, setAttendanceData] = useState({});
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const { currentUser } = useAuth();

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (classId) {
      fetchStudentsAndAttendance();
    }
  }, [classId, date]);

  const fetchClasses = async () => {
    try {
      const { data, error } = await supabase.from('classes').select('*').order('name');
      if (error) throw error;
      if (data && data.length > 0) {
        setClasses(data);
        setClassId(`${data[0].name} - ${data[0].section}`);
      } else {
        setFetching(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStudentsAndAttendance = async () => {
    setFetching(true);
    setSuccess(false);
    setError(null);
    try {
      // 1. Fetch real students
      const { data: studentsData, error: studentsError } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'student');

      if (studentsError) throw studentsError;

      const fetchedStudents = studentsData || [];
      setStudents(fetchedStudents);

      if (fetchedStudents.length === 0) {
        setFetching(false);
        return;
      }

      // 2. Fetch existing attendance for this date and class
      const { data: attData, error: attError } = await supabase
        .from('attendance')
        .select('*')
        .eq('class_id', classId)
        .eq('date', date);

      if (attError) throw attError;

      // 3. Map it
      const attMap = {};
      if (attData) {
        attData.forEach(record => {
          attMap[record.student_id] = record.status;
        });
      }

      // Default unmarked to 'present' for easy marking
      fetchedStudents.forEach(student => {
        if (!attMap[student.id]) {
          attMap[student.id] = 'present';
        }
      });

      setAttendanceData(attMap);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch data.');
    } finally {
      setFetching(false);
    }
  };

  const handleStatusChange = (studentId, status) => {
    setAttendanceData(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const recordsToUpsert = students.map(student => ({
        class_id: classId,
        date: date,
        student_id: student.id,
        status: attendanceData[student.id],
        marked_by: currentUser.id,
      }));

      // We use upsert to insert or update based on the unique constraint (date, student_id)
      const { error: upsertError } = await supabase
        .from('attendance')
        .upsert(recordsToUpsert, { onConflict: 'date, student_id' });

      if (upsertError) throw upsertError;

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      setError('Failed to save attendance. Check console.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
        <h1 className="text-2xl font-bold text-text-primary flex items-center">
          <Users className="mr-2 h-7 w-7 text-primary" />
          Mark Attendance
        </h1>
        
        <div className="flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0 sm:space-x-4 w-full sm:w-auto">
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="block w-full sm:w-48 px-4 py-2 border border-gray-200 rounded-xl leading-5 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary sm:text-sm"
          >
            {classes.length === 0 && <option value="">No classes found</option>}
            {classes.map(c => (
              <option key={c.id} value={`${c.name} - ${c.section}`}>{c.name} - Section {c.section}</option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="block w-full sm:w-auto px-4 py-2 border border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-primary sm:text-sm"
          />
          
          <button 
            onClick={handleSave}
            disabled={loading || fetching || students.length === 0}
            className="w-full sm:w-auto flex items-center justify-center px-6 py-2 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl btn-3d font-medium disabled:opacity-50"
          >
            <Save className="h-4 w-4 mr-2" />
            {loading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-error/10 border border-error/20 text-error px-4 py-3 rounded-xl animate-fade-in">
          {error}
        </div>
      )}
      
      {success && (
        <div className="mb-6 bg-success/10 border border-success/20 text-success px-4 py-3 rounded-xl animate-fade-in flex items-center">
          <CheckCircle className="w-5 h-5 mr-2" /> Attendance saved successfully!
        </div>
      )}

      <div className="card-3d overflow-hidden animate-slide-up">
        {fetching ? (
          <div className="p-6 space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center text-text-secondary">
            No students found to mark attendance for.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">
                    Student Name
                  </th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-text-secondary uppercase tracking-wider">
                    Present
                  </th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-text-secondary uppercase tracking-wider">
                    Absent
                  </th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-text-secondary uppercase tracking-wider">
                    Late
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {students.map((student) => {
                  const status = attendanceData[student.id];
                  return (
                    <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-8 w-8 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold border border-primary/20">
                            {student.name ? student.name.charAt(0).toUpperCase() : student.email.charAt(0).toUpperCase()}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-bold text-text-primary">{student.name || 'Unknown'}</div>
                            <div className="text-xs text-text-secondary">{student.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <button
                          onClick={() => handleStatusChange(student.id, 'present')}
                          className={`p-2 rounded-full focus:outline-none transition-all ${status === 'present' ? 'bg-success/20 text-success ring-2 ring-success scale-110' : 'text-gray-300 hover:text-success'}`}
                        >
                          <CheckCircle className="h-6 w-6" />
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <button
                          onClick={() => handleStatusChange(student.id, 'absent')}
                          className={`p-2 rounded-full focus:outline-none transition-all ${status === 'absent' ? 'bg-error/20 text-error ring-2 ring-error scale-110' : 'text-gray-300 hover:text-error'}`}
                        >
                          <XCircle className="h-6 w-6" />
                        </button>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <button
                          onClick={() => handleStatusChange(student.id, 'late')}
                          className={`p-2 rounded-full focus:outline-none transition-all ${status === 'late' ? 'bg-warning/20 text-warning ring-2 ring-warning scale-110' : 'text-gray-300 hover:text-warning'}`}
                        >
                          <Clock className="h-6 w-6" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceMarker;
