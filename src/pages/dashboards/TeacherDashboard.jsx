import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import Skeleton from '../../components/Skeleton';
import { Users, BookOpen, Award, Calendar as CalendarIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

const TeacherDashboard = () => {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState({
    activeClasses: 0,
    homeworkPosted: 0,
    examsCreated: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      fetchTeacherStats();
    }
  }, [currentUser]);

  const fetchTeacherStats = async () => {
    try {
      // 1. Active Classes (Simplistic: count classes where this teacher is assigned)
      // Since we don't have a direct teacher_classes mapping yet, we will just count all classes for now or a subset.
      const { count: classCount } = await supabase
        .from('classes')
        .select('id', { count: 'exact', head: true });

      // 2. Homework Posted by this teacher
      const { count: hwCount } = await supabase
        .from('homework')
        .select('id', { count: 'exact', head: true })
        .eq('posted_by', currentUser.id);

      // 3. Exams Created by this teacher
      const { count: examCount } = await supabase
        .from('exams')
        .select('id', { count: 'exact', head: true })
        .eq('created_by', currentUser.id);

      setStats({
        activeClasses: classCount || 0, // Fallback to all classes if no mapping
        homeworkPosted: hwCount || 0,
        examsCreated: examCount || 0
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton type="card" />
          <Skeleton type="card" />
          <Skeleton type="card" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <h1 className="text-2xl font-bold text-text-primary mb-2">Welcome back, {currentUser?.name || 'Teacher'}!</h1>
      <p className="text-text-secondary mb-8">Here's your teaching overview for today.</p>
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        <Link to="/timetable" className="card-3d p-6 border-l-4 border-l-primary flex items-center justify-between hover:scale-[1.02] transition-transform">
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">Active Classes</h3>
            <p className="text-3xl font-bold text-primary mt-2">{stats.activeClasses}</p>
          </div>
          <div className="p-3 bg-primary/10 rounded-full">
            <Users className="w-8 h-8 text-primary" />
          </div>
        </Link>
        
        <Link to="/homework" className="card-3d p-6 border-l-4 border-l-secondary flex items-center justify-between hover:scale-[1.02] transition-transform" style={{ animationDelay: '0.1s' }}>
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">Homework Posted</h3>
            <p className="text-3xl font-bold text-secondary mt-2">{stats.homeworkPosted}</p>
          </div>
          <div className="p-3 bg-secondary/10 rounded-full">
            <BookOpen className="w-8 h-8 text-secondary" />
          </div>
        </Link>
        
        <Link to="/exams" className="card-3d p-6 border-l-4 border-l-success flex items-center justify-between hover:scale-[1.02] transition-transform" style={{ animationDelay: '0.2s' }}>
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">Exams Managed</h3>
            <p className="text-3xl font-bold text-success mt-2">{stats.examsCreated}</p>
          </div>
          <div className="p-3 bg-success/10 rounded-full">
            <Award className="w-8 h-8 text-success" />
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-3d p-6 animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-text-primary flex items-center">
              <CalendarIcon className="w-5 h-5 mr-2 text-primary" /> Today's Classes
            </h2>
            <Link to="/timetable" className="text-sm text-primary font-bold hover:underline">View Full</Link>
          </div>
          <div className="text-center p-8 text-text-secondary bg-gray-50 rounded-xl border border-gray-100">
            Check your full timetable to see today's teaching schedule.
          </div>
        </div>

        <div className="card-3d p-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-text-primary flex items-center">
              <Users className="w-5 h-5 mr-2 text-secondary" /> Action Items
            </h2>
          </div>
          <div className="space-y-3">
            <Link to="/attendance/mark" className="block p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
              <p className="font-bold text-text-primary">Mark Attendance</p>
              <p className="text-sm text-text-secondary">Don't forget to mark attendance for today's classes.</p>
            </Link>
            <Link to="/results/enter" className="block p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
              <p className="font-bold text-text-primary">Enter Marks</p>
              <p className="text-sm text-text-secondary">Grade recent exams and enter results.</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
