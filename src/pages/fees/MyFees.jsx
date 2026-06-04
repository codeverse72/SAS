import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { IndianRupee, CheckCircle, Clock, AlertCircle, CreditCard } from 'lucide-react';
import Skeleton from '../../components/Skeleton';

const MyFees = () => {
  const { currentUser, userProfile, loading: authLoading } = useAuth();
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [fetchError, setFetchError] = useState(null);

  useEffect(() => {
    if (authLoading) return; // Wait for AuthContext to finish fetching

    if (currentUser && userProfile) {
      fetchMyFees();
    } else if (currentUser && !userProfile) {
      // Auth finished, user is logged in, but no profile was found in public.users
      setLoading(false);
      setFetchError('User profile not found or could not be loaded. Are you sure you are completely registered?');
    } else {
      setLoading(false);
    }
  }, [currentUser, userProfile, authLoading]);

  const fetchMyFees = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const { data, error } = await supabase
        .from('fees')
        .select('*')
        .eq('student_id', userProfile.id)
        .order('due_date', { ascending: true });

      if (error) throw error;
      setFees(data || []);
    } catch (err) {
      console.error(err);
      setFetchError(err.message || 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulatePayment = async (feeId) => {
    setProcessingId(feeId);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    try {
      const { error } = await supabase
        .from('fees')
        .update({ 
          status: 'paid', 
          paid_at: new Date().toISOString() 
        })
        .eq('id', feeId);

      if (error) throw error;
      
      // Update local state
      setFees(fees.map(f => f.id === feeId ? { ...f, status: 'paid', paid_at: new Date().toISOString() } : f));
      
      alert('Payment successful!');
    } catch (err) {
      console.error(err);
      alert('Payment failed. Please try again.');
    } finally {
      setProcessingId(null);
    }
  };

  const totalDue = fees.filter(f => f.status === 'pending' || f.status === 'overdue').reduce((acc, f) => acc + Number(f.amount), 0);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-text-primary flex items-center">
          <IndianRupee className="mr-2 h-7 w-7 text-secondary" />
          My Fees
        </h1>
        
        <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 flex items-center">
          <span className="text-sm text-text-secondary mr-2">Total Due:</span>
          <span className={`text-xl font-bold ${totalDue > 0 ? 'text-error' : 'text-success'}`}>
            ₹{totalDue.toFixed(2)}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2">
          {[1, 2, 3].map(i => <Skeleton key={i} type="card" />)}
        </div>
      ) : fees.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl shadow-3d border border-gray-100 animate-slide-up">
          <CheckCircle className="mx-auto h-16 w-16 text-success mb-4" />
          <h3 className="text-xl font-bold text-text-primary">All Caught Up!</h3>
          <p className="mt-2 text-text-secondary">You have no pending fees.</p>
        </div>
      ) : (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {fees.map((fee, index) => {
            const isOverdue = fee.status !== 'paid' && new Date(fee.due_date) < new Date();
            
            return (
              <div 
                key={fee.id} 
                className={`card-3d p-6 relative overflow-hidden animate-slide-up border-t-4 ${
                  fee.status === 'paid' ? 'border-t-success' : 
                  isOverdue ? 'border-t-error' : 'border-t-warning'
                }`}
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-text-primary">{fee.title}</h3>
                    <p className="text-xs text-text-secondary mt-1">
                      Due: {new Date(fee.due_date).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-error mt-1 font-mono">
                      [Assigned to Student ID: {fee.student_id}]
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-text-primary">₹{Number(fee.amount).toFixed(2)}</p>
                    
                    <div className="mt-1">
                      {fee.status === 'paid' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-success/10 text-success uppercase tracking-wider">
                          <CheckCircle className="w-3 h-3 mr-1" /> Paid
                        </span>
                      ) : isOverdue ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-error/10 text-error uppercase tracking-wider">
                          <AlertCircle className="w-3 h-3 mr-1" /> Overdue
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-warning/10 text-warning uppercase tracking-wider">
                          <Clock className="w-3 h-3 mr-1" /> Pending
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                {fee.status === 'paid' ? (
                  <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-sm">
                    <span className="text-text-secondary">Paid on</span>
                    <span className="font-medium text-text-primary">
                      {fee.paid_at ? new Date(fee.paid_at).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                ) : (
                  <button
                    onClick={() => handleSimulatePayment(fee.id)}
                    disabled={processingId === fee.id}
                    className="w-full mt-4 flex items-center justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-gradient-to-r from-primary to-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 btn-3d"
                  >
                    {processingId === fee.id ? (
                      <div className="flex items-center">
                        <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                        Processing Securely...
                      </div>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4 mr-2" />
                        Pay Securely Now
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyFees;
