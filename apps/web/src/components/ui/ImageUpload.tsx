'use client';
import { useRef, useState } from 'react';
import { Upload, X, Loader2, GripVertical } from 'lucide-react';
import { adminApi } from '@/lib/auth/admin-api';

interface MultiImageUploadProps {
  folder: string;
  values: string[];
  onChange: (urls: string[]) => void;
  label?: string;
  max?: number;
}

export default function ImageUpload({ folder, values, onChange, label = 'Images', max = 10 }: MultiImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFiles(files: FileList | File[]) {
    const arr = Array.from(files).slice(0, max - values.length);
    if (!arr.length) return;
    setError('');
    setUploading(true);
    try {
      const urls = await adminApi.uploadFiles(folder, arr);
      onChange([...values, ...urls]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function remove(idx: number) {
    onChange(values.filter((_, i) => i !== idx));
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  }

  const canAdd = values.length < max;

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-slate-700">{label}</label>

      {values.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {values.map((url, i) => (
            <div key={url} className="relative group aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Image ${i + 1}`} className="w-full h-full object-cover" />
              {i === 0 && (
                <span className="absolute bottom-1 left-1 text-[10px] bg-indigo-600 text-white px-1.5 py-0.5 rounded font-medium">Cover</span>
              )}
              <button
                type="button"
                onClick={() => remove(i)}
                className="absolute top-1 right-1 w-5 h-5 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow text-slate-600 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100"
              >
                <X className="w-3 h-3" />
              </button>
              <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-60 cursor-grab">
                <GripVertical className="w-3.5 h-3.5 text-white drop-shadow" />
              </div>
            </div>
          ))}
        </div>
      )}

      {canAdd && (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => inputRef.current?.click()}
          className="w-full h-24 rounded-lg border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50 hover:bg-indigo-50/30 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          {uploading ? (
            <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
          ) : (
            <>
              <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center">
                <Upload className="w-3.5 h-3.5 text-indigo-500" />
              </div>
              <p className="text-xs text-slate-500">Drop images or <span className="text-indigo-600 font-medium">click to upload</span></p>
              <p className="text-xs text-slate-400">JPG, PNG, WebP · max 10 MB each · up to {max}</p>
            </>
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={(e) => { if (e.target.files) handleFiles(e.target.files); e.target.value = ''; }}
      />
    </div>
  );
}
