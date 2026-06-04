import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import Skeleton from '../../components/Skeleton';
import { Users, BookOpen, DollarSign, Award } from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    classes: 0,
    fees: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [studentsRes, teachersRes, classesRes, feesRes] = await Promise.all([
        supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'student'),
        supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'teacher'),
        supabase.from('classes').select('id', { count: 'exact', head: true }),
        supabase.from('fees').select('amount').eq('status', 'paid')
      ]);

      const totalFees = feesRes.data ? feesRes.data.reduce((sum, fee) => sum + Number(fee.amount), 0) : 0;

      setStats({
        students: studentsRes.count || 0,
        teachers: teachersRes.count || 0,
        classes: classesRes.count || 0,
        fees: totalFees
      });
    } catch (err) {
      console.error('Error fetching admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <Skeleton className="h-8 w-48 mb-6" />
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
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Admin Dashboard</h1>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        <div className="card-3d p-6 border-l-4 border-l-primary flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">Total Students</h3>
            <p className="text-3xl font-bold text-primary mt-2">{stats.students}</p>
          </div>
          <div className="p-3 bg-primary/10 rounded-full">
            <Users className="w-8 h-8 text-primary" />
          </div>
        </div>
        
        <div className="card-3d p-6 border-l-4 border-l-secondary flex items-center justify-between" style={{ animationDelay: '0.1s' }}>
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">Total Teachers</h3>
            <p className="text-3xl font-bold text-secondary mt-2">{stats.teachers}</p>
          </div>
          <div className="p-3 bg-secondary/10 rounded-full">
            <BookOpen className="w-8 h-8 text-secondary" />
          </div>
        </div>
        
        <div className="card-3d p-6 border-l-4 border-l-success flex items-center justify-between" style={{ animationDelay: '0.2s' }}>
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">Active Classes</h3>
            <p className="text-3xl font-bold text-success mt-2">{stats.classes}</p>
          </div>
          <div className="p-3 bg-success/10 rounded-full">
            <Award className="w-8 h-8 text-success" />
          </div>
        </div>

        <div className="card-3d p-6 border-l-4 border-l-warning flex items-center justify-between" style={{ animationDelay: '0.3s' }}>
          <div>
            <h3 className="text-sm font-bold text-text-secondary uppercase">Fees Collected</h3>
            <p className="text-3xl font-bold text-warning mt-2">${stats.fees.toLocaleString()}</p>
          </div>
          <div className="p-3 bg-warning/10 rounded-full">
            <DollarSign className="w-8 h-8 text-warning" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
