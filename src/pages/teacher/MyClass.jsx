import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { Users, BookOpen, Award, Clock, Calendar, ChevronRight, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const MyClass = () => {
  const { currentUser } = useAuth();
  const [myClass, setMyClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState({ totalStudents: 0, attendanceToday: 0, homework: 0, exams: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) fetchMyClass();
  }, [currentUser]);

  const fetchMyClass = async () => {
    setLoading(true);
    try {
      // 1. Look up the teacher's BIGINT id from public.users by email
      const { data: teacherProfile, error: profileError } = await supabase
        .from('users')
        .select('id')
        .eq('email', currentUser.email)
        .single();

      if (profileError || !teacherProfile) {
        setMyClass(null);
        setLoading(false);
        return;
      }

      // 2. Find the class this teacher is form teacher of (limit to 1 to prevent single() row-count crashes)
      const { data: classData, error } = await supabase
        .from('classes')
        .select('*')
        .eq('form_teacher_id', teacherProfile.id)
        .limit(1);

      if (error || !classData || classData.length === 0) {
        setMyClass(null);
        setLoading(false);
        return;
      }

      const activeClass = classData[0];
      setMyClass(activeClass);

      // Fetch students in this class
      const { data: studentData } = await supabase
        .from('users')
        .select('id, name, email, roll_no, registration_number, avatar_url')
        .eq('class_id', activeClass.id)
        .eq('role', 'student')
        .order('roll_no');

      setStudents(studentData || []);

      // Attendance today
      const today = new Date().toISOString().split('T')[0];
      const { count: presentCount } = await supabase
        .from('attendance')
        .select('id', { count: 'exact', head: true })
        .eq('class_id', activeClass.id)
        .eq('date', today)
        .eq('status', 'present');

      // Homework count for this class
      const { count: hwCount } = await supabase
        .from('homework')
        .select('id', { count: 'exact', head: true })
        .eq('class_id', activeClass.id);

      // Exams for this class
      const { count: examCount } = await supabase
        .from('exams')
        .select('id', { count: 'exact', head: true })
        .eq('class_id', activeClass.id);

      setStats({
        totalStudents: (studentData || []).length,
        attendanceToday: presentCount || 0,
        homework: hwCount || 0,
        exams: examCount || 0,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 bg-gray-200 rounded-lg" />
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-gray-200 rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!myClass) {
    return (
      <div className="p-6 max-w-7xl mx-auto animate-fade-in">
        <div className="card-3d p-12 text-center">
          <UserCheck className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-text-primary mb-2">No Class Assigned</h2>
          <p className="text-text-secondary">You have not been assigned as a form teacher yet. Please contact the Administrator to get assigned to a class.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="h-10 w-10 bg-gradient-to-tr from-primary to-primary-light rounded-xl flex items-center justify-center">
              <Users className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-text-primary">
              My Class — {myClass.name} {myClass.section}
            </h1>
          </div>
          <p className="text-text-secondary ml-13">You are the form teacher of this class</p>
          {myClass.description && <p className="text-sm text-text-secondary mt-1 ml-13">{myClass.description}</p>}
        </div>
        <div className="flex gap-2">
          <Link to="/attendance/mark" className="btn-3d flex items-center gap-2 bg-gradient-to-r from-primary to-primary-light text-white px-4 py-2.5 rounded-xl text-sm font-bold">
            <Clock className="h-4 w-4" /> Mark Attendance
          </Link>
          <Link to="/homework/new" className="btn-3d flex items-center gap-2 bg-gradient-to-r from-secondary to-secondary-light text-white px-4 py-2.5 rounded-xl text-sm font-bold">
            <BookOpen className="h-4 w-4" /> Assign Homework
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="card-3d p-5 border-l-4 border-l-primary">
          <p className="text-xs font-bold text-text-secondary uppercase">Total Students</p>
          <p className="text-3xl font-bold text-primary mt-2">{stats.totalStudents}</p>
        </div>
        <div className="card-3d p-5 border-l-4 border-l-success">
          <p className="text-xs font-bold text-text-secondary uppercase">Present Today</p>
          <p className="text-3xl font-bold text-success mt-2">{stats.attendanceToday}</p>
          <p className="text-xs text-text-secondary mt-1">of {stats.totalStudents}</p>
        </div>
        <div className="card-3d p-5 border-l-4 border-l-secondary">
          <p className="text-xs font-bold text-text-secondary uppercase">Homework Set</p>
          <p className="text-3xl font-bold text-secondary mt-2">{stats.homework}</p>
        </div>
        <div className="card-3d p-5 border-l-4 border-l-warning">
          <p className="text-xs font-bold text-text-secondary uppercase">Exams Created</p>
          <p className="text-3xl font-bold text-warning mt-2">{stats.exams}</p>
        </div>
      </div>

      {/* Student Roster */}
      <div className="card-3d p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" /> Class Roster
          </h2>
          <span className="text-sm text-text-secondary bg-gray-50 px-3 py-1 rounded-full border border-gray-100 font-medium">
            {students.length} students
          </span>
        </div>

        {students.length === 0 ? (
          <div className="text-center py-12 text-text-secondary">
            <Users className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p>No students enrolled in this class yet.</p>
            <p className="text-sm mt-1">Approve student registration requests to add them.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-2 text-xs font-bold text-text-secondary uppercase tracking-wide">Roll</th>
                  <th className="text-left py-3 px-2 text-xs font-bold text-text-secondary uppercase tracking-wide">Name</th>
                  <th className="text-left py-3 px-2 text-xs font-bold text-text-secondary uppercase tracking-wide hidden sm:table-cell">Email</th>
                  <th className="text-left py-3 px-2 text-xs font-bold text-text-secondary uppercase tracking-wide hidden md:table-cell">Reg. No</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {students.map((s, i) => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="py-3 px-2">
                      <span className="h-7 w-7 bg-primary/10 text-primary font-bold text-xs rounded-full flex items-center justify-center">
                        {s.roll_no || i + 1}
                      </span>
                    </td>
                    <td className="py-3 px-2 font-medium text-text-primary">{s.name}</td>
                    <td className="py-3 px-2 text-text-secondary hidden sm:table-cell">{s.email}</td>
                    <td className="py-3 px-2 text-text-secondary hidden md:table-cell">{s.registration_number || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyClass;
