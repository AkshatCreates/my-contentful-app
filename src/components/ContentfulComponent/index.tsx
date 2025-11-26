"use client";

import { useEffect, useState } from "react";
import { CONTENTFUL_URL } from "../../constant";
import ContentfulForm from "./ContentfulForm";
import type { StudentData, Asset, ContentfulResponse, StudentFormData } from "@/types";

export default function ContentfulApp() {
  const [students, setStudents] = useState<StudentData[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null); // Track which entry is being deleted
  const [editingStudent, setEditingStudent] = useState<StudentData | null>(null); // Track which student is being edited

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(CONTENTFUL_URL);
        const data: ContentfulResponse = await response.json();

        // Extract student data from items
        const studentData = data.items.map((item) => ({
          entryId: item.sys.id, // Contentful entry ID for operations
          name: item.fields.name,
          course: item.fields.course,
          imageId: item.fields.image.sys.id,
        }));

        setStudents(studentData);
        setAssets(data.includes.Asset);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Function to show toast notification
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000); // Auto-hide after 3 seconds
  };

  // Function to handle successful entry creation
  const handleSuccess = (formData: StudentFormData) => {
    // Add new student to the beginning of the list
    // Note: entryId will be set when we fetch the data again
    // For now, we'll use a temporary ID that will be replaced on next fetch
    const newStudent: StudentData = {
      entryId: 'temp-' + Date.now(), // Temporary ID until next fetch
      name: formData.name,
      course: formData.course,
      imageId: formData.imageId,
    };
    
    setStudents([newStudent, ...students]);
    
    // Add the image asset to the assets array
    if (formData.imageId && formData.imageUrl) {
      const newAsset: Asset = {
        sys: { id: formData.imageId },
        fields: {
          title: `${formData.name}'s photo`,
          file: {
            url: formData.imageUrl.replace('https:', ''),
            details: {
              image: {
                width: 0,
                height: 0,
              },
            },
          },
        },
      };
      setAssets([newAsset, ...assets]);
    }
  };

  // Function to handle successful entry update
  const handleUpdateSuccess = (formData: StudentFormData) => {
    // Update the student in the list
    setStudents(
      students.map((student) =>
        student.entryId === formData.entryId
          ? {
              entryId: formData.entryId,
              name: formData.name,
              course: formData.course,
              imageId: formData.imageId,
            }
          : student
      )
    );

    // Update or add the image asset
    if (formData.imageId && formData.imageUrl) {
      const existingAssetIndex = assets.findIndex(
        (asset) => asset.sys.id === formData.imageId
      );

      if (existingAssetIndex !== -1) {
        // Update existing asset
        const updatedAssets = [...assets];
        updatedAssets[existingAssetIndex] = {
          sys: { id: formData.imageId },
          fields: {
            title: `${formData.name}'s photo`,
            file: {
              url: formData.imageUrl.replace('https:', ''),
              details: {
                image: {
                  width: 0,
                  height: 0,
                },
              },
            },
          },
        };
        setAssets(updatedAssets);
      } else {
        // Add new asset
        const newAsset: Asset = {
          sys: { id: formData.imageId },
          fields: {
            title: `${formData.name}'s photo`,
            file: {
              url: formData.imageUrl.replace('https:', ''),
              details: {
                image: {
                  width: 0,
                  height: 0,
                },
              },
            },
          },
        };
        setAssets([newAsset, ...assets]);
      }
    }

    // Clear edit mode
    setEditingStudent(null);
    
    // Show success toast
    showToast(`${formData.name} updated successfully!`, 'success');
  };

  // Function to handle edit button click
  const handleEdit = (student: StudentData) => {
    setEditingStudent(student);
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Function to handle cancel edit
  const handleCancelEdit = () => {
    setEditingStudent(null);
  };

  // Function to handle entry deletion
  const handleDelete = async (student: StudentData) => {
    // Show confirmation dialog
    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name}?\nThis action cannot be undone.`
    );
    
    if (!confirmed) return;

    setDeleting(student.entryId);

    try {
      const response = await fetch(
        `/api/contentful/studentDetails/${student.entryId}`,
        {
          method: 'DELETE',
        }
      );

      if (!response.ok) {
        throw new Error('Failed to delete entry');
      }

      // Remove the student from the state
      setStudents(students.filter((s) => s.entryId !== student.entryId));
      
      // Show success toast
      showToast(`${student.name} deleted successfully!`, 'success');
    } catch (error) {
      console.error('Error deleting entry:', error);
      showToast(
        error instanceof Error ? error.message : 'Failed to delete entry',
        'error'
      );
    } finally {
      setDeleting(null);
    }
  };

  // Function to get image URL by image ID
  const getImageUrl = (imageId: string): string => {
    const asset = assets.find((asset) => asset.sys.id === imageId);
    if (asset?.fields.file.url) {
      return `https:${asset.fields.file.url}`;
    }
    return "";
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-500"></div>
        <p className="mt-4 text-gray-600 text-lg">Loading student data...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Student Data</h1>
          <p className="text-gray-600 text-lg">Powered by Contentful</p>
        </div>

        {/* Create New Entry Form */}
        <div className="mb-8 bg-white rounded-2xl shadow-2xl p-6">
          <ContentfulForm
            onSuccess={handleSuccess}
            onUpdateSuccess={handleUpdateSuccess}
            onCancel={handleCancelEdit}
            editingStudent={editingStudent}
            currentImageUrl={
              editingStudent ? getImageUrl(editingStudent.imageId) : undefined
            }
          />
        </div>

        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-blue-600 to-indigo-600">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                    Student ID
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                    Course
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                    Image
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-white uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {students.map((student, index) => (
                  <tr
                    key={student.entryId}
                    className={`transition-all duration-200 hover:bg-blue-50 ${
                      index % 2 === 0 ? "bg-gray-50" : "bg-white"
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-gray-900">
                        {student.entryId}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {student.name}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {student.course}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getImageUrl(student.imageId) ? (
                        <img
                          src={getImageUrl(student.imageId)}
                          alt={student.name}
                          className="rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 object-cover"
                          style={{ maxHeight: "120px", maxWidth: "100px" }}
                        />
                      ) : (
                        <span className="text-gray-400 text-sm">No image</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center space-x-2">
                        {/* Edit Button */}
                        <button
                          onClick={() => handleEdit(student)}
                          className="inline-flex items-center justify-center p-2 rounded-lg text-blue-600 hover:bg-blue-50 hover:text-blue-700 transition-all duration-200"
                          title="Edit student"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                          </svg>
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDelete(student)}
                          disabled={deleting === student.entryId}
                          className="inline-flex items-center justify-center p-2 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete student"
                        >
                          {deleting === student.entryId ? (
                            <svg
                              className="animate-spin h-5 w-5"
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              ></circle>
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              ></path>
                            </svg>
                          ) : (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-5 w-5"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                                clipRule="evenodd"
                              />
                            </svg>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6 text-center text-gray-600">
          <p className="text-sm">Total Students: {students.length}</p>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 px-6 py-4 rounded-lg shadow-2xl transform transition-all duration-300 ease-in-out ${
            toast.type === 'success'
              ? 'bg-green-500 text-white'
              : 'bg-red-500 text-white'
          }`}
          style={{ zIndex: 9999 }}
        >
          <div className="flex items-center space-x-3">
            {toast.type === 'success' ? (
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            ) : (
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            )}
            <span className="font-medium">{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

//aakash