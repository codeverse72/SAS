import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { Clock, AlertCircle, CheckCircle } from 'lucide-react';

const ExamTaker = () => {
  const { id } = useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    fetchExamData();
  }, [id]);

  useEffect(() => {
    if (!exam || timeLeft <= 0) return;

    const timerId = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerId);
          handleAutoSubmit(); // Time's up!
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [exam, timeLeft]);

  const fetchExamData = async () => {
    try {
      // 1. Check if already submitted
      const { data: subData } = await supabase
        .from('exam_submissions')
        .select('*')
        .eq('exam_id', id)
        .eq('student_id', currentUser.id)
        .single();

      if (subData && subData.status === 'completed') {
        alert('You have already completed this exam.');
        navigate('/exams');
        return;
      }

      // 2. Fetch Exam Info
      const { data: examData, error: examError } = await supabase
        .from('exams')
        .select('*')
        .eq('id', id)
        .single();

      if (examError) throw examError;
      setExam(examData);
      setTimeLeft(examData.duration_minutes * 60);

      // 3. Fetch Questions (Do not fetch correct_answer securely here! Though with RLS it might be exposed if not careful. For this phase, we fetch it and grade on client side for simplicity, but in prod this MUST be graded backend via Edge Function).
      const { data: qData, error: qError } = await supabase
        .from('exam_questions')
        .select('id, question_text, question_type, options, points, order_index, correct_answer')
        .eq('exam_id', id)
        .order('order_index', { ascending: true });

      if (qError) throw qError;
      setQuestions(qData || []);

      // 4. Create an 'in_progress' submission if not exists
      if (!subData) {
        await supabase.from('exam_submissions').insert([{
          exam_id: id,
          student_id: currentUser.id,
          status: 'in_progress'
        }]);
      }

    } catch (err) {
      console.error(err);
      alert('Error loading exam.');
    } finally {
      setLoading(false);
    }
  };

  const handleAutoSubmit = async () => {
    alert("Time's up! Submitting your answers automatically.");
    await submitExam();
  };

  const handleSubmitClick = async () => {
    if (window.confirm('Are you sure you want to submit? You cannot change answers after submitting.')) {
      await submitExam();
    }
  };

  const submitExam = async () => {
    setSubmitting(true);
    try {
      let totalScore = 0;
      let maxPoints = 0;

      const answersToInsert = questions.map(q => {
        const studentAns = answers[q.id] || '';
        const isCorrect = q.question_type === 'multiple_choice' 
            ? studentAns === q.correct_answer 
            : studentAns === q.correct_answer; // true/false
        
        const earned = isCorrect ? q.points : 0;
        totalScore += earned;
        maxPoints += q.points;

        return {
          question_id: q.id,
          student_answer: studentAns,
          is_correct: isCorrect,
          points_awarded: earned
        };
      });

      // Fetch submission ID
      const { data: subData } = await supabase
        .from('exam_submissions')
        .select('id')
        .eq('exam_id', id)
        .eq('student_id', currentUser.id)
        .single();

      if (!subData) throw new Error("Submission record not found.");

      // Insert answers
      const answersWithSubId = answersToInsert.map(a => ({ ...a, submission_id: subData.id }));
      await supabase.from('exam_answers').insert(answersWithSubId);

      // Update submission status
      await supabase
        .from('exam_submissions')
        .update({
          score: totalScore,
          total_points: maxPoints,
          status: 'completed',
          submitted_at: new Date().toISOString()
        })
        .eq('id', subData.id);

      navigate('/exams');

    } catch (err) {
      console.error(err);
      alert('Failed to submit exam.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) return <div className="p-12 text-center">Loading Exam...</div>;
  if (!exam) return <div className="p-12 text-center text-error">Exam not found.</div>;

  return (
    <div className="bg-gray-50 min-h-screen pb-20">
      {/* Sticky Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-text-primary">{exam.title}</h1>
            <p className="text-sm text-text-secondary">{exam.subject}</p>
          </div>
          <div className={`flex items-center px-4 py-2 rounded-xl font-bold text-lg ${timeLeft < 300 ? 'bg-error/10 text-error animate-pulse' : 'bg-primary/10 text-primary'}`}>
            <Clock className="w-5 h-5 mr-2" />
            {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 sm:p-6 mt-4 space-y-6">
        {questions.map((q, index) => (
          <div key={q.id} className="card-3d p-6 animate-slide-up" style={{ animationDelay: `${index * 0.05}s` }}>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-text-primary">
                <span className="text-primary mr-2">{index + 1}.</span> 
                {q.question_text}
              </h3>
              <span className="text-sm font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-md">
                {q.points} pt{q.points > 1 ? 's' : ''}
              </span>
            </div>

            {q.question_type === 'multiple_choice' && q.options && (
              <div className="space-y-3 mt-4">
                {(typeof q.options === 'string' ? JSON.parse(q.options) : q.options).map((opt, oIndex) => (
                  <label 
                    key={oIndex} 
                    className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${
                      answers[q.id] === opt 
                        ? 'border-secondary bg-secondary/5 ring-1 ring-secondary' 
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q_${q.id}`}
                      value={opt}
                      checked={answers[q.id] === opt}
                      onChange={() => setAnswers({ ...answers, [q.id]: opt })}
                      className="w-5 h-5 text-secondary focus:ring-secondary border-gray-300"
                    />
                    <span className="ml-3 text-text-primary">{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {q.question_type === 'true_false' && (
              <div className="flex space-x-4 mt-4">
                {['true', 'false'].map(val => (
                  <label 
                    key={val} 
                    className={`flex-1 flex items-center justify-center p-4 border rounded-xl cursor-pointer transition-all ${
                      answers[q.id] === val 
                        ? 'border-secondary bg-secondary/5 ring-1 ring-secondary' 
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q_${q.id}`}
                      value={val}
                      checked={answers[q.id] === val}
                      onChange={() => setAnswers({ ...answers, [q.id]: val })}
                      className="hidden"
                    />
                    <span className="font-bold text-text-primary capitalize">{val}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="flex justify-end pt-6">
          <button
            onClick={handleSubmitClick}
            disabled={submitting}
            className="flex items-center px-8 py-4 bg-gradient-to-r from-success to-green-600 text-white rounded-xl btn-3d font-bold text-lg disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : (
              <>
                <CheckCircle className="w-6 h-6 mr-2" />
                Submit Final Answers
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExamTaker;
