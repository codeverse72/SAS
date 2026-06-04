import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { IndianRupee, Plus, CheckCircle, Clock, AlertCircle, Edit2, Trash2 } from 'lucide-react';
import Skeleton from '../../components/Skeleton';

const FeeDashboard = () => {
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  // Form State
  const [formData, setFormData] = useState({
    student_id: '',
    title: '',
    amount: '',
    due_date: '',
    status: 'pending'
  });
  const [submitting, setSubmitting] = useState(false);
  const [students, setStudents] = useState([]);

  useEffect(() => {
    fetchFees();
    fetchStudents();
  }, []);

  const fetchFees = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('fees')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFees(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, name, email')
        .eq('role', 'student');
      if (error) throw error;
      setStudents(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleForm = () => {
    if (showForm) {
      setFormData({ student_id: '', title: '', amount: '', due_date: '', status: 'pending' });
      setIsEditing(false);
      setEditingId(null);
    }
    setShowForm(!showForm);
  };

  const handleEditClick = (fee) => {
    setFormData({
      student_id: fee.student_id,
      title: fee.title,
      amount: String(fee.amount),
      due_date: fee.due_date,
      status: fee.status
    });
    setEditingId(fee.id);
    setIsEditing(true);
    setShowForm(true);
  };

  const handleDelete = async (feeId) => {
    if (!window.confirm('Are you sure you want to delete this fee invoice?')) return;
    try {
      const { error } = await supabase
        .from('fees')
        .delete()
        .eq('id', feeId);
      if (error) throw error;
      alert('Invoice deleted successfully!');
      fetchFees();
    } catch (err) {
      console.error('Error deleting fee:', err);
      alert(`Failed to delete invoice: ${err.message}`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isEditing) {
        // Update existing invoice
        const { error } = await supabase
          .from('fees')
          .update({
            student_id: formData.student_id,
            title: formData.title,
            amount: parseFloat(formData.amount),
            due_date: formData.due_date,
            status: formData.status,
            paid_at: formData.status === 'paid' ? new Date().toISOString() : null
          })
          .eq('id', editingId);

        if (error) throw error;
        alert('Invoice updated successfully!');
      } else {
        // Insert new invoice
        const { error } = await supabase.from('fees').insert([{
          student_id: formData.student_id,
          title: formData.title,
          amount: parseFloat(formData.amount),
          due_date: formData.due_date,
          status: 'pending'
        }]);
        if (error) throw error;
        
        // Trigger a notification to the student
        await supabase.from('notifications').insert([{
          user_id: formData.student_id,
          title: 'New Fee Invoice',
          message: `A new fee invoice for ${formData.title} (₹${formData.amount}) has been generated.`,
          type: 'fee',
          link: '/fees'
        }]);
        alert('Invoice generated successfully!');
      }
      
      setShowForm(false);
      setIsEditing(false);
      setEditingId(null);
      setFormData({ student_id: '', title: '', amount: '', due_date: '', status: 'pending' });
      fetchFees();
      
    } catch (err) {
      console.error('Error saving fee:', err);
      alert(`Failed to save invoice: ${err.message || JSON.stringify(err)}`);
    } finally {
      setSubmitting(false);
    }
  };

  const getStudentName = (id) => {
    const student = students.find(s => s.id === id);
    return student ? student.name : 'Unknown Student';
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-text-primary flex items-center">
          <IndianRupee className="mr-2 h-7 w-7 text-secondary" />
          Fee Management
        </h1>
        <button 
          onClick={toggleForm}
          className="flex items-center px-4 py-2 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl btn-3d font-medium"
        >
          <Plus className="h-4 w-4 mr-2" />
          {showForm ? 'Cancel' : 'Generate Invoice'}
        </button>
      </div>

      {showForm && (
        <div className="card-3d p-6 mb-8 animate-slide-up bg-surface-light border-primary/20 border-2">
          <h2 className="text-lg font-bold text-text-primary mb-4">
            {isEditing ? 'Edit Fee Invoice' : 'Create New Fee Invoice'}
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Student</label>
              <select
                required
                value={formData.student_id}
                onChange={e => setFormData({...formData, student_id: e.target.value})}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary"
              >
                <option value="">Select a student...</option>
                {students.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Fee Title / Description</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
                placeholder="e.g., Term 2 Tuition Fee"
                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Amount (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={formData.amount}
                onChange={e => setFormData({...formData, amount: e.target.value})}
                placeholder="0.00"
                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Due Date</label>
              <input
                type="date"
                required
                value={formData.due_date}
                onChange={e => setFormData({...formData, due_date: e.target.value})}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary"
              />
            </div>

            {isEditing && (
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Status</label>
                <select
                  required
                  value={formData.status}
                  onChange={e => setFormData({...formData, status: e.target.value})}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary"
                >
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
            )}

            <div className="md:col-span-2 flex justify-end mt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2 bg-secondary text-white rounded-xl btn-3d font-medium disabled:opacity-50"
              >
                {submitting ? 'Saving...' : isEditing ? 'Update Invoice' : 'Generate Invoice'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card-3d p-6 border-l-4 border-l-primary animate-slide-up" style={{animationDelay: '0.1s'}}>
          <h3 className="text-sm font-bold text-text-secondary uppercase">Total Revenue</h3>
          <p className="text-3xl font-bold text-primary mt-2">
            ₹{fees.filter(f => f.status === 'paid').reduce((sum, f) => sum + Number(f.amount), 0).toFixed(2)}
          </p>
        </div>
        <div className="card-3d p-6 border-l-4 border-l-warning animate-slide-up" style={{animationDelay: '0.2s'}}>
          <h3 className="text-sm font-bold text-text-secondary uppercase">Pending Expected</h3>
          <p className="text-3xl font-bold text-warning mt-2">
            ₹{fees.filter(f => f.status === 'pending').reduce((sum, f) => sum + Number(f.amount), 0).toFixed(2)}
          </p>
        </div>
        <div className="card-3d p-6 border-l-4 border-l-success animate-slide-up" style={{animationDelay: '0.3s'}}>
          <h3 className="text-sm font-bold text-text-secondary uppercase">Collection Rate</h3>
          <p className="text-3xl font-bold text-success mt-2">
            {fees.length > 0 ? Math.round((fees.filter(f => f.status === 'paid').length / fees.length) * 100) : 0}%
          </p>
        </div>
      </div>

      <div className="card-3d overflow-hidden">
        <div className="p-4 bg-gray-50/50 border-b border-gray-100">
          <h3 className="font-bold text-text-primary">All Invoices</h3>
        </div>
        
        {loading ? (
          <div className="p-6 space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : fees.length === 0 ? (
          <div className="p-12 text-center text-text-secondary">
            <IndianRupee className="mx-auto h-12 w-12 text-gray-300 mb-2" />
            <p>No fee invoices found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Due Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-text-secondary uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {fees.map((fee) => (
                  <tr key={fee.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text-primary">
                      {getStudentName(fee.student_id)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-secondary">
                      {fee.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-text-primary">
                      ₹{Number(fee.amount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-secondary">
                      {new Date(fee.due_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {fee.status === 'paid' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-success/10 text-success">
                          <CheckCircle className="w-3 h-3 mr-1" /> Paid
                        </span>
                      ) : new Date(fee.due_date) < new Date() ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-error/10 text-error">
                          <AlertCircle className="w-3 h-3 mr-1" /> Overdue
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-warning/10 text-warning">
                          <Clock className="w-3 h-3 mr-1" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleEditClick(fee)}
                          className="p-1.5 text-primary hover:text-white hover:bg-primary rounded-lg transition-colors border border-transparent hover:border-primary/20"
                          title="Edit Invoice"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(fee.id)}
                          className="p-1.5 text-error hover:text-white hover:bg-error rounded-lg transition-colors border border-transparent hover:border-error/20"
                          title="Delete Invoice"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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

export default FeeDashboard;
