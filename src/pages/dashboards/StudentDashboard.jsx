import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import Skeleton from '../../components/Skeleton';
import { Award, BookOpen, Clock, DollarSign, Calendar as CalendarIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

const StudentDashboard = () => {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState({
    attendancePercent: 100,
    pendingHomework: 0,
    upcomingExams: 0,
    unpaidFees: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      fetchStudentStats();
    }
  }, [currentUser]);

  const fetchStudentStats = async () => {
    try {
      // 1. Attendance
      const { data: attData } = await supabase
        .from('attendance')
        .select('status')
        .eq('student_id', currentUser.id);
      
      let attPercent = 100;
      if (attData && attData.length > 0) {
        const present = attData.filter(a => a.status === 'present' || a.status === 'late').length;
        attPercent = Math.round((present / attData.length) * 100);
      }

      // 2. Homework (Simplistic: count all homework from last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const { count: hwCount } = await supabase
        .from('homework')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', sevenDaysAgo.toISOString());

      // 3. Upcoming Exams
      const { count: examCount } = await supabase
        .from('exams')
        .select('id', { count: 'exact', head: true });

      // 4. Unpaid Fees
      const { data: feesData } = await supabase
        .from('fees')
        .select('amount')
        .eq('student_id', currentUser.id)
        .eq('status', 'pending');
        
      const totalUnpaid = feesData ? feesData.reduce((sum, f) => sum + Number(f.amount), 0) : 0;

      setStats({
        attendancePercent: attPercent,
        pendingHomework: hwCount || 0,
        upcomingExams: examCount || 0,
        unpaidFees: totalUnpaid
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
        <Skeleton className="h-8 w-64 mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Skeleton type="card" />
          <Skeleton type="card" />
          <Skeleton type="card" />
          <Skeleton type="card" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <h1 className="text-2xl font-bold text-text-primary mb-2">Welcome back, {currentUser?.name || 'Student'}!</h1>
      <p className="text-text-secondary mb-8">Here's your academic overview for today.</p>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mb-8">
        <Link to="/attendance" className="card-3d p-6 border-l-4 border-l-success flex items-center justify-between hover:scale-[1.02] transition-transform">
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">Attendance</h3>
            <p className="text-3xl font-bold text-success mt-2">{stats.attendancePercent}%</p>
          </div>
          <div className="p-3 bg-success/10 rounded-full">
            <Clock className="w-8 h-8 text-success" />
          </div>
        </Link>
        
        <Link to="/homework" className="card-3d p-6 border-l-4 border-l-primary flex items-center justify-between hover:scale-[1.02] transition-transform" style={{ animationDelay: '0.1s' }}>
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">New Homework</h3>
            <p className="text-3xl font-bold text-primary mt-2">{stats.pendingHomework}</p>
          </div>
          <div className="p-3 bg-primary/10 rounded-full">
            <BookOpen className="w-8 h-8 text-primary" />
          </div>
        </Link>
        
        <Link to="/exams" className="card-3d p-6 border-l-4 border-l-secondary flex items-center justify-between hover:scale-[1.02] transition-transform" style={{ animationDelay: '0.2s' }}>
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">Available Exams</h3>
            <p className="text-3xl font-bold text-secondary mt-2">{stats.upcomingExams}</p>
          </div>
          <div className="p-3 bg-secondary/10 rounded-full">
            <Award className="w-8 h-8 text-secondary" />
          </div>
        </Link>

        <Link to="/fees" className="card-3d p-6 border-l-4 border-l-error flex items-center justify-between hover:scale-[1.02] transition-transform" style={{ animationDelay: '0.3s' }}>
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">Unpaid Fees</h3>
            <p className="text-3xl font-bold text-error mt-2">${stats.unpaidFees.toLocaleString()}</p>
          </div>
          <div className="p-3 bg-error/10 rounded-full">
            <DollarSign className="w-8 h-8 text-error" />
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-3d p-6 animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-text-primary flex items-center">
              <CalendarIcon className="w-5 h-5 mr-2 text-primary" /> Today's Schedule
            </h2>
            <Link to="/timetable" className="text-sm text-primary font-bold hover:underline">View Full</Link>
          </div>
          <div className="text-center p-8 text-text-secondary bg-gray-50 rounded-xl border border-gray-100">
            Check your full timetable to see today's classes.
          </div>
        </div>

        <div className="card-3d p-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-text-primary flex items-center">
              <Award className="w-5 h-5 mr-2 text-secondary" /> Recent Results
            </h2>
            <Link to="/results" className="text-sm text-secondary font-bold hover:underline">View All</Link>
          </div>
          <div className="text-center p-8 text-text-secondary bg-gray-50 rounded-xl border border-gray-100">
            Check the results module for your latest scores.
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
