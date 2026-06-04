import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { User, Camera, Save, Mail, CheckCircle } from 'lucide-react';

const UserProfile = () => {
  const { currentUser, userRole } = useAuth();
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    avatar_url: '',
    role: '',
    roll_no: '',
    registration_number: '',
    aadhar_number: '',
    teacher_id: '',
    subject: '',
    class_name: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (currentUser) fetchProfile();
  }, [currentUser]);

  const fetchProfile = async () => {
    try {
      let userData = null;
      
      // Try to select with classes join
      const { data, error } = await supabase
        .from('users')
        .select('*, classes(name, section)')
        .eq('email', currentUser.email)
        .single();
      
      if (!error && data) {
        userData = data;
      } else {
        // Fallback: select without classes join
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('users')
          .select('*')
          .eq('email', currentUser.email)
          .single();
        if (fallbackError && fallbackError.code !== 'PGRST116') throw fallbackError;
        userData = fallbackData;
      }

      if (userData) {
        let className = 'Not Assigned';
        if (userData.classes) {
          className = `${userData.classes.name} - ${userData.classes.section}`;
        } else if (userData.class_id) {
          const { data: classData } = await supabase
            .from('classes')
            .select('name, section')
            .eq('id', userData.class_id)
            .single();
          if (classData) {
            className = `${classData.name} - ${classData.section}`;
          }
        }

        setProfile({
          name: userData.name || '',
          email: userData.email || '',
          phone: userData.phone || '',
          avatar_url: userData.avatar_url || '',
          role: userData.role || '',
          roll_no: userData.roll_no || '',
          registration_number: userData.registration_number || '',
          aadhar_number: userData.aadhar_number || '',
          teacher_id: userData.teacher_id || '',
          subject: userData.subject || '',
          class_name: className
        });
      } else {
        // Fallback to auth metadata if table doesn't have it yet
        setProfile(prev => ({
          ...prev,
          name: currentUser.user_metadata?.name || '',
          email: currentUser.email || '',
          role: userRole || ''
        }));
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    
    try {
      const emailChanged = profile.email.toLowerCase() !== currentUser.email.toLowerCase();
      if (emailChanged) {
        const { error: authError } = await supabase.auth.updateUser({ email: profile.email.toLowerCase() });
        if (authError) throw authError;
      }

      // Update email and phone in users table
      const { error } = await supabase
        .from('users')
        .update({
          phone: profile.phone,
          email: profile.email.toLowerCase(),
          updated_at: new Date()
        })
        .eq('email', currentUser.email);

      if (error) throw error;
      
      setMessage(emailChanged 
        ? 'Profile updated! A confirmation link has been sent to your new email.' 
        : 'Profile updated successfully!'
      );
      setTimeout(() => setMessage(''), 4000);
    } catch (error) {
      console.error('Error saving profile:', error);
      setMessage(error.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (e) => {
    try {
      if (!e.target.files || e.target.files.length === 0) return;
      
      const file = e.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${currentUser.id}-${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      setUploading(true);

      const { error: uploadError } = await supabase.storage
        .from('profiles')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('profiles').getPublicUrl(filePath);
      
      // Update local state
      setProfile(prev => ({ ...prev, avatar_url: data.publicUrl }));
      
      // Save to db immediately
      await supabase
        .from('users')
        .update({ avatar_url: data.publicUrl })
        .eq('email', currentUser.email);
      
    } catch (error) {
      console.error('Error uploading avatar:', error);
      alert('Error uploading avatar! Make sure the "profiles" bucket exists and is public.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
          <User className="h-7 w-7 text-primary" />
          My Profile
        </h1>
        <p className="text-text-secondary mt-1">View your profile details and manage your contact settings.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Avatar & Basic Stats */}
        <div className="lg:col-span-1 space-y-6">
          <div className="card-3d p-6 text-center relative overflow-hidden bg-white">
            {/* Decorative background circle */}
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full" />
            
            {/* Photo Upload Container */}
            <div className="relative w-32 h-32 mx-auto rounded-full border-4 border-primary/20 p-1 shadow-lg bg-white overflow-hidden group">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" className="h-full w-full object-cover rounded-full" />
              ) : (
                <div className="h-full w-full bg-gray-50 flex items-center justify-center text-gray-400 rounded-full">
                  <User className="h-14 w-14" />
                </div>
              )}
              
              <label className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer rounded-full">
                <Camera className="h-6 w-6 text-white mb-1 animate-pulse" />
                <span className="text-[10px] text-white font-bold uppercase">Change Photo</span>
                <input type="file" accept="image/*" className="hidden" onChange={uploadAvatar} disabled={uploading} />
              </label>
            </div>
            
            {uploading && (
              <div className="mt-3 text-xs font-semibold text-primary flex items-center justify-center gap-1.5 animate-pulse">
                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" />
                Uploading photo...
              </div>
            )}

            <h2 className="text-xl font-bold text-text-primary mt-5">{profile.name}</h2>
            <p className="text-xs text-text-secondary font-semibold uppercase mt-1 tracking-wider inline-flex px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
              {profile.role}
            </p>

            <div className="border-t border-gray-100 mt-6 pt-6 text-left space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 flex-shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Primary Email</p>
                  <p className="text-xs font-semibold text-text-primary truncate">{profile.email || currentUser.email}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="card-3d p-5 bg-gradient-to-br from-primary/5 to-secondary/5 border border-primary/10 rounded-2xl">
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">Need to change static details?</h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              Fields like your name, role, class, registration number, or specialty are locked to maintain school records integrity. If any detail is incorrect, please contact the **School Administrator** to update it.
            </p>
          </div>
        </div>

        {/* Right Column: Profile Form / Details */}
        <div className="lg:col-span-2">
          <div className="card-3d p-6 bg-white sm:p-8">
            <h3 className="text-lg font-bold text-text-primary border-b border-gray-100 pb-4 mb-6">Profile Settings</h3>
            
            <form onSubmit={handleSave} className="space-y-6">
              {message && (
                <div className={`px-4 py-3 rounded-xl text-sm font-semibold border flex items-center gap-2 animate-fade-in ${
                  message.includes('Failed') 
                    ? 'bg-error/10 border-error/20 text-error' 
                    : 'bg-success/10 border-success/20 text-success'
                }`}>
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  {message}
                </div>
              )}

              {/* Editable Fields Section */}
              <div className="space-y-4 bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                <h4 className="text-xs font-extrabold text-primary uppercase tracking-wider mb-3">Editable Contact Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={profile.email}
                      onChange={e => setProfile({...profile, email: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-text-secondary uppercase tracking-wide mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={profile.phone}
                      onChange={e => setProfile({...profile, phone: e.target.value})}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* Read-Only (Static) Fields Section */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl">
                <h4 className="text-xs font-extrabold text-gray-400 uppercase tracking-wider mb-3">Locked Profile Details</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Full Name</label>
                    <div className="px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-text-secondary cursor-not-allowed">
                      {profile.name || '—'}
                    </div>
                  </div>

                  {/* Account Role */}
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Account Role</label>
                    <div className="px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-text-secondary cursor-not-allowed capitalize">
                      {profile.role || '—'}
                    </div>
                  </div>

                  {/* Student specific fields */}
                  {profile.role === 'student' && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Class</label>
                        <div className="px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-text-secondary cursor-not-allowed">
                          {profile.class_name || '—'}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Roll Number</label>
                        <div className="px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-text-secondary cursor-not-allowed">
                          {profile.roll_no || '—'}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Registration Number</label>
                        <div className="px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-text-secondary cursor-not-allowed">
                          {profile.registration_number || '—'}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Aadhar Number</label>
                        <div className="px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-text-secondary cursor-not-allowed">
                          {profile.aadhar_number || '—'}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Teacher specific fields */}
                  {profile.role === 'teacher' && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Teacher ID</label>
                        <div className="px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-text-secondary cursor-not-allowed">
                          {profile.teacher_id || '—'}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Subject Specialty</label>
                        <div className="px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-text-secondary cursor-not-allowed">
                          {profile.subject || '—'}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl font-bold text-sm btn-3d disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving changes...' : 'Save Profile Settings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
