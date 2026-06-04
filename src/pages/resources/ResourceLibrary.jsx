import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase/config';
import { useAuth } from '../../hooks/useAuth';
import { BookOpen, Download, FileText, Image, Link as LinkIcon, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';

const ResourceLibrary = () => {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, pdf, image, link
  const [classFilter, setClassFilter] = useState('all');
  const [classes, setClasses] = useState([]);
  const { userRole, userProfile, currentUser } = useAuth();

  const CLASS_ORDER = ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];

  useEffect(() => {
    fetchResources();
    fetchClasses();

    const channel = supabase
      .channel('public:resources')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resources' }, () => {
        fetchResources();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (userRole === 'student' && userProfile?.class_id) {
      supabase
        .from('classes')
        .select('name, section')
        .eq('id', userProfile.class_id)
        .single()
        .then(({ data }) => {
          if (data) {
            const classStr = `${data.name} - ${data.section}`;
            setClassFilter(classStr);
          }
        });
    }
  }, [userRole, userProfile]);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('resources')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setResources(data || []);
    } catch (error) {
      console.error('Error fetching resources:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchClasses = async () => {
    try {
      const { data, error } = await supabase.from('classes').select('*');
      if (error) throw error;
      const sorted = (data || []).sort((a, b) => {
        const ai = CLASS_ORDER.indexOf(a.name);
        const bi = CLASS_ORDER.indexOf(b.name);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      });
      setClasses(sorted);
    } catch (err) {
      console.error('Error fetching classes:', err);
    }
  };

  const getFileIcon = (type) => {
    switch (type.toLowerCase()) {
      case 'pdf': return <FileText className="h-8 w-8 text-error" />;
      case 'image': return <Image className="h-8 w-8 text-success" />;
      case 'link': return <LinkIcon className="h-8 w-8 text-primary" />;
      default: return <FileText className="h-8 w-8 text-gray-500" />;
    }
  };

  const getStoragePath = (url) => {
    if (!url) return null;
    const parts = url.split('/storage/v1/object/public/resources/');
    if (parts.length > 1) {
      return decodeURIComponent(parts[1]);
    }
    return null;
  };

  const handleDelete = async (resource) => {
    if (!window.confirm(`Are you sure you want to delete "${resource.title}"?`)) return;

    try {
      // 1. Delete from storage if it is a file upload
      if (resource.file_type !== 'link' && resource.file_url) {
        const storagePath = getStoragePath(resource.file_url);
        if (storagePath) {
          const { error: storageError } = await supabase.storage
            .from('resources')
            .remove([storagePath]);
          
          if (storageError) {
            console.warn('Storage deletion warning:', storageError.message);
          }
        }
      }

      // 2. Delete from resources database table
      const { error: dbError } = await supabase
        .from('resources')
        .delete()
        .eq('id', resource.id);

      if (dbError) throw dbError;

      // Update state locally
      setResources(prev => prev.filter(r => r.id !== resource.id));
    } catch (err) {
      console.error('Error deleting resource:', err);
      alert(`Failed to delete resource: ${err.message || err}`);
    }
  };

  const filteredResources = resources.filter(r => {
    const matchesType = filter === 'all' || r.file_type === filter;
    
    let matchesClass = true;
    if (classFilter !== 'all') {
      const normFilter = classFilter.replace(/\s+/g, '').toLowerCase();
      const normResourceClass = (r.class_id || '').replace(/\s+/g, '').toLowerCase();
      matchesClass = normResourceClass === normFilter;
    }
    
    return matchesType && matchesClass;
  });

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
        <h1 className="text-2xl font-bold text-text-primary flex items-center">
          <BookOpen className="mr-2 h-6 w-6 text-primary" />
          Resource Library
        </h1>
        
        <div className="flex flex-wrap gap-3 w-full sm:w-auto">
          <select 
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="block w-full sm:w-auto pl-3 pr-10 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent sm:text-sm bg-white shadow-sm transition-shadow hover:shadow-md"
          >
            <option value="all">All Classes</option>
            {classes.map(c => {
              const classStr = `${c.name} - ${c.section}`;
              return (
                <option key={c.id} value={classStr}>Class {classStr}</option>
              );
            })}
          </select>

          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="block w-full sm:w-auto pl-3 pr-10 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent sm:text-sm bg-white shadow-sm transition-shadow hover:shadow-md"
          >
            <option value="all">All Types</option>
            <option value="pdf">PDFs</option>
            <option value="image">Images</option>
            <option value="link">Links</option>
          </select>
          
          {(userRole === 'admin' || userRole === 'teacher') && (
            <Link 
              to="/resources/upload"
              className="flex items-center justify-center px-4 py-2 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl btn-3d font-medium"
            >
              <Plus className="h-4 w-4 mr-2" />
              Upload
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} type="card" />)}
        </div>
      ) : filteredResources.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl shadow-3d border border-gray-100 animate-slide-up">
          <BookOpen className="mx-auto h-12 w-12 text-gray-300" />
          <h3 className="mt-2 text-sm font-bold text-text-primary">No resources found</h3>
          <p className="mt-1 text-sm text-text-secondary">
            {filter === 'all' ? 'No study materials have been uploaded yet.' : `No materials of type '${filter}' found.`}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredResources.map((resource, index) => (
            <div 
              key={resource.id} 
              className="card-3d p-5 flex flex-col animate-slide-up"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center">
                  <div className="p-2 bg-surface-light rounded-xl border border-gray-100 shadow-inner-soft">
                    {getFileIcon(resource.file_type)}
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-bold text-text-primary line-clamp-1" title={resource.title}>
                      {resource.title}
                    </h3>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-primary/10 text-primary mt-1 border border-primary/20">
                      {resource.subject} • Class {resource.class_id}
                    </span>
                  </div>
                </div>

                {(userRole === 'admin' || userRole === 'teacher') && (
                  <button
                    onClick={() => handleDelete(resource)}
                    className="p-1.5 text-gray-400 hover:text-error hover:bg-error/10 rounded-lg transition-colors border border-transparent hover:border-error/20"
                    title="Delete Resource"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              
              <p className="text-sm text-text-secondary mb-4 flex-grow line-clamp-2">
                {resource.description || 'No description provided.'}
              </p>
              
              <div className="pt-4 border-t border-gray-100 flex justify-between items-center mt-auto">
                <span className="text-xs font-medium text-gray-400">
                  {new Date(resource.created_at).toLocaleDateString()}
                </span>
                <a 
                  href={resource.file_url && (resource.file_url.startsWith('http://') || resource.file_url.startsWith('https://') || resource.file_url.startsWith('/')) ? resource.file_url : `https://${resource.file_url}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center text-sm font-bold text-primary hover:text-secondary transition-colors"
                >
                  {resource.file_type === 'link' ? (
                    <>Open Link <LinkIcon className="h-4 w-4 ml-1" /></>
                  ) : (
                    <>Download <Download className="h-4 w-4 ml-1" /></>
                  )}
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ResourceLibrary;
