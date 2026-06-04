import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { CheckCircle, XCircle, Clock, Users, GraduationCap, Filter } from 'lucide-react';

const RegistrationRequests = () => {
  const { currentUser, userRole } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [processing, setProcessing] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [rejectingId, setRejectingId] = useState(null);
  const [myClassId, setMyClassId] = useState(null);

  useEffect(() => {
    if (currentUser) fetchData();
  }, [currentUser, filter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // If teacher, find their assigned class first
      if (userRole === 'teacher') {
        // Look up the teacher's BIGINT id from public.users by email
        const { data: teacherUser } = await supabase
          .from('users')
          .select('id')
          .eq('email', currentUser.email)
          .single();

        if (!teacherUser) { setRequests([]); setLoading(false); return; }

        const { data: classData } = await supabase
          .from('classes')
          .select('id')
          .eq('form_teacher_id', teacherUser.id)
          .single();
        
        if (classData) {
          setMyClassId(classData.id);
          const { data } = await supabase
            .from('registration_requests')
            .select('*, classes(name, section)')
            .eq('type', 'student')
            .eq('class_id', classData.id)
            .eq('status', filter)
            .order('created_at', { ascending: false });
          setRequests(data || []);
        } else {
          setRequests([]);
        }
      } else {
        // Admin sees all
        const { data } = await supabase
          .from('registration_requests')
          .select('*, classes(name, section)')
          .eq('status', filter)
          .order('created_at', { ascending: false });
        setRequests(data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const approveRequest = async (req) => {
    setProcessing(req.id);
    try {
      // Call the secure RPC function to create the auth user and public profile
      const { error: rpcError } = await supabase.rpc('approve_registration', {
        req_id: req.id,
        admin_id: String(currentUser.id)
      });

      if (rpcError) throw rpcError;

      // Send notification (best effort, requires finding the new user id which we can look up by email if needed, 
      // but we'll skip it for simplicity or let the DB handle it via triggers)
      
      fetchData();
    } catch (err) {
      alert(`Approval failed: ${err.message}`);
    } finally {
      setProcessing(null);
    }
  };

  const rejectRequest = async (id) => {
    setProcessing(id);
    try {
      await supabase.from('registration_requests').update({
        status: 'rejected',
        reviewed_by: String(currentUser.id),
        review_note: rejectNote,
        password: null
      }).eq('id', id);

      setRejectingId(null);
      setRejectNote('');
      fetchData();
    } catch (err) {
      alert(`Rejection failed: ${err.message}`);
    } finally {
      setProcessing(null);
    }
  };

  const statusColors = {
    pending: 'bg-warning/10 text-warning border-warning/20',
    approved: 'bg-success/10 text-success border-success/20',
    rejected: 'bg-error/10 text-error border-error/20',
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Registration Requests</h1>
          <p className="text-text-secondary mt-1">
            {userRole === 'admin' ? 'Manage all student and teacher registration requests' : 'Manage student registrations for your class'}
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 bg-gray-100 rounded-xl p-1">
          {['pending', 'approved', 'rejected'].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-4 py-2 rounded-lg text-sm font-bold capitalize transition-all ${filter === s ? 'bg-white shadow-sm text-primary' : 'text-text-secondary hover:text-text-primary'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card-3d p-12 text-center text-text-secondary">Loading...</div>
      ) : requests.length === 0 ? (
        <div className="card-3d p-12 text-center">
          <Clock className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-text-secondary font-medium">No {filter} requests found.</p>
          {userRole === 'teacher' && !myClassId && (
            <p className="text-sm text-text-secondary mt-2">You have not been assigned as a form teacher yet. Ask the admin to assign you to a class.</p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map(req => (
            <div key={req.id} className="card-3d p-5 animate-slide-up">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {/* Info */}
                <div className="flex items-start gap-4">
                  <div className={`h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0 ${req.type === 'student' ? 'bg-primary/10' : 'bg-secondary/10'}`}>
                    {req.type === 'student' ? <GraduationCap className="h-6 w-6 text-primary" /> : <Users className="h-6 w-6 text-secondary" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-text-primary">{req.name}</h3>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${req.type === 'student' ? 'bg-primary/10 text-primary border-primary/20' : 'bg-secondary/10 text-secondary border-secondary/20'}`}>
                        {req.type}
                      </span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${statusColors[req.status]}`}>
                        {req.status}
                      </span>
                    </div>
                    <p className="text-sm text-text-secondary mt-0.5">{req.email}</p>
                    <div className="flex flex-wrap gap-3 mt-1.5 text-xs text-text-secondary">
                      {req.roll_no && <span>Roll: <strong className="text-text-primary">{req.roll_no}</strong></span>}
                      {req.classes && <span>Class: <strong className="text-text-primary">{req.classes.name} {req.classes.section}</strong></span>}
                      {req.registration_number && <span>Reg No: <strong className="text-text-primary">{req.registration_number}</strong></span>}
                      {req.teacher_id && <span>Teacher ID: <strong className="text-text-primary">{req.teacher_id}</strong></span>}
                      {req.subject && <span>Subject: <strong className="text-text-primary">{req.subject}</strong></span>}
                      {req.phone && <span>Phone: <strong className="text-text-primary">{req.phone}</strong></span>}
                      <span>Applied: <strong className="text-text-primary">{new Date(req.created_at).toLocaleDateString()}</strong></span>
                    </div>
                    {req.review_note && (
                      <p className="text-xs text-error mt-1 bg-error/5 px-2 py-1 rounded-lg border border-error/10">
                        Rejection note: {req.review_note}
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                {req.status === 'pending' && (
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    {rejectingId === req.id ? (
                      <div className="space-y-2">
                        <input
                          value={rejectNote}
                          onChange={e => setRejectNote(e.target.value)}
                          className="w-48 text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-error"
                          placeholder="Reason for rejection..."
                        />
                        <div className="flex gap-2">
                          <button onClick={() => rejectRequest(req.id)} disabled={processing === req.id}
                            className="flex-1 text-xs bg-error text-white px-3 py-2 rounded-lg font-bold hover:bg-error/90 transition-colors disabled:opacity-50">
                            {processing === req.id ? '...' : 'Confirm Reject'}
                          </button>
                          <button onClick={() => setRejectingId(null)} className="text-xs text-text-secondary px-3 py-2 rounded-lg hover:bg-gray-100">
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button onClick={() => approveRequest(req)} disabled={processing === req.id}
                          className="flex items-center gap-1.5 text-sm bg-success text-white px-4 py-2 rounded-xl font-bold hover:bg-success/90 transition-colors disabled:opacity-50 btn-3d">
                          <CheckCircle className="h-4 w-4" />
                          {processing === req.id ? 'Approving...' : 'Approve'}
                        </button>
                        <button onClick={() => { setRejectingId(req.id); setRejectNote(''); }}
                          className="flex items-center gap-1.5 text-sm bg-error/10 text-error border border-error/20 px-4 py-2 rounded-xl font-bold hover:bg-error/20 transition-colors">
                          <XCircle className="h-4 w-4" />
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RegistrationRequests;
