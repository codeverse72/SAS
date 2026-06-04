import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { Save, Plus, Trash2, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';

const ExamBuilder = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [examData, setExamData] = useState({
    title: '',
    subject: '',
    class_id: '',
    duration_minutes: 60
  });

  const [questions, setQuestions] = useState([
    {
      question_text: '',
      question_type: 'multiple_choice',
      options: ['Option 1', 'Option 2', 'Option 3', 'Option 4'],
      correct_answer: 'Option 1',
      points: 1
    }
  ]);

  useEffect(() => {
    fetchFormData();
  }, []);

  const fetchFormData = async () => {
    try {
      const [classRes, subRes] = await Promise.all([
        supabase.from('classes').select('*').order('name'),
        supabase.from('subjects').select('*').order('name')
      ]);

      if (classRes.data && classRes.data.length > 0) {
        setClasses(classRes.data);
        setExamData(prev => ({ ...prev, class_id: `${classRes.data[0].name} - ${classRes.data[0].section}` }));
      }
      
      if (subRes.data && subRes.data.length > 0) {
        setSubjects(subRes.data);
        setExamData(prev => ({ ...prev, subject: subRes.data[0].name }));
      }
    } catch (err) {
      console.error('Error fetching form data', err);
    } finally {
      setDataLoading(false);
    }
  };

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        question_text: '',
        question_type: 'multiple_choice',
        options: ['Option 1', 'Option 2', 'Option 3', 'Option 4'],
        correct_answer: 'Option 1',
        points: 1
      }
    ]);
  };

  const removeQuestion = (index) => {
    if (questions.length === 1) return;
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const updateQuestion = (index, field, value) => {
    const updated = [...questions];
    updated[index][field] = value;
    setQuestions(updated);
  };

  const updateOption = (qIndex, optIndex, value) => {
    const updated = [...questions];
    updated[qIndex].options[optIndex] = value;
    // If the option being edited was the correct answer, update the correct answer too
    if (updated[qIndex].correct_answer === questions[qIndex].options[optIndex]) {
        updated[qIndex].correct_answer = value;
    }
    setQuestions(updated);
  };

  const setCorrectOption = (qIndex, optValue) => {
    const updated = [...questions];
    updated[qIndex].correct_answer = optValue;
    setQuestions(updated);
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: examResponse, error: examError } = await supabase
        .from('exams')
        .insert([{
          ...examData,
          created_by: currentUser.id
        }])
        .select()
        .single();

      if (examError) throw examError;

      const questionsToInsert = questions.map((q, index) => ({
        exam_id: examResponse.id,
        question_text: q.question_text,
        question_type: q.question_type,
        options: q.question_type === 'multiple_choice' ? q.options : null,
        correct_answer: q.question_type === 'multiple_choice' ? q.correct_answer : q.correct_answer.toLowerCase(),
        points: q.points,
        order_index: index
      }));

      const { error: qError } = await supabase
        .from('exam_questions')
        .insert(questionsToInsert);

      if (qError) throw qError;

      alert('Exam created successfully!');
      navigate('/exams');

    } catch (error) {
      console.error('Error saving exam:', error);
      alert('Failed to save exam. Please check all fields.');
    } finally {
      setLoading(false);
    }
  };

  if (dataLoading) return <div className="p-12 max-w-4xl mx-auto"><Skeleton type="card" /></div>;

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Link to="/exams" className="mr-4 p-2 bg-white rounded-full shadow-sm hover:bg-gray-50 transition-colors border border-gray-100">
            <ArrowLeft className="w-5 h-5 text-gray-500" />
          </Link>
          <h1 className="text-2xl font-bold text-text-primary">Create New Exam</h1>
        </div>
        <button
          onClick={handleSaveExam}
          disabled={loading}
          className="flex items-center px-6 py-2 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl btn-3d font-medium disabled:opacity-50"
        >
          {loading ? 'Saving...' : (
            <>
              <Save className="w-4 h-4 mr-2" /> Save Exam
            </>
          )}
        </button>
      </div>

      <div className="card-3d p-6 mb-8 animate-slide-up bg-surface-light border-primary/20 border-2">
        <h2 className="text-lg font-bold text-text-primary mb-4">Exam Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Exam Title</label>
            <input
              type="text"
              required
              value={examData.title}
              onChange={e => setExamData({...examData, title: e.target.value})}
              placeholder="e.g., Mid-Term Physics"
              className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Subject</label>
            <select
              required
              value={examData.subject}
              onChange={e => setExamData({...examData, subject: e.target.value})}
              className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary bg-white"
            >
              {subjects.length === 0 && <option value="">No subjects found</option>}
              {subjects.map(s => (
                <option key={s.id} value={s.name}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Class</label>
            <select
              required
              value={examData.class_id}
              onChange={e => setExamData({...examData, class_id: e.target.value})}
              className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary bg-white"
            >
              {classes.length === 0 && <option value="">No classes found</option>}
              {classes.map(c => (
                <option key={c.id} value={`${c.name} - ${c.section}`}>{c.name} - Section {c.section}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Duration (Minutes)</label>
            <input
              type="number"
              min="1"
              required
              value={examData.duration_minutes}
              onChange={e => setExamData({...examData, duration_minutes: parseInt(e.target.value)})}
              className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-bold text-text-primary">Questions</h2>
        {questions.map((q, qIndex) => (
          <div key={qIndex} className="card-3d p-6 relative animate-slide-up" style={{ animationDelay: `${qIndex * 0.05}s` }}>
            <div className="absolute top-4 right-4 flex space-x-2">
              <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-md">
                Q {qIndex + 1}
              </span>
              <button
                onClick={() => removeQuestion(qIndex)}
                disabled={questions.length === 1}
                className="text-gray-400 hover:text-error disabled:opacity-30 transition-colors"
                title="Remove Question"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-text-secondary mb-1">Question Text</label>
                <textarea
                  rows="2"
                  required
                  value={q.question_text}
                  onChange={e => updateQuestion(qIndex, 'question_text', e.target.value)}
                  placeholder="Enter your question here..."
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary resize-none"
                ></textarea>
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1">Type</label>
                <select
                  value={q.question_type}
                  onChange={e => updateQuestion(qIndex, 'question_type', e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary"
                >
                  <option value="multiple_choice">Multiple Choice</option>
                  <option value="true_false">True / False</option>
                </select>
                
                <label className="block text-sm font-medium text-text-secondary mt-3 mb-1">Points</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={q.points}
                  onChange={e => updateQuestion(qIndex, 'points', parseInt(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            {q.question_type === 'multiple_choice' && (
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <p className="text-sm font-bold text-text-secondary mb-3">Answers (Select the correct one)</p>
                <div className="space-y-3">
                  {q.options.map((opt, optIndex) => (
                    <div key={optIndex} className="flex items-center">
                      <input
                        type="radio"
                        name={`correct_answer_${qIndex}`}
                        checked={q.correct_answer === opt}
                        onChange={() => setCorrectOption(qIndex, opt)}
                        className="w-5 h-5 text-secondary focus:ring-secondary border-gray-300"
                      />
                      <input
                        type="text"
                        required
                        value={opt}
                        onChange={e => updateOption(qIndex, optIndex, e.target.value)}
                        className="ml-3 flex-1 px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-primary text-sm"
                        placeholder={`Option ${optIndex + 1}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {q.question_type === 'true_false' && (
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <p className="text-sm font-bold text-text-secondary mb-3">Correct Answer</p>
                <div className="flex space-x-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name={`tf_${qIndex}`}
                      checked={q.correct_answer === 'true'}
                      onChange={() => updateQuestion(qIndex, 'correct_answer', 'true')}
                      className="w-5 h-5 text-secondary focus:ring-secondary border-gray-300"
                    />
                    <span className="ml-2 font-medium text-text-primary">True</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name={`tf_${qIndex}`}
                      checked={q.correct_answer === 'false'}
                      onChange={() => updateQuestion(qIndex, 'correct_answer', 'false')}
                      className="w-5 h-5 text-secondary focus:ring-secondary border-gray-300"
                    />
                    <span className="ml-2 font-medium text-text-primary">False</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        ))}

        <button
          onClick={addQuestion}
          className="w-full py-4 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 font-bold hover:border-primary hover:text-primary transition-colors flex items-center justify-center bg-white/50"
        >
          <Plus className="w-5 h-5 mr-2" /> Add Another Question
        </button>
      </div>
    </div>
  );
};

export default ExamBuilder;
