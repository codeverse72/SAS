import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../supabase/config';
import { UserPlus, ArrowLeft, CheckCircle } from 'lucide-react';

const StudentRegister = () => {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    roll_no: '', class_id: '', registration_number: '', aadhar_number: '', phone: ''
  });

  const CLASS_ORDER = ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];

  useEffect(() => {
    supabase.from('classes').select('id, name, section').then(({ data }) => {
      const sorted = (data || []).sort((a, b) => {
        const ai = CLASS_ORDER.indexOf(a.name);
        const bi = CLASS_ORDER.indexOf(b.name);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      });
      setClasses(sorted);
    });
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      // STEP 1: Create the auth user via the standard Supabase signUp API.
      // This creates a 100% valid GoTrue user that CAN login once approved.
      // Email confirmation is disabled in Supabase dashboard so no OTP needed.
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: form.email.toLowerCase(),
        password: form.password,
        options: { data: { name: form.name } }
      });

      if (signUpError) {
        if (signUpError.message.toLowerCase().includes('already registered') ||
            signUpError.message.toLowerCase().includes('already been registered')) {
          throw new Error('This email is already registered. Please sign in or contact the admin.');
        }
        throw signUpError;
      }

      // STEP 2: While we have a session, insert the pending profile into public.users.
      // This works because the user is now authenticated (just signed up).
      const { error: profileError } = await supabase.from('users').insert({
        name: form.name,
        email: form.email.toLowerCase(),
        role: 'student',
        roll_no: form.roll_no,
        class_id: form.class_id || null,
        registration_number: form.registration_number,
        aadhar_number: form.aadhar_number,
        phone: form.phone,
        account_status: 'pending'
      });

      if (profileError && !profileError.message.includes('duplicate key')) {
        console.warn('Profile insert warning:', profileError.message);
      }

      // STEP 3: Save the registration request for admin review
      const { error: reqError } = await supabase.from('registration_requests').insert({
        type: 'student',
        name: form.name,
        email: form.email.toLowerCase(),
        roll_no: form.roll_no,
        class_id: form.class_id || null,
        registration_number: form.registration_number,
        aadhar_number: form.aadhar_number,
        phone: form.phone,
      });
      if (reqError) throw reqError;

      // STEP 4: Immediately sign out so they can't bypass the approval gate
      await supabase.auth.signOut();

      setSubmitted(true);
    } catch (err) {
      // Make sure to sign out even if something failed halfway
      await supabase.auth.signOut().catch(() => {});
      setError(err.message || 'Failed to submit. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-surface-light via-indigo-50/50 to-primary/10 px-4 animate-fade-in">
        <div className="max-w-md w-full glass p-10 rounded-2xl text-center animate-slide-up">
          <div className="h-20 w-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-10 w-10 text-success" />
          </div>
          <h2 className="text-2xl font-bold text-text-primary mb-3">Registration Submitted!</h2>
          <p className="text-text-secondary mb-2">Your registration request has been sent to your class's form teacher for review.</p>
          <p className="text-text-secondary mb-8 text-sm">You will be able to log in once your request is <strong>approved</strong>.</p>
          <Link to="/login" className="btn-3d inline-flex items-center gap-2 bg-gradient-to-r from-primary to-primary-light text-white px-6 py-3 rounded-xl font-bold text-sm">
            <ArrowLeft className="h-4 w-4" /> Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-surface-light via-indigo-50/50 to-primary/10 py-12 px-4 animate-fade-in relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-secondary/20 rounded-full mix-blend-multiply filter blur-3xl opacity-70" />

      <div className="max-w-lg w-full glass p-8 rounded-2xl relative z-10 animate-slide-up">
        <div className="flex flex-col items-center mb-8">
          <img src="/logo.png" alt="IPS Logo" className="h-16 w-auto object-contain mb-3 mix-blend-multiply" />
          <h2 className="text-2xl font-extrabold text-text-primary">Student Registration</h2>
          <p className="text-sm text-text-secondary mt-1">Fill in your details to request an account</p>
        </div>

        {error && (
          <div className="bg-error/10 border border-error/20 text-error px-4 py-3 rounded-lg text-sm mb-6 animate-fade-in">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Full Name *</label>
            <input name="name" required value={form.name} onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm"
              placeholder="Muhammad Ali" />
          </div>

          <div>
            <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Email Address *</label>
            <input name="email" type="email" required value={form.email} onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm"
              placeholder="student@example.com" />
          </div>

          <div>
            <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Class *</label>
            <select name="class_id" required value={form.class_id} onChange={handleChange}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm">
              <option value="">-- Select your class --</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name} {c.section}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Roll No *</label>
              <input name="roll_no" required value={form.roll_no} onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm"
                placeholder="e.g. 101" />
            </div>
            <div>
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Registration No *</label>
              <input name="registration_number" required value={form.registration_number} onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm"
                placeholder="e.g. IPS-2024-001" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Aadhar Number *</label>
              <input name="aadhar_number" required value={form.aadhar_number} onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm"
                placeholder="XXXX XXXX XXXX" maxLength={14} />
            </div>
            <div>
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Phone</label>
              <input name="phone" value={form.phone} onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm"
                placeholder="+91 XXXXX XXXXX" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Password *</label>
              <input name="password" type="password" required value={form.password} onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm"
                placeholder="Min. 6 characters" />
            </div>
            <div>
              <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Confirm Password *</label>
              <input name="confirmPassword" type="password" required value={form.confirmPassword} onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white/50 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm"
                placeholder="Repeat password" />
            </div>
          </div>

          <button type="submit" disabled={loading}
            className="w-full mt-2 btn-3d flex justify-center items-center gap-2 py-3 px-4 bg-gradient-to-r from-primary to-primary-light text-white font-bold rounded-xl text-sm disabled:opacity-50">
            <UserPlus className="h-4 w-4" />
            {loading ? 'Submitting...' : 'Submit Registration Request'}
          </button>
        </form>

        <p className="text-center text-sm text-text-secondary mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-primary hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
};

export default StudentRegister;
