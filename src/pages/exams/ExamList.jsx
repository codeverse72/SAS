import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { Link } from 'react-router-dom';
import { BookOpen, Plus, Clock, PlayCircle, FileText, CheckCircle } from 'lucide-react';
import Skeleton from '../../components/Skeleton';

const ExamList = () => {
  const { userRole, currentUser } = useAuth();
  const [exams, setExams] = useState([]);
  const [submissions, setSubmissions] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('exams')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setExams(data || []);

      if (userRole === 'student' && currentUser) {
        // Fetch student's submissions to know which exams are completed
        const { data: subData, error: subError } = await supabase
          .from('exam_submissions')
          .select('exam_id, status, score, total_points')
          .eq('student_id', currentUser.id);
          
        if (subError) throw subError;
        
        const subMap = {};
        subData?.forEach(sub => {
          subMap[sub.exam_id] = sub;
        });
        setSubmissions(subMap);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const isTeacher = userRole === 'admin' || userRole === 'teacher';

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-text-primary flex items-center">
          <BookOpen className="mr-2 h-7 w-7 text-primary" />
          Online Exams
        </h1>
        {isTeacher && (
          <Link 
            to="/exams/new" 
            className="flex items-center px-4 py-2 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl btn-3d font-medium"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Exam
          </Link>
        )}
      </div>

      {loading ? (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => <Skeleton key={i} type="card" />)}
        </div>
      ) : exams.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl shadow-3d border border-gray-100 animate-slide-up">
          <FileText className="mx-auto h-16 w-16 text-gray-300 mb-4" />
          <h3 className="text-xl font-bold text-text-primary">No Exams Found</h3>
          <p className="mt-2 text-text-secondary">
            {isTeacher ? 'Create your first exam to get started.' : 'You have no upcoming exams.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {exams.map((exam, index) => {
            const submission = submissions[exam.id];
            const isCompleted = submission?.status === 'completed';

            return (
              <div 
                key={exam.id} 
                className="card-3d p-6 relative overflow-hidden animate-slide-up border-l-4 border-l-primary"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <div className="mb-4">
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg font-bold text-text-primary">{exam.title}</h3>
                    {isCompleted && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-success/10 text-success uppercase tracking-wider">
                        <CheckCircle className="w-3 h-3 mr-1" /> Completed
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-text-secondary mt-1">{exam.subject} • Class {exam.class_id}</p>
                </div>
                
                <div className="flex items-center text-sm text-text-secondary mb-6">
                  <Clock className="w-4 h-4 mr-1 text-gray-400" />
                  {exam.duration_minutes} minutes
                </div>
                
                {isTeacher ? (
                  <div className="flex space-x-3">
                    <Link
                      to={`/exams/${exam.id}/results`}
                      className="flex-1 flex items-center justify-center py-2 px-4 border border-gray-200 rounded-xl shadow-sm text-sm font-medium text-text-primary bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
                    >
                      View Submissions
                    </Link>
                  </div>
                ) : (
                  <div className="mt-auto">
                    {isCompleted ? (
                      <div className="bg-surface-light rounded-xl p-4 text-center border border-gray-100 shadow-inner-soft">
                        <p className="text-sm font-medium text-text-secondary mb-1">Your Score</p>
                        <p className="text-2xl font-bold text-primary">
                          {submission.score} <span className="text-sm text-gray-400">/ {submission.total_points}</span>
                        </p>
                      </div>
                    ) : (
                      <Link
                        to={`/exams/${exam.id}/take`}
                        className="w-full flex items-center justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-gradient-to-r from-secondary to-secondary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary btn-3d"
                      >
                        <PlayCircle className="w-4 h-4 mr-2" />
                        Start Exam
                      </Link>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ExamList;
