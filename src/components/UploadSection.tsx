import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, CheckCircle, AlertCircle, X } from 'lucide-react';
import clsx from 'clsx';
import { AnalysisResult } from '../App';

interface UploadSectionProps {
  mode: 'approved' | 'analyze';
  onSuccess?: () => void;
  onAnalysisComplete?: (result: AnalysisResult) => void;
}

interface UploadedFile {
  file: File;
  id: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
  progress?: number;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  mode,
  onSuccess,
  onAnalysisComplete
}) => {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = acceptedFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      status: 'pending' as const
    }));
    
    setUploadedFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/msword': ['.doc']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: mode === 'approved'
  });

  const removeFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  };

  const uploadFiles = async () => {
    if (uploadedFiles.length === 0) return;

    setIsProcessing(true);

    try {
      if (mode === 'approved') {
        // Upload approved documents
        for (const fileData of uploadedFiles) {
          if (fileData.status !== 'pending') continue;

          setUploadedFiles(prev => 
            prev.map(f => f.id === fileData.id ? { ...f, status: 'uploading' } : f)
          );

          const formData = new FormData();
          formData.append('file', fileData.file);

          const response = await fetch('http://localhost:8000/api/v1/upload/approved', {
            method: 'POST',
            body: formData
          });

          if (response.ok) {
            setUploadedFiles(prev => 
              prev.map(f => f.id === fileData.id ? { ...f, status: 'success' } : f)
            );
          } else {
            const error = await response.text();
            setUploadedFiles(prev => 
              prev.map(f => f.id === fileData.id ? { ...f, status: 'error', error } : f)
            );
          }
        }

        // Show success message and navigate back
        setTimeout(() => {
          onSuccess?.();
        }, 1500);

      } else {
        // Analyze document
        const fileData = uploadedFiles[0];
        if (!fileData) return;

        setUploadedFiles(prev => 
          prev.map(f => f.id === fileData.id ? { ...f, status: 'uploading' } : f)
        );

        const formData = new FormData();
        formData.append('file', fileData.file);

        const response = await fetch('http://localhost:8000/api/v1/analyze', {
          method: 'POST',
          body: formData
        });

        if (response.ok) {
          const result = await response.json();
          setUploadedFiles(prev => 
            prev.map(f => f.id === fileData.id ? { ...f, status: 'success' } : f)
          );
          
          setTimeout(() => {
            onAnalysisComplete?.(result);
          }, 1000);
        } else {
          const error = await response.text();
          setUploadedFiles(prev => 
            prev.map(f => f.id === fileData.id ? { ...f, status: 'error', error } : f)
          );
        }
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadedFiles(prev => 
        prev.map(f => ({ ...f, status: 'error', error: 'Network error' }))
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const title = mode === 'approved' ? 'Upload Approved NDAs' : 'Analyze New NDA';
  const description = mode === 'approved' 
    ? 'Upload reference NDA documents to build your validation database'
    : 'Upload a new NDA document to analyze against approved templates';

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl border border-gray-200 p-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{title}</h2>
          <p className="text-gray-600">{description}</p>
        </div>

        {/* Dropzone */}
        <div
          {...getRootProps()}
          className={clsx(
            'border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors',
            isDragActive 
              ? 'border-blue-400 bg-blue-50' 
              : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
          )}
        >
          <input {...getInputProps()} />
          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          
          {isDragActive ? (
            <p className="text-lg font-medium text-blue-600">Drop the files here...</p>
          ) : (
            <div>
              <p className="text-lg font-medium text-gray-900 mb-2">
                Drop your {mode === 'approved' ? 'NDAs' : 'NDA'} here, or click to browse
              </p>
              <p className="text-gray-500">
                Supports PDF, DOC, and DOCX files up to 10MB
                {mode === 'analyze' && ' (single file only)'}
              </p>
            </div>
          )}
        </div>

        {/* File List */}
        {uploadedFiles.length > 0 && (
          <div className="mt-8">
            <h3 className="font-semibold text-gray-900 mb-4">
              {mode === 'approved' ? 'Documents to Upload' : 'Document to Analyze'}
            </h3>
            
            <div className="space-y-3">
              {uploadedFiles.map((fileData) => (
                <div
                  key={fileData.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="font-medium text-gray-900">{fileData.file.name}</p>
                      <p className="text-sm text-gray-500">
                        {(fileData.file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {fileData.status === 'pending' && (
                      <button
                        onClick={() => removeFile(fileData.id)}
                        className="p-1 text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    
                    {fileData.status === 'uploading' && (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                    )}
                    
                    {fileData.status === 'success' && (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    )}
                    
                    {fileData.status === 'error' && (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        {uploadedFiles.length > 0 && (
          <div className="mt-8 flex justify-end space-x-4">
            <button
              onClick={() => setUploadedFiles([])}
              className="px-6 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              disabled={isProcessing}
            >
              Clear All
            </button>
            
            <button
              onClick={uploadFiles}
              disabled={isProcessing || uploadedFiles.every(f => f.status !== 'pending')}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {isProcessing && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              )}
              <span>
                {mode === 'approved' ? 'Upload Documents' : 'Analyze Document'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};