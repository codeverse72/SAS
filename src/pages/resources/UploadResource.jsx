import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { Upload, BookOpen, FileText, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';

const UploadResource = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const [classId, setClassId] = useState('');
  const [uploadType, setUploadType] = useState('file'); // 'file' or 'link'
  
  // File state
  const [file, setFile] = useState(null);
  const [linkUrl, setLinkUrl] = useState('');
  
  const [uploading, setUploading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const CLASS_ORDER = ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];

  useEffect(() => {
    fetchFormData();
  }, []);

  const fetchFormData = async () => {
    try {
      const [classRes, subRes] = await Promise.all([
        supabase.from('classes').select('*'),
        supabase.from('subjects').select('*').order('name')
      ]);

      if (classRes.data && classRes.data.length > 0) {
        const sorted = [...classRes.data].sort((a, b) => {
          const ai = CLASS_ORDER.indexOf(a.name);
          const bi = CLASS_ORDER.indexOf(b.name);
          return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
        });
        setClasses(sorted);
        setClassId(`${sorted[0].name} - ${sorted[0].section}`);
      }

      if (subRes.data && subRes.data.length > 0) {
        setSubjects(subRes.data);
        setSubject(subRes.data[0].name);
      }
    } catch (err) {
      console.error('Error fetching form data:', err);
    } finally {
      setDataLoading(false);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    setError(null);

    try {
      let finalFileUrl = '';
      let finalFileType = 'link';

      if (uploadType === 'file') {
        if (!file) {
          throw new Error('Please select a file to upload.');
        }

        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${classId}/${subject}/${fileName}`;

        // Determine file type category for icon display
        if (['pdf'].includes(fileExt.toLowerCase())) finalFileType = 'pdf';
        else if (['jpg', 'jpeg', 'png', 'gif'].includes(fileExt.toLowerCase())) finalFileType = 'image';
        else finalFileType = 'document';

        // Upload to Supabase Storage
        const { error: uploadError, data } = await supabase.storage
          .from('resources')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: publicUrlData } = supabase.storage
          .from('resources')
          .getPublicUrl(filePath);
          
        finalFileUrl = publicUrlData.publicUrl;
      } else {
        if (!linkUrl) {
          throw new Error('Please provide a valid URL.');
        }
        finalFileUrl = linkUrl;
        finalFileType = 'link';
      }

      // Insert record into resources table
      const { error: insertError } = await supabase.from('resources').insert([
        {
          title,
          description,
          subject,
          class_id: classId,
          file_url: finalFileUrl,
          file_type: finalFileType,
          uploaded_by: currentUser.id
        }
      ]);

      if (insertError) throw insertError;
      
      // Also notify students of this class
      const { data: students } = await supabase
        .from('users')
        .select('id')
        .eq('role', 'student'); 
        // In reality, filter by class_id too if we mapped students to classes
        
      if (students && students.length > 0) {
        const notifications = students.map(s => ({
          user_id: s.id,
          title: `New Study Material: ${subject}`,
          message: title,
          type: 'resource',
          link: '/resources'
        }));
        await supabase.from('notifications').insert(notifications);
      }

      navigate('/resources');
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  if (dataLoading) return <div className="p-12 max-w-3xl mx-auto"><Skeleton type="card" /></div>;

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <Upload className="mr-2 h-6 w-6 text-primary" />
          Upload Study Material
        </h1>
        <p className="mt-1 text-sm text-gray-500">Share resources, notes, and links with your students.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white shadow-sm rounded-lg border border-gray-200 p-6 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Class</label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border bg-white"
            >
              {classes.length === 0 && <option value="">No classes found</option>}
              {classes.map(c => (
                <option key={c.id} value={`${c.name} - ${c.section}`}>Class {c.name} - Section {c.section}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Subject</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border bg-white"
            >
              {subjects.length === 0 && <option value="">No subjects found</option>}
              {subjects.map(s => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Resource Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Chapter 4 Practice Problems"
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Description (Optional)</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border"
          />
        </div>

        <div className="border-t border-gray-200 pt-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Resource Type</label>
          <div className="flex space-x-4 mb-4">
            <label className="inline-flex items-center">
              <input
                type="radio"
                className="form-radio text-primary"
                name="uploadType"
                value="file"
                checked={uploadType === 'file'}
                onChange={() => setUploadType('file')}
              />
              <span className="ml-2">File Upload</span>
            </label>
            <label className="inline-flex items-center">
              <input
                type="radio"
                className="form-radio text-primary"
                name="uploadType"
                value="link"
                checked={uploadType === 'link'}
                onChange={() => setUploadType('link')}
              />
              <span className="ml-2">External Link</span>
            </label>
          </div>

          {uploadType === 'file' ? (
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-primary transition-colors">
              <div className="space-y-1 text-center">
                <FileText className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600 justify-center">
                  <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-primary hover:text-primary-light focus-within:outline-none">
                    <span>Upload a file</span>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleFileChange} />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-gray-500">PDF, PNG, JPG up to 10MB</p>
                {file && (
                  <div className="mt-4 flex items-center justify-center text-sm text-green-600 font-medium bg-green-50 px-3 py-2 rounded">
                    Selected: {file.name}
                    <button type="button" onClick={() => setFile(null)} className="ml-2 text-red-500 hover:text-red-700">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700">URL</label>
              <input
                type="url"
                required={uploadType === 'link'}
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://youtube.com/..."
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm p-2 border"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate('/resources')}
            className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary mr-3"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : 'Upload Resource'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UploadResource;
