import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { BookOpen, Users, Plus, Trash2, GraduationCap, UserCheck, School } from 'lucide-react';
import Skeleton from '../../components/Skeleton';

// Color palette for class cards
const CLASS_COLORS = [
  { bg: 'bg-gradient-to-br from-violet-500 to-purple-600', light: 'bg-violet-50 border-violet-200', text: 'text-violet-700' },
  { bg: 'bg-gradient-to-br from-blue-500 to-indigo-600', light: 'bg-blue-50 border-blue-200', text: 'text-blue-700' },
  { bg: 'bg-gradient-to-br from-cyan-500 to-teal-600', light: 'bg-cyan-50 border-cyan-200', text: 'text-cyan-700' },
  { bg: 'bg-gradient-to-br from-emerald-500 to-green-600', light: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700' },
  { bg: 'bg-gradient-to-br from-lime-500 to-green-500', light: 'bg-lime-50 border-lime-200', text: 'text-lime-700' },
  { bg: 'bg-gradient-to-br from-amber-500 to-orange-500', light: 'bg-amber-50 border-amber-200', text: 'text-amber-700' },
  { bg: 'bg-gradient-to-br from-orange-500 to-red-500', light: 'bg-orange-50 border-orange-200', text: 'text-orange-700' },
  { bg: 'bg-gradient-to-br from-rose-500 to-pink-600', light: 'bg-rose-50 border-rose-200', text: 'text-rose-700' },
  { bg: 'bg-gradient-to-br from-pink-500 to-fuchsia-600', light: 'bg-pink-50 border-pink-200', text: 'text-pink-700' },
  { bg: 'bg-gradient-to-br from-indigo-500 to-violet-600', light: 'bg-indigo-50 border-indigo-200', text: 'text-indigo-700' },
  { bg: 'bg-gradient-to-br from-teal-500 to-cyan-600', light: 'bg-teal-50 border-teal-200', text: 'text-teal-700' },
  { bg: 'bg-gradient-to-br from-sky-500 to-blue-600', light: 'bg-sky-50 border-sky-200', text: 'text-sky-700' },
];

const AcademicConfig = () => {
  const [activeTab, setActiveTab] = useState('classes');

  // Classes State
  const [classes, setClasses] = useState([]);
  const [classLoading, setClassLoading] = useState(true);
  const [teachers, setTeachers] = useState([]);
  const [studentCounts, setStudentCounts] = useState({});
  const [assigningClass, setAssigningClass] = useState(null);

  // Subjects State
  const [subjects, setSubjects] = useState([]);
  const [subjectLoading, setSubjectLoading] = useState(true);
  const [newSubject, setNewSubject] = useState({ name: '', code: '' });

  useEffect(() => {
    fetchClasses();
    fetchSubjects();
    fetchTeachers();
  }, []);

  const fetchClasses = async () => {
    setClassLoading(true);
    try {
      const { data, error } = await supabase.from('classes').select('*').order('name');
      if (error) throw error;
      setClasses(data || []);

      // Fetch student counts per class
      const { data: users } = await supabase
        .from('users')
        .select('class_id')
        .eq('role', 'student');

      if (users) {
        const counts = {};
        users.forEach(u => {
          if (u.class_id) counts[u.class_id] = (counts[u.class_id] || 0) + 1;
        });
        setStudentCounts(counts);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setClassLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const { data } = await supabase
        .from('users')
        .select('id, name, email')
        .eq('role', 'teacher')
        .order('name');
      setTeachers(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSubjects = async () => {
    setSubjectLoading(true);
    try {
      const { data, error } = await supabase.from('subjects').select('*').order('name');
      if (error) throw error;
      setSubjects(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setSubjectLoading(false);
    }
  };

  const assignFormTeacher = async (classId, teacherId) => {
    if (teacherId) {
      // Check if this teacher is already assigned to another class
      const alreadyAssigned = classes.find(c => String(c.form_teacher_id) === String(teacherId) && c.id !== classId);
      if (alreadyAssigned) {
        alert(`Error: This teacher is already assigned as a form teacher for Class ${alreadyAssigned.name}-${alreadyAssigned.section}. A teacher can only be assigned to one class.`);
        return;
      }
    }
    try {
      const { error } = await supabase
        .from('classes')
        .update({ form_teacher_id: teacherId || null })
        .eq('id', classId);
      if (error) throw error;
      setAssigningClass(null);
      fetchClasses();
    } catch (err) {
      alert('Error assigning form teacher: ' + err.message);
    }
  };

  const getTeacherName = (teacherId) => {
    if (!teacherId) return null;
    const t = teachers.find(t => String(t.id) === String(teacherId));
    return t ? t.name : null;
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('subjects').insert([newSubject]);
      if (error) throw error;
      setNewSubject({ name: '', code: '' });
      fetchSubjects();
    } catch (err) {
      alert('Error adding subject. Ensure code is unique.');
    }
  };

  const handleDeleteSubject = async (id) => {
    if (!window.confirm('Are you sure you want to delete this subject?')) return;
    try {
      const { error } = await supabase.from('subjects').delete().eq('id', id);
      if (error) throw error;
      fetchSubjects();
    } catch (err) {
      alert('Error deleting subject.');
    }
  };

  // Sort classes in the logical order
  const CLASS_ORDER = ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
  const sortedClasses = [...classes].sort((a, b) => {
    const ai = CLASS_ORDER.indexOf(a.name);
    const bi = CLASS_ORDER.indexOf(b.name);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary mb-2">Academic Configuration</h1>
        <p className="text-text-secondary">Manage classes, form teachers, and subjects.</p>
      </div>

      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab('classes')}
          className={`pb-4 px-6 font-bold text-sm transition-all relative ${
            activeTab === 'classes' ? 'text-primary' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <div className="flex items-center">
            <School className="w-4 h-4 mr-2" /> Classes
          </div>
          {activeTab === 'classes' && (
            <div className="absolute bottom-0 left-0 w-full h-1 bg-primary rounded-t-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('subjects')}
          className={`pb-4 px-6 font-bold text-sm transition-all relative ${
            activeTab === 'subjects' ? 'text-primary' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <div className="flex items-center">
            <BookOpen className="w-4 h-4 mr-2" /> Subjects
          </div>
          {activeTab === 'subjects' && (
            <div className="absolute bottom-0 left-0 w-full h-1 bg-primary rounded-t-full" />
          )}
        </button>
      </div>

      {/* ========== CLASSES TAB ========== */}
      {activeTab === 'classes' && (
        <div className="animate-slide-up">
          {classLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[...Array(12)].map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-2xl" />)}
            </div>
          ) : sortedClasses.length === 0 ? (
            <div className="card-3d p-12 text-center text-text-secondary">
              <School className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="font-medium">No classes found. Please run the seed script.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {sortedClasses.map((c, i) => {
                const color = CLASS_COLORS[i % CLASS_COLORS.length];
                const teacherName = getTeacherName(c.form_teacher_id);
                const count = studentCounts[c.id] || 0;

                return (
                  <div key={c.id}
                    className="group relative rounded-2xl overflow-hidden border border-gray-100 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 bg-white"
                  >
                    {/* Top gradient band */}
                    <div className={`${color.bg} h-20 flex items-center justify-center relative`}>
                      <span className="text-white text-3xl font-extrabold tracking-tight drop-shadow-md">
                        {c.name}
                      </span>
                      <div className="absolute top-2 right-2 bg-white/20 backdrop-blur rounded-lg px-2 py-0.5 text-[10px] text-white font-bold">
                        Sec {c.section}
                      </div>
                    </div>

                    {/* Body */}
                    <div className="p-4">
                      {/* Stats */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1.5 text-sm">
                          <Users className="h-4 w-4 text-gray-400" />
                          <span className="font-bold text-text-primary">{count}</span>
                          <span className="text-text-secondary text-xs">/ {c.capacity}</span>
                        </div>
                        <div className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${color.light} ${color.text}`}>
                          {count >= c.capacity ? 'Full' : 'Open'}
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mb-3">
                        <div
                          className={`h-full rounded-full ${color.bg} transition-all duration-500`}
                          style={{ width: `${Math.min((count / c.capacity) * 100, 100)}%` }}
                        />
                      </div>

                      {/* Form Teacher */}
                      {assigningClass === c.id ? (
                        <div className="space-y-2">
                          <select
                            className="w-full text-xs px-2 py-1.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
                            defaultValue={c.form_teacher_id || ''}
                            onChange={e => assignFormTeacher(c.id, e.target.value)}
                          >
                            <option value="">-- No Form Teacher --</option>
                            {teachers.map(t => {
                              const alreadyAssigned = classes.some(cls => String(cls.form_teacher_id) === String(t.id) && cls.id !== c.id);
                              return (
                                <option key={t.id} value={t.id} disabled={alreadyAssigned}>
                                  {t.name} {alreadyAssigned ? ' (Already Assigned)' : ''}
                                </option>
                              );
                            })}
                          </select>
                          <button onClick={() => setAssigningClass(null)} className="text-[10px] text-text-secondary hover:text-text-primary">
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setAssigningClass(c.id)}
                          className={`w-full flex items-center gap-2 text-xs px-3 py-2 rounded-lg transition-colors ${
                            teacherName
                              ? 'bg-success/10 text-success border border-success/20 hover:bg-success/20'
                              : 'bg-gray-50 text-text-secondary border border-gray-100 hover:bg-gray-100'
                          }`}
                        >
                          <UserCheck className="h-3.5 w-3.5 flex-shrink-0" />
                          <span className="truncate font-medium">{teacherName || 'Assign Form Teacher'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========== SUBJECTS TAB ========== */}
      {activeTab === 'subjects' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-slide-up">
          <div className="lg:col-span-1">
            <div className="card-3d p-6 bg-surface-light border-secondary/20 border-2">
              <h2 className="text-lg font-bold text-text-primary mb-4">Add New Subject</h2>
              <form onSubmit={handleAddSubject} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Subject Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Mathematics"
                    value={newSubject.name}
                    onChange={e => setNewSubject({...newSubject, name: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-secondary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Subject Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., MAT101"
                    value={newSubject.code}
                    onChange={e => setNewSubject({...newSubject, code: e.target.value.toUpperCase()})}
                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-secondary uppercase"
                  />
                </div>
                <button type="submit" className="w-full py-2 bg-gradient-to-r from-secondary to-secondary-dark text-white rounded-xl btn-3d font-medium mt-2 flex justify-center items-center">
                  <Plus className="w-4 h-4 mr-2" /> Add Subject
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="card-3d overflow-hidden">
              <div className="p-4 bg-gray-50 border-b border-gray-100">
                <h3 className="font-bold text-text-primary">Current Subjects</h3>
              </div>
              {subjectLoading ? (
                <div className="p-6 space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : subjects.length === 0 ? (
                <div className="p-8 text-center text-gray-500">No subjects configured.</div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {subjects.map(s => (
                    <li key={s.id} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors">
                      <div className="flex items-center">
                        <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center mr-4 border border-secondary/20">
                          <BookOpen className="w-6 h-6 text-secondary" />
                        </div>
                        <div>
                          <h4 className="font-bold text-text-primary">{s.name}</h4>
                          <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-md mt-1 inline-block">
                            {s.code}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteSubject(s.id)}
                        className="p-2 text-gray-400 hover:text-error hover:bg-error/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicConfig;
