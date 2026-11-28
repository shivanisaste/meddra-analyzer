import React, { useState } from 'react';
import axios from 'axios';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MedDraLicenseSchema, MedDraLicenseFormInput } from '@/types';
import { AlertCircle, CheckCircle, Upload, Key, FileText, Loader2 } from 'lucide-react';

interface Props {
  onConnect: (license: any) => void;
}

export const LicenseOnboarding: React.FC<Props> = ({ onConnect }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<MedDraLicenseFormInput>({
    resolver: zodResolver(MedDraLicenseSchema),
    defaultValues: {
      connectionType: 'demo',
      acceptTerms: false,
    },
  });

  const connectionType = watch('connectionType');

  const onSubmit = async (data: MedDraLicenseFormInput) => {
    setLoading(true);
    setError(null);

    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key !== 'asciiFiles' && value !== undefined) {
        formData.append(key, String(value));
      }
    });

    // Handle file upload
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (connectionType === 'ascii_upload' && fileInput?.files) {
      for (let i = 0; i < fileInput.files.length; i++) {
        formData.append('asciiFiles', fileInput.files[i]);
      }
    }

    try {
      const response = await axios.post('/api/license/connect', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onConnect(response.data.license);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to connect MedDRA license');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6">MedDRA License Connection</h2>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded flex items-center">
          <AlertCircle className="w-5 h-5 mr-2" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Subscriber ID</label>
          <input {...register('subscriberId')} className="w-full p-2 border rounded" />
          {errors.subscriberId && <p className="text-red-500 text-xs">{errors.subscriberId.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Organization Name</label>
          <input {...register('organizationName')} className="w-full p-2 border rounded" />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">MedDRA Version</label>
          <select {...register('version')} className="w-full p-2 border rounded">
            <option value="v28.0">v28.0</option>
            <option value="v27.1">v27.1</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Connection Method</label>
          <div className="grid grid-cols-3 gap-2">
            {(['ascii_upload', 'api_endpoint', 'demo'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setValue('connectionType', type)}
                className={`p-3 border rounded ${connectionType === type ? 'bg-blue-600 text-white' : 'bg-gray-50'}`}
              >
                {type === 'ascii_upload' && <Upload className="w-6 h-6 mx-auto mb-1" />}
                {type === 'api_endpoint' && <Key className="w-6 h-6 mx-auto mb-1" />}
                {type === 'demo' && <FileText className="w-6 h-6 mx-auto mb-1" />}
                <span className="capitalize">{type.replace('_', ' ')}</span>
              </button>
            ))}
          </div>
        </div>

        {connectionType === 'ascii_upload' && (
          <div>
            <label className="block text-sm font-medium mb-1">Upload ASCII Files</label>
            <input type="file" multiple accept=".asc,.txt,.csv" className="w-full p-2 border rounded" />
          </div>
        )}

        {connectionType === 'api_endpoint' && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">API Endpoint</label>
              <input {...register('apiEndpoint')} className="w-full p-2 border rounded" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">API Key</label>
              <input {...register('apiKey')} type="password" className="w-full p-2 border rounded" />
            </div>
          </>
        )}

        <div className="flex items-center">
          <input {...register('acceptTerms')} type="checkbox" className="mr-2" />
          <span className="text-sm">I accept the MSSO licensing terms and conditions.</span>
        </div>
        {errors.acceptTerms && <p className="text-red-500 text-xs">{errors.acceptTerms.message}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full p-3 bg-blue-600 text-white rounded font-bold hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 mx-auto animate-spin" /> : 'Connect MedDRA License'}
        </button>
      </form>
    </div>
  );
};
