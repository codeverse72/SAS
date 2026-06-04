import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useNavigate } from 'react-router-dom';
import { Calendar, Save, ArrowLeft, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const TimetableEditor = () => {
  const [classId, setClassId] = useState('');
  const [classes, setClasses] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const maxPeriods = 6;

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (classId) {
      fetchTimetable();
    }
  }, [classId]);

  const fetchClasses = async () => {
    try {
      const { data, error } = await supabase.from('classes').select('*').order('name');
      if (error) throw error;
      setClasses(data || []);
      if (data && data.length > 0) {
        setClassId(String(data[0].id));
      }
    } catch (err) {
      console.error('Error fetching classes:', err);
    }
  };

  const fetchTimetable = async () => {
    setFetching(true);
    setSuccess(false);
    try {
      const { data, error } = await supabase
        .from('timetable')
        .select('*')
        .eq('class_id', classId);
        
      if (error) throw error;
      
      // Initialize empty grid if no data
      const currentData = data || [];
      const initializedGrid = [];
      
      for (const day of daysOfWeek) {
        for (let p = 1; p <= maxPeriods; p++) {
          const existing = currentData.find(t => t.day_of_week === day && t.period_number === p);
          if (existing) {
            initializedGrid.push(existing);
          } else {
            initializedGrid.push({
              id: `temp-${day}-${p}`,
              class_id: classId,
              day_of_week: day,
              period_number: p,
              subject: '',
              teacher_name: '',
              time_range: '',
              isNew: true
            });
          }
        }
      }
      
      setTimetable(initializedGrid);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch timetable.');
    } finally {
      setFetching(false);
    }
  };

  const handleCellChange = (day, period, field, value) => {
    setTimetable(prev => prev.map(cell => {
      if (cell.day_of_week === day && cell.period_number === period) {
        return { ...cell, [field]: value };
      }
      return cell;
    }));
  };

  const clearCell = (day, period) => {
    setTimetable(prev => prev.map(cell => {
      if (cell.day_of_week === day && cell.period_number === period) {
        return {
          ...cell,
          subject: '',
          teacher_name: '',
          time_range: ''
        };
      }
      return cell;
    }));
  };

  const handleSave = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      // Filter out cells that have no subject/teacher
      const validCells = timetable.filter(c => c.subject.trim() !== '' && c.teacher_name.trim() !== '');
      
      // Separate into inserts and updates
      const toInsert = validCells.filter(c => c.isNew).map(c => ({
        class_id: classId,
        day_of_week: c.day_of_week,
        period_number: c.period_number,
        subject: c.subject,
        teacher_name: c.teacher_name,
        time_range: c.time_range || '00:00 - 00:00'
      }));

      const toUpdate = validCells.filter(c => !c.isNew);

      // Find cells that were cleared (had data, now empty)
      const emptyCells = timetable.filter(c => !c.isNew && c.subject.trim() === '' && c.teacher_name.trim() === '');
      const toDeleteIds = emptyCells.map(c => c.id);

      // Execute operations
      if (toDeleteIds.length > 0) {
        await supabase.from('timetable').delete().in('id', toDeleteIds);
      }

      if (toInsert.length > 0) {
        await supabase.from('timetable').insert(toInsert);
      }

      for (const update of toUpdate) {
        await supabase.from('timetable').update({
          subject: update.subject,
          teacher_name: update.teacher_name,
          time_range: update.time_range
        }).eq('id', update.id);
      }

      setSuccess(true);
      fetchTimetable(); // Refresh to get real IDs for new inserts
      
      setTimeout(() => {
        navigate('/timetable');
      }, 1500);

    } catch (err) {
      console.error(err);
      setError('Failed to save timetable.');
    } finally {
      setLoading(false);
    }
  };

  const getCellData = (day, period) => {
    return timetable.find(t => t.day_of_week === day && t.period_number === period) || {};
  };

  return (
    <div className="p-4 sm:p-6 max-w-[100vw] overflow-hidden">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
        <div className="flex items-center">
          <Link to="/timetable" className="mr-4 text-gray-500 hover:text-gray-700">
            <ArrowLeft className="h-6 w-6" />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Calendar className="mr-2 h-6 w-6 text-primary" />
            Edit Timetable
          </h1>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="block w-48 pl-3 pr-10 py-2 border border-gray-300 rounded-md leading-5 bg-white shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
          >
            {classes.length === 0 && <option value="">No classes found</option>}
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name} - Section {c.section}</option>
            ))}
          </select>
          
          <button 
            onClick={handleSave}
            disabled={loading || fetching}
            className="flex items-center px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-light transition-colors disabled:opacity-50"
          >
            <Save className="h-4 w-4 mr-2" />
            {loading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
          {error}
        </div>
      )}
      
      {success && (
        <div className="mb-4 bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded">
          Timetable saved successfully!
        </div>
      )}

      {fetching ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 table-fixed">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="w-32 px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200">
                  Period
                </th>
                {daysOfWeek.map(day => (
                  <th key={day} scope="col" className="w-48 px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200 last:border-0">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Array.from({ length: maxPeriods }, (_, i) => i + 1).map((period) => (
                <tr key={period}>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 border-r border-gray-200 bg-gray-50/50 text-center">
                    Period {period}
                  </td>
                  {daysOfWeek.map(day => {
                    const cell = getCellData(day, period);
                    const hasData = cell.subject?.trim() || cell.teacher_name?.trim();
                    
                    return (
                      <td key={`${day}-${period}`} className="px-2 py-2 border-r border-gray-200 last:border-0 align-top group relative">
                        <div className="flex flex-col space-y-2 relative">
                          {hasData && (
                            <button 
                              onClick={() => clearCell(day, period)}
                              className="absolute -top-1 -right-1 p-1 bg-red-100 text-red-600 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                              title="Clear cell"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                          <input
                            type="text"
                            placeholder="Subject"
                            value={cell.subject || ''}
                            onChange={(e) => handleCellChange(day, period, 'subject', e.target.value)}
                            className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary text-sm p-1.5 border"
                          />
                          <input
                            type="text"
                            placeholder="Teacher"
                            value={cell.teacher_name || ''}
                            onChange={(e) => handleCellChange(day, period, 'teacher_name', e.target.value)}
                            className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary text-sm p-1.5 border"
                          />
                          <input
                            type="text"
                            placeholder="Time (e.g. 08:00-09:00)"
                            value={cell.time_range || ''}
                            onChange={(e) => handleCellChange(day, period, 'time_range', e.target.value)}
                            className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary focus:border-primary text-xs p-1.5 border text-gray-500"
                          />
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TimetableEditor;
