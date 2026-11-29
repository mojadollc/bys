'use client';
import { useRef, useState } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import { adminApi } from '@/lib/auth/admin-api';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ACCEPTED_EXT   = '.jpg,.jpeg,.png,.webp,.gif';

interface MultiImageUploadProps {
  folder: string;
  values: string[];
  onChange: (urls: string[]) => void;
  label?: string;
  max?: number;
}

interface Preview {
  localUrl: string;   // blob URL shown immediately
  remoteUrl?: string; // R2 URL once uploaded
  uploading: boolean;
  error?: string;
}

export default function ImageUpload({ folder, values, onChange, label = 'Images', max = 10 }: MultiImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<Preview[]>(() =>
    values.map((url) => ({ localUrl: url, remoteUrl: url, uploading: false })),
  );

  // Keep previews in sync when `values` changes externally (e.g. modal re-open)
  const prevValuesRef = useRef(values);
  if (prevValuesRef.current !== values) {
    prevValuesRef.current = values;
    setPreviews(values.map((url) => ({ localUrl: url, remoteUrl: url, uploading: false })));
  }

  async function handleFiles(files: FileList | File[]) {
    const arr = Array.from(files).slice(0, max - previews.length);
    if (!arr.length) return;

    // Validate types client-side
    const invalid = arr.filter((f) => !ACCEPTED_TYPES.includes(f.type));
    if (invalid.length) {
      alert(`Unsupported file type: ${invalid.map((f) => f.name).join(', ')}\nAllowed: JPG, JPEG, PNG, WEBP`);
      return;
    }

    // Create local blob previews immediately
    const newPreviews: Preview[] = arr.map((f) => ({
      localUrl: URL.createObjectURL(f),
      uploading: true,
    }));
    setPreviews((prev) => [...prev, ...newPreviews]);

    // Upload each file and swap blob URL → remote URL
    const uploadedUrls: string[] = [];
    await Promise.all(
      arr.map(async (file, i) => {
        try {
          const [url] = await adminApi.uploadFiles(folder, [file]);
          uploadedUrls.push(url!);
          setPreviews((prev) => {
            const next = [...prev];
            const idx = prev.length - arr.length + i;
            next[idx] = { localUrl: url!, remoteUrl: url, uploading: false };
            return next;
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Upload failed';
          setPreviews((prev) => {
            const next = [...prev];
            const idx = prev.length - arr.length + i;
            next[idx] = { ...next[idx]!, uploading: false, error: msg };
            return next;
          });
        }
      }),
    );

    // Notify parent with all successfully uploaded remote URLs
    setPreviews((prev) => {
      const finalUrls = prev.filter((p) => p.remoteUrl).map((p) => p.remoteUrl!);
      onChange(finalUrls);
      return prev;
    });
  }

  function remove(idx: number) {
    setPreviews((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      onChange(next.filter((p) => p.remoteUrl).map((p) => p.remoteUrl!));
      return next;
    });
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  }

  const canAdd = previews.length < max;

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-slate-700">{label}</label>

      {previews.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {previews.map((p, i) => (
            <div key={p.localUrl} className="relative group aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.localUrl} alt={`Image ${i + 1}`} className="w-full h-full object-cover" />

              {/* Uploading overlay */}
              {p.uploading && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-white animate-spin" />
                </div>
              )}

              {/* Error overlay */}
              {p.error && (
                <div className="absolute inset-0 bg-red-900/70 flex items-center justify-center p-1">
                  <p className="text-white text-[10px] text-center leading-tight">{p.error}</p>
                </div>
              )}

              {/* Cover badge */}
              {i === 0 && !p.uploading && !p.error && (
                <span className="absolute bottom-1 left-1 text-[10px] bg-indigo-600 text-white px-1.5 py-0.5 rounded font-medium">Cover</span>
              )}

              {/* Remove button */}
              {!p.uploading && (
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className="absolute top-1 right-1 w-5 h-5 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow text-slate-600 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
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
          <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center">
            <Upload className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <p className="text-xs text-slate-500">Drop images or <span className="text-indigo-600 font-medium">click to upload</span></p>
          <p className="text-xs text-slate-400">JPG, JPEG, PNG, WEBP, GIF · max 10 MB · up to {max}</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXT}
        multiple
        className="hidden"
        onChange={(e) => { if (e.target.files) handleFiles(e.target.files); e.target.value = ''; }}
      />
    </div>
  );
}
