'use client';

import { useState, useEffect, useRef } from 'react';
import SimpleReactValidator from 'simple-react-validator';
import type { ContentfulFormProps } from '@/types';

export default function ContentfulForm({
  onSuccess,
  onUpdateSuccess,
  onCancel,
  editingStudent,
  currentImageUrl,
}: Readonly<ContentfulFormProps>) {
  const [name, setName] = useState('');
  const [course, setCourse] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [validation, setValidation] = useState(0);

  // Initialize validator
  const validatorRef = useRef(new SimpleReactValidator());


  // Effect to populate form when editing
  useEffect(() => {
    if (editingStudent) {
      setName(editingStudent?.name || '');
      setCourse(editingStudent?.course || '');
      // Don't set imageFile as we're keeping the existing image
      // validatorRef.current.hideMessages();
    } else {
      // Reset form when not editing
      resetForm();
    }
  }, [editingStudent]);

  const resetForm = () => {
    setName('');
    setCourse('');
    setImageFile(null);
    setMessage('');
    // Reset file input
    const fileInput = document.getElementById('image') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
    // Hide validation messages
    // validatorRef.current.hideMessages();
  };

  const handleCancel = () => {
    resetForm();
    if (onCancel) {
      onCancel();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const isEditMode = !!editingStudent;
    
    // Manual validation for required fields
    let isValid = true;
    
    // Validate name (required and alpha_space)
    if (!name || !/^[a-zA-Z\s]+$/.test(name)) {
      isValid = false;
    }
    
    // Validate course (required)
    if (!course) {
      isValid = false;
    }
    
    // Validate image (required only in create mode)
    if (!isEditMode && !imageFile) {
      isValid = false;
    }
    
    // Show validation messages if not valid
    if (!isValid) {
      validatorRef.current.showMessages();
      setValidation(validation + 1);
      return;
    }
    
    validatorRef.current.hideMessages();
    setLoading(true);
    setMessage('');

    try {
      // Create FormData to handle file upload
      const formData = new FormData();
      formData.append('name', name);
      formData.append('course', course);
      
      // Only append image if user selected a new one
      if (imageFile) {
        formData.append('image', imageFile);
      }

      // Use the new RESTful API structure
      const contentType = process.env.NEXT_PUBLIC_CONTENTFUL_CONTENT_TYPE_ID || 'studentDetails';
      
      let response;
      if (isEditMode) {
        // Update existing entry
        response = await fetch(`/api/contentful/${contentType}/${editingStudent.entryId}`, {
          method: 'PUT',
          body: formData,
        });
      } else {
        // Create new entry
        response = await fetch(`/api/contentful/${contentType}`, {
          method: 'POST',
          body: formData,
        });
      }

      const data = await response.json();
      
      if (response.ok) {
        if (isEditMode) {
          setMessage(`Success! Student entry updated`);
          
          // Update parent state with updated entry data
          if (onUpdateSuccess) {
            onUpdateSuccess({
              entryId: editingStudent.entryId,
              name,
              course,
              // Use new image if uploaded, otherwise keep existing one
              imageId: data.entry.assetId || editingStudent.imageId,
              imageUrl: data.entry.imageUrl || currentImageUrl || '',
            });
          }
          
          // Reset form and exit edit mode
          resetForm();
        } else {
          setMessage(`Success! Student entry created with ID: ${data.entry.id}`);
          
          // Update parent state with new entry data
          if (onSuccess) {
            onSuccess({
              name,
              course,
              imageId: data.entry.assetId || '',
              imageUrl: data.entry.imageUrl || '',
            });
          }
          
          // Reset form
          resetForm();
        }
      } else {
        setMessage(`Error: ${data.message}`);
      }
    } catch (error) {
      setMessage(`Failed to ${editingStudent ? 'update' : 'create'} student entry. Please try again.`);
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-2xl shadow-2xl">
      <h2 className="text-2xl font-bold mb-6 text-black">
        {editingStudent ? 'Edit Student' : 'Add New Student'}
      </h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium mb-2 text-black">
            Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
            placeholder="Student full name"
          />
          {validatorRef.current.message('name', name, 'required|alpha_space', {
            className: 'text-red-500 text-sm mt-1'
          })}
        </div>

        <div>
          <label htmlFor="course" className="block text-sm font-medium mb-2 text-black">
            Course <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="course"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
            placeholder="e.g., Computer Science, Engineering"
          />
          {validatorRef.current.message('course', course, 'required', {
            className: 'text-red-500 text-sm mt-1'
          })}
        </div>

        <div>
          <label htmlFor="image" className="block text-sm font-medium mb-2 text-black">
            Image {!editingStudent && <span className="text-red-500">*</span>}
            {editingStudent && <span className="text-gray-500 text-xs ml-2">(optional - leave empty to keep current image)</span>}
          </label>
          
          {/* Show current image preview in edit mode */}
          {editingStudent && currentImageUrl && !imageFile && (
            <div className="mb-3">
              <p className="text-sm text-gray-600 mb-2">Current Image:</p>
              <img
                src={currentImageUrl}
                alt="Current"
                className="rounded-lg shadow-md object-cover"
                style={{ maxHeight: '150px', maxWidth: '200px' }}
              />
            </div>
          )}
          
          <input
            type="file"
            id="image"
            onChange={handleFileChange}
            accept="image/*"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          {!editingStudent && validatorRef.current.message('image', imageFile, 'required', {
            className: 'text-red-500 text-sm mt-1'
          })}
          {imageFile && (
            <p className="mt-2 text-sm text-gray-600">
              New image selected: {imageFile.name}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold"
          >
            {loading
              ? (editingStudent ? 'Updating...' : 'Creating...')
              : (editingStudent ? 'Update Student' : 'Create Student Entry')}
          </button>
          
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
            className="px-6 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 disabled:bg-gray-100 disabled:cursor-not-allowed transition-colors font-semibold"
          >
            Cancel
          </button>
        </div>
      </form>

      {message && (
        <div
          className={`mt-4 p-4 rounded-lg ${
            message.startsWith('Success')
              ? 'bg-green-100 text-green-800'
              : 'bg-red-100 text-red-800'
          }`}
        >
          {message}
        </div>
      )}
    </div>
  );
}

