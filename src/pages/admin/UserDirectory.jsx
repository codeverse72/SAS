import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { Users, Search, Mail, Shield, BookOpen, Key } from 'lucide-react';
import Skeleton from '../../components/Skeleton';

const UserDirectory = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [resettingEmail, setResettingEmail] = useState(null);

  const handleResetPassword = async (user) => {
    const newPassword = window.prompt(`Enter a new password for ${user.name} (${user.email}):\n(Must be at least 6 characters)`);
    if (!newPassword) return;
    if (newPassword.length < 6) {
      alert('Password must be at least 6 characters.');
      return;
    }

    setResettingEmail(user.email);
    try {
      const { error } = await supabase.rpc('admin_reset_password', {
        user_email: user.email,
        new_password: newPassword
      });

      if (error) throw error;
      alert(`Successfully reset password for ${user.name}! They can now log in with the new password.`);
    } catch (err) {
      alert(`Failed to reset password: ${err.message}`);
    } finally {
      setResettingEmail(null);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('name');
      
      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          user.email.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRole && matchesSearch;
  });

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin': return <span className="px-2 py-1 bg-error/10 text-error rounded-md text-xs font-bold uppercase"><Shield className="w-3 h-3 inline mr-1"/>Admin</span>;
      case 'teacher': return <span className="px-2 py-1 bg-primary/10 text-primary rounded-md text-xs font-bold uppercase"><BookOpen className="w-3 h-3 inline mr-1"/>Teacher</span>;
      case 'student': return <span className="px-2 py-1 bg-success/10 text-success rounded-md text-xs font-bold uppercase">Student</span>;
      case 'parent': return <span className="px-2 py-1 bg-warning/10 text-warning rounded-md text-xs font-bold uppercase">Parent</span>;
      default: return <span className="px-2 py-1 bg-gray-100 text-gray-500 rounded-md text-xs font-bold uppercase">{role}</span>;
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center">
            <Users className="w-7 h-7 mr-2 text-primary" />
            User Directory
          </h1>
          <p className="text-text-secondary mt-1">View and manage all registered accounts.</p>
        </div>
        <div className="text-sm font-bold text-primary bg-primary/10 px-3 py-1 rounded-lg border border-primary/20">
          Total: {users.length}
        </div>
      </div>

      <div className="card-3d p-4 mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary bg-white min-w-[150px]"
        >
          <option value="all">All Roles</option>
          <option value="admin">Admins</option>
          <option value="teacher">Teachers</option>
          <option value="student">Students</option>
        </select>
      </div>

      <div className="card-3d overflow-hidden animate-slide-up">
        {loading ? (
          <div className="p-6 space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-text-secondary">
            No users found matching your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">Joined</th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-text-secondary uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <img className="h-10 w-10 rounded-full object-cover border border-gray-200 shadow-sm" src={user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`} alt="" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-bold text-text-primary">{user.name}</div>
                          <div className="text-sm text-text-secondary font-mono text-xs">ID: {String(user.id).substring(0,8)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getRoleBadge(user.role)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-text-secondary">
                        <Mail className="w-4 h-4 mr-2 text-gray-400" />
                        {user.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-secondary">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleResetPassword(user)}
                        disabled={resettingEmail === user.email}
                        className="text-primary hover:text-primary-light transition-colors flex items-center justify-end w-full disabled:opacity-50"
                        title="Force Reset Password"
                      >
                        <Key className="w-4 h-4 mr-1" />
                        {resettingEmail === user.email ? 'Resetting...' : 'Reset Pwd'}
                      </button>
                    </td>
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

export default UserDirectory;
