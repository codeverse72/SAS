import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { Settings, Save, AlertCircle, CheckCircle } from 'lucide-react';
import Skeleton from '../../components/Skeleton';

const AdminSettings = () => {
  const [settings, setSettings] = useState({
    school_name: '',
    academic_year: '',
    term: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null); // 'success' | 'error' | null

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('system_settings').select('*');
      if (error) throw error;
      
      const settingsObj = {};
      data.forEach(item => {
        settingsObj[item.setting_key] = item.setting_value;
      });
      
      setSettings(prev => ({ ...prev, ...settingsObj }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveStatus(null);
    
    try {
      // Upsert each setting
      const updates = Object.keys(settings).map(key => ({
        setting_key: key,
        setting_value: settings[key],
        updated_at: new Date().toISOString()
      }));

      const { error } = await supabase.from('system_settings').upsert(updates, { onConflict: 'setting_key' });
      
      if (error) throw error;
      
      setSaveStatus('success');
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err) {
      console.error(err);
      setSaveStatus('error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto animate-fade-in">
      <div className="mb-8 flex items-center">
        <div className="p-3 bg-primary/10 rounded-xl mr-4 border border-primary/20">
          <Settings className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">System Settings</h1>
          <p className="text-text-secondary">Manage global application configurations.</p>
        </div>
      </div>

      <div className="card-3d p-6 md:p-8 animate-slide-up">
        {loading ? (
          <div className="space-y-6">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            
            {saveStatus === 'success' && (
              <div className="bg-success/10 border border-success/20 text-success px-4 py-3 rounded-xl flex items-center animate-fade-in">
                <CheckCircle className="w-5 h-5 mr-2" /> Settings saved successfully!
              </div>
            )}
            {saveStatus === 'error' && (
              <div className="bg-error/10 border border-error/20 text-error px-4 py-3 rounded-xl flex items-center animate-fade-in">
                <AlertCircle className="w-5 h-5 mr-2" /> Failed to save settings. Please try again.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-text-secondary mb-2">School Name</label>
                <input
                  type="text"
                  required
                  value={settings.school_name || ''}
                  onChange={e => setSettings({...settings, school_name: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary shadow-sm"
                />
                <p className="text-xs text-gray-400 mt-1">This appears on the login screen and header.</p>
              </div>

              <div>
                <label className="block text-sm font-bold text-text-secondary mb-2">Current Academic Year</label>
                <input
                  type="text"
                  required
                  value={settings.academic_year || ''}
                  onChange={e => setSettings({...settings, academic_year: e.target.value})}
                  placeholder="e.g., 2026-2027"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary shadow-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-text-secondary mb-2">Current Term</label>
                <select
                  required
                  value={settings.term || ''}
                  onChange={e => setSettings({...settings, term: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary shadow-sm bg-white"
                >
                  <option value="Term 1">Term 1</option>
                  <option value="Term 2">Term 2</option>
                  <option value="Term 3">Term 3</option>
                  <option value="Semester 1">Semester 1</option>
                  <option value="Semester 2">Semester 2</option>
                </select>
              </div>
            </div>

            <div className="pt-6 border-t border-gray-100 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center px-8 py-3 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl btn-3d font-bold disabled:opacity-50"
              >
                {saving ? 'Saving...' : (
                  <>
                    <Save className="w-5 h-5 mr-2" /> Save Configuration
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AdminSettings;
