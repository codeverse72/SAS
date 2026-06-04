import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { Save, Award, Users } from 'lucide-react';
import Skeleton from '../../components/Skeleton';

const MarksEntry = () => {
  const [classId, setClassId] = useState('');
  const [examId, setExamId] = useState('Midterm 2024');
  const [subject, setSubject] = useState('');
  const [totalMarks, setTotalMarks] = useState(100);
  
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [marksData, setMarksData] = useState({});
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const { currentUser } = useAuth();

  useEffect(() => {
    fetchFormData();
  }, []);

  useEffect(() => {
    if (classId && subject && examId) {
      fetchStudentsAndMarks();
    }
  }, [classId, examId, subject]);

  const fetchFormData = async () => {
    try {
      const [classRes, subRes] = await Promise.all([
        supabase.from('classes').select('*').order('name'),
        supabase.from('subjects').select('*').order('name')
      ]);

      if (classRes.data && classRes.data.length > 0) {
        setClasses(classRes.data);
        setClassId(`${classRes.data[0].name} - ${classRes.data[0].section}`);
      }
      
      if (subRes.data && subRes.data.length > 0) {
        setSubjects(subRes.data);
        setSubject(subRes.data[0].name);
      }
    } catch (err) {
      console.error('Error fetching form data', err);
    }
  };

  const fetchStudentsAndMarks = async () => {
    setFetching(true);
    setSuccess(false);
    setError(null);
    try {
      // 1. Fetch real students
      const { data: studentsData, error: studentsError } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'student');

      if (studentsError) throw studentsError;

      const fetchedStudents = studentsData || [];
      setStudents(fetchedStudents);

      if (fetchedStudents.length === 0) {
        setFetching(false);
        return;
      }

      // 2. Fetch existing marks
      const studentIds = fetchedStudents.map(s => s.id);
      
      const { data: marksDataFetch, error: marksError } = await supabase
        .from('results')
        .select('*')
        .eq('exam_id', examId)
        .eq('subject', subject)
        .in('student_id', studentIds);

      if (marksError) throw marksError;

      // 3. Map it
      const marksMap = {};
      if (marksDataFetch) {
        marksDataFetch.forEach(record => {
          marksMap[record.student_id] = record.marks;
          if (record.total_marks) setTotalMarks(record.total_marks);
        });
      }

      setMarksData(marksMap);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch data.');
    } finally {
      setFetching(false);
    }
  };

  const handleMarkChange = (studentId, value) => {
    setMarksData(prev => ({
      ...prev,
      [studentId]: value
    }));
  };

  const calculateGrade = (marks, total) => {
    if (!marks || isNaN(marks)) return '';
    const percentage = (marks / total) * 100;
    if (percentage >= 90) return 'A+';
    if (percentage >= 80) return 'A';
    if (percentage >= 70) return 'B';
    if (percentage >= 60) return 'C';
    if (percentage >= 50) return 'D';
    return 'F';
  };

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const entries = Object.entries(marksData).filter(([_, marks]) => marks !== '' && marks !== undefined);
      
      if (entries.length === 0) {
        setLoading(false);
        return;
      }

      const recordsToUpsert = entries.map(([studentId, marks]) => ({
        student_id: studentId,
        exam_id: examId,
        subject: subject,
        marks: parseInt(marks),
        total_marks: parseInt(totalMarks),
        grade: calculateGrade(parseInt(marks), parseInt(totalMarks)),
        entered_by: currentUser.id,
      }));

      const studentIds = entries.map(([id]) => id);
      const { data: existingData } = await supabase
        .from('results')
        .select('id, student_id')
        .eq('exam_id', examId)
        .eq('subject', subject)
        .in('student_id', studentIds);

      const existingMap = {};
      if (existingData) {
        existingData.forEach(r => { existingMap[r.student_id] = r.id; });
      }

      const finalRecords = recordsToUpsert.map(r => {
        if (existingMap[r.student_id]) {
          return { ...r, id: existingMap[r.student_id] };
        }
        return r;
      });

      const { error: upsertError } = await supabase
        .from('results')
        .upsert(finalRecords);

      if (upsertError) throw upsertError;

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      setError('Failed to save marks. Check console.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
        <h1 className="text-2xl font-bold text-text-primary flex items-center">
          <Award className="mr-2 h-7 w-7 text-primary" />
          Enter Marks
        </h1>
        
        <button 
          onClick={handleSave}
          disabled={loading || fetching || students.length === 0}
          className="w-full sm:w-auto flex items-center justify-center px-6 py-2 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl btn-3d font-medium disabled:opacity-50"
        >
          <Save className="h-4 w-4 mr-2" />
          {loading ? 'Saving...' : 'Save All'}
        </button>
      </div>

      <div className="card-3d p-4 mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4 animate-slide-up">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Class</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full px-4 py-2 border border-gray-200 rounded-xl bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary sm:text-sm"
          >
            {classes.length === 0 && <option value="">No classes found</option>}
            {classes.map(c => (
              <option key={c.id} value={`${c.name} - ${c.section}`}>{c.name} - Section {c.section}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Exam</label>
          <input
            type="text"
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            className="w-full px-4 py-2 border border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-primary sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Subject</label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-4 py-2 border border-gray-200 rounded-xl bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary sm:text-sm"
          >
            {subjects.length === 0 && <option value="">No subjects found</option>}
            {subjects.map(s => (
              <option key={s.id} value={s.name}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Total Marks</label>
          <input
            type="number"
            value={totalMarks}
            onChange={(e) => setTotalMarks(e.target.value)}
            className="w-full px-4 py-2 border border-gray-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-primary sm:text-sm"
          />
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-error/10 border border-error/20 text-error px-4 py-3 rounded-xl animate-fade-in">
          {error}
        </div>
      )}
      
      {success && (
        <div className="mb-6 bg-success/10 border border-success/20 text-success px-4 py-3 rounded-xl animate-fade-in flex items-center">
          Marks saved successfully!
        </div>
      )}

      <div className="card-3d overflow-hidden animate-slide-up" style={{ animationDelay: '0.1s' }}>
        {fetching ? (
          <div className="p-6 space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center text-text-secondary">
            No students found to enter marks for.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">
                    Student Name
                  </th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-text-secondary uppercase tracking-wider">
                    Marks Obtained
                  </th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-text-secondary uppercase tracking-wider">
                    Calculated Grade
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {students.map((student) => {
                  const marks = marksData[student.id] || '';
                  const grade = calculateGrade(parseInt(marks), parseInt(totalMarks));
                  
                  return (
                    <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-8 w-8 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold border border-primary/20">
                            {student.name ? student.name.charAt(0).toUpperCase() : student.email.charAt(0).toUpperCase()}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-bold text-text-primary">{student.name || 'Unknown'}</div>
                            <div className="text-xs text-text-secondary">{student.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <input
                          type="number"
                          min="0"
                          max={totalMarks}
                          value={marks}
                          onChange={(e) => handleMarkChange(student.id, e.target.value)}
                          className="w-24 text-center px-3 py-1.5 border border-gray-200 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary sm:text-sm"
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        {grade ? (
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold uppercase ${
                            grade === 'F' ? 'bg-error/10 text-error border border-error/20' : 'bg-success/10 text-success border border-success/20'
                          }`}>
                            {grade}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default MarksEntry;
