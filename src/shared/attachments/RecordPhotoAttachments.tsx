import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import type { RecordAttachment } from './recordAttachments';

type Props = {
  uploadProgress?: { fileIndex: number; fileCount: number; loaded: number; total: number; percent: number; status: 'compressing' | 'uploading' | 'complete' } | null;
  uploadError?: string;
  onRetryUpload?: () => void;
  files: File[];
  onFilesChange: (files: File[]) => void;
  existing?: RecordAttachment[];
  onRemoveExisting?: (id: string) => Promise<void> | void;
  disabled?: boolean;
  maxFiles?: number;
};

const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif';
const MAX_BYTES = 12 * 1024 * 1024;

function Icon({ kind }: { kind: 'camera' | 'gallery' | 'plus' }) {
  const paths = {
    camera: <><path d="M4 7h3l2-3h6l2 3h3v12H4z" /><circle cx="12" cy="13" r="3.5" /></>,
    gallery: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m21 15-5-5L5 20" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
  };
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

export function RecordPhotoAttachments({ files, onFilesChange, existing = [], onRemoveExisting, disabled = false, maxFiles = 10, uploadProgress = null, uploadError = '', onRetryUpload }: Props) {
  const [error, setError] = useState('');
  const [viewer, setViewer] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const previews = useMemo(() => files.map(file => ({ file, url: URL.createObjectURL(file) })), [files]);
  useEffect(() => () => previews.forEach(preview => URL.revokeObjectURL(preview.url)), [previews]);

  const totalCount = existing.length + files.length;
  const remaining = Math.max(0, maxFiles - totalCount);

  const add = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    setError('');
    if (!picked.length) return;

    const valid = picked.filter(file => {
      if (!file.type.startsWith('image/')) {
        setError('Select image files only.');
        return false;
      }
      if (file.size > MAX_BYTES) {
        setError('Each photo must be 12 MB or smaller.');
        return false;
      }
      return true;
    });

    if (totalCount + valid.length > maxFiles) setError('Max 10 photos allowed');
    if (valid.length) onFilesChange([...files, ...valid.slice(0, remaining)]);
  };

  const remove = async (id: string) => {
    if (!onRemoveExisting) return;
    setRemoving(id);
    try {
      await onRemoveExisting(id);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove photo.');
    } finally {
      setRemoving(null);
    }
  };

  return (
    <section aria-label="Photo attachments" style={{ display: 'grid', gap: 12, padding: 14, border: '1px solid #e5e7eb', borderRadius: 18, background: 'linear-gradient(145deg,#fff,#f8fafc)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#111827' }}>▧ Photos</strong>
          <small style={{ display: 'block', color: '#64748b', marginTop: 3 }}>Optional · Camera or gallery · Up to {maxFiles} photos</small>
        </div>
        <b style={{ fontSize: 11, color: '#2563eb' }}>{totalCount}/{maxFiles}</b>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
        <label style={{ minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 13, background: '#2563eb', color: '#fff', fontWeight: 800, fontSize: 12, cursor: disabled || !remaining ? 'not-allowed' : 'pointer', opacity: disabled || !remaining ? 0.55 : 1 }}>
          <Icon kind="camera" /> Take photo
          <input type="file" accept={ACCEPT} capture="environment" disabled={disabled || !remaining} onChange={add} style={{ display: 'none' }} />
        </label>
        <label style={{ minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 13, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontWeight: 800, fontSize: 12, cursor: disabled || !remaining ? 'not-allowed' : 'pointer', opacity: disabled || !remaining ? 0.55 : 1 }}>
          <Icon kind="gallery" /> Choose photos
          <input type="file" accept={ACCEPT} multiple disabled={disabled || !remaining} onChange={add} style={{ display: 'none' }} />
        </label>
      </div>

      {(existing.length > 0 || previews.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
          {existing.map(item => (
            <div key={item.id} style={{ position: 'relative', aspectRatio: '1', borderRadius: 12, overflow: 'hidden', background: '#e2e8f0' }}>
              <img src={item.signedUrl} alt="Attached photo" onClick={() => setViewer(item.signedUrl)} style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'zoom-in' }} />
              <button type="button" aria-label="Remove attached photo" disabled={disabled || removing === item.id} onClick={() => void remove(item.id)} style={{ position: 'absolute', top: 5, right: 5, width: 28, height: 28, border: 0, borderRadius: 99, background: '#111827dd', color: '#fff' }}>×</button>
            </div>
          ))}
          {previews.map(({ file, url }, index) => (
            <div key={file.name + file.lastModified + index} style={{ position: 'relative', aspectRatio: '1', borderRadius: 12, overflow: 'hidden', background: '#e2e8f0' }}>
              <img src={url} alt={file.name} onClick={() => setViewer(url)} style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'zoom-in' }} />
              <button type="button" aria-label="Remove selected photo" disabled={disabled} onClick={() => onFilesChange(files.filter((_, itemIndex) => itemIndex !== index))} style={{ position: 'absolute', top: 5, right: 5, width: 28, height: 28, border: 0, borderRadius: 99, background: '#111827dd', color: '#fff' }}>×</button>
            </div>
          ))}
          {remaining > 0 && <div style={{ aspectRatio: '1', border: '1px dashed #93c5fd', borderRadius: 12, display: 'grid', placeItems: 'center', color: '#2563eb', background: '#eff6ff' }}><Icon kind="plus" />Add more</div>}
        </div>
      )}

      {uploadProgress && <div role="status" style={{ display: 'grid', gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#334155', fontSize: 12, fontWeight: 800 }}>
          <span>{uploadProgress.status === 'compressing' ? 'Compressing photo…' : uploadProgress.status === 'complete' ? 'Photo uploaded' : 'Uploading photos…'}</span>
          <span>{uploadProgress.fileIndex} of {uploadProgress.fileCount} · {uploadProgress.percent}% · {(uploadProgress.loaded / 1048576).toFixed(2)} / {(uploadProgress.total / 1048576).toFixed(2)} MB</span>
        </div>
        <div style={{ height: 8, overflow: 'hidden', borderRadius: 99, background: '#dbeafe' }}>
          <div style={{ width: uploadProgress.percent + '%', height: '100%', borderRadius: 99, background: '#2563eb', transition: 'width 120ms linear' }} />
        </div>
      </div>}
      {uploadError && <div role="alert" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: 10, borderRadius: 11, background: '#fff1f2', color: '#be123c', fontSize: 12, fontWeight: 700 }}>
        <span>{uploadError}</span>{onRetryUpload && <button type="button" onClick={onRetryUpload} style={{ border: 0, borderRadius: 8, padding: '7px 10px', background: '#be123c', color: '#fff', fontWeight: 850 }}>Retry upload</button>}
      </div>}
      {error && (
        <p role="alert" style={{ margin: 0, padding: '10px 12px', border: '1px solid #fecaca', borderRadius: 11, background: '#fff1f2', color: '#be123c', fontSize: 12, fontWeight: 700 }}>
          {error}
        </p>
      )}

      {viewer && (
        <div role="dialog" aria-modal="true" aria-label="Photo preview" onClick={() => setViewer(null)} style={{ position: 'fixed', inset: 0, zIndex: 5000, background: '#020617ed', display: 'grid', placeItems: 'center', padding: 16 }}>
          <button type="button" onClick={() => setViewer(null)} aria-label="Close photo viewer" style={{ position: 'absolute', top: 18, right: 18, width: 42, height: 42, border: 0, borderRadius: 99, background: '#fff' }}>×</button>
          <img src={viewer} alt="Full-screen photo preview" style={{ maxWidth: '100%', maxHeight: '88dvh', objectFit: 'contain', borderRadius: 12 }} />
        </div>
      )}
    </section>
  );
}
