import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { ArrowLeft, Award, Users, CheckCircle, XCircle } from 'lucide-react';

const ExamResults = () => {
  const { id } = useParams();
  const { userRole } = useAuth();
  const [exam, setExam] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResults();
  }, [id]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const { data: examData, error: examError } = await supabase
        .from('exams')
        .select('*')
        .eq('id', id)
        .single();
        
      if (examError) throw examError;
      setExam(examData);

      // In a real app we'd join with the users table.
      // We simulate joining by fetching users separately.
      const { data: subData, error: subError } = await supabase
        .from('exam_submissions')
        .select('*')
        .eq('exam_id', id)
        .order('score', { ascending: false });

      if (subError) throw subError;

      const { data: userData } = await supabase.from('users').select('id, name');
      
      const enrichedSubs = subData.map(sub => {
        const student = userData?.find(u => u.id === sub.student_id);
        return {
          ...sub,
          student_name: student ? student.name : 'Unknown Student'
        };
      });

      setSubmissions(enrichedSubs);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-12 text-center">Loading results...</div>;
  if (!exam) return <div className="p-12 text-center text-error">Exam not found.</div>;

  const getPercentage = (score, total) => {
    if (!total || total === 0) return 0;
    return Math.round((score / total) * 100);
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-center mb-8">
        <Link to="/exams" className="mr-4 p-2 bg-white rounded-full shadow-sm hover:bg-gray-50 transition-colors border border-gray-100">
          <ArrowLeft className="w-5 h-5 text-gray-500" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">{exam.title} - Results</h1>
          <p className="text-sm text-text-secondary">{exam.subject} • Class {exam.class_id}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card-3d p-6 border-l-4 border-l-primary">
          <h3 className="text-sm font-bold text-text-secondary uppercase">Total Submissions</h3>
          <p className="text-3xl font-bold text-primary mt-2 flex items-center">
            <Users className="w-6 h-6 mr-2 opacity-50" />
            {submissions.filter(s => s.status === 'completed').length}
          </p>
        </div>
        <div className="card-3d p-6 border-l-4 border-l-success">
          <h3 className="text-sm font-bold text-text-secondary uppercase">Average Score</h3>
          <p className="text-3xl font-bold text-success mt-2 flex items-center">
            <Award className="w-6 h-6 mr-2 opacity-50" />
            {submissions.length > 0 && submissions[0].total_points > 0 ? (
              `${Math.round(submissions.reduce((acc, s) => acc + s.score, 0) / submissions.length)} / ${submissions[0].total_points}`
            ) : '0 / 0'}
          </p>
        </div>
      </div>

      <div className="card-3d overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-100">
          <h3 className="font-bold text-text-primary">Student Performance</h3>
        </div>
        
        {submissions.length === 0 ? (
          <div className="p-12 text-center text-text-secondary">
            No submissions yet for this exam.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">Rank</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">Score</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">Percentage</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-text-secondary uppercase tracking-wider">Submitted At</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {submissions.map((sub, index) => {
                  const percentage = getPercentage(sub.score, sub.total_points);
                  return (
                    <tr key={sub.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-400">
                        #{index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-text-primary">
                        {sub.student_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-primary">
                        {sub.score} / {sub.total_points}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <span className={`text-sm font-bold mr-2 ${percentage >= 75 ? 'text-success' : percentage >= 50 ? 'text-warning' : 'text-error'}`}>
                            {percentage}%
                          </span>
                          <div className="w-24 bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${percentage >= 75 ? 'bg-success' : percentage >= 50 ? 'bg-warning' : 'bg-error'}`} 
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {sub.status === 'completed' ? (
                          <span className="inline-flex items-center text-success text-xs font-bold bg-success/10 px-2 py-1 rounded-md">
                            <CheckCircle className="w-3 h-3 mr-1" /> Completed
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-warning text-xs font-bold bg-warning/10 px-2 py-1 rounded-md">
                            In Progress
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-text-secondary">
                        {sub.submitted_at ? new Date(sub.submitted_at).toLocaleString() : '-'}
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

export default ExamResults;
