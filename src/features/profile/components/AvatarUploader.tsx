import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, PointerEvent } from 'react';
import { supabase } from '../../../lib/supabase/client';
import { updateAvatar } from '../api/updateAvatar';

const BUCKET = 'avatars';
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const CROP_SIZE = 512;

interface AvatarUploaderProps { userId: string; avatarUrl: string | null; onUploaded: (publicUrl: string) => void; }

export function AvatarUploader({ userId, avatarUrl, onUploaded }: AvatarUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null); const previewRef = useRef<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(avatarUrl); const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [zoom, setZoom] = useState(1); const [offsetX, setOffsetX] = useState(0); const [offsetY, setOffsetY] = useState(0);
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{ mode: 'pan' | 'pinch'; x: number; y: number; distance: number; zoom: number; offsetX: number; offsetY: number } | null>(null);
  const [uploading, setUploading] = useState(false); const [error, setError] = useState<string | null>(null);
  useEffect(() => setPreviewUrl(avatarUrl), [avatarUrl]);
  useEffect(() => () => { if (previewRef.current) URL.revokeObjectURL(previewRef.current); }, []);
  function chooseFile() { inputRef.current?.click(); }
  function resetAdjustment() { setZoom(1); setOffsetX(0); setOffsetY(0); }
  function clamp(value: number, min: number, max: number) { return Math.min(max, Math.max(min, value)); }
  function pointerDistance(points: { x: number; y: number }[]) {
    const dx = points[0].x - points[1].x; const dy = points[0].y - points[1].y;
    return Math.hypot(dx, dy);
  }
  function handleCropPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!selectedFile || uploading) return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointersRef.current.values()];
    if (points.length >= 2) {
      gestureRef.current = { mode: 'pinch', x: 0, y: 0, distance: Math.max(1, pointerDistance(points.slice(0, 2))), zoom, offsetX, offsetY };
    } else {
      gestureRef.current = { mode: 'pan', x: event.clientX, y: event.clientY, distance: 0, zoom, offsetX, offsetY };
    }
  }
  function handleCropPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(event.pointerId) || !selectedFile) return;
    event.preventDefault();
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointersRef.current.values()];
    const gesture = gestureRef.current;
    if (!gesture) return;
    if (points.length >= 2 && gesture.mode === 'pinch') {
      setZoom(clamp(gesture.zoom * pointerDistance(points.slice(0, 2)) / gesture.distance, 1, 4));
      return;
    }
    if (points.length === 1 && gesture.mode === 'pan') {
      const maxX = imageSize ? Math.max(0, (160 * imageSize.width / Math.min(imageSize.width, imageSize.height) * zoom - 160) / 2) : 80 * (zoom - 1);
      const maxY = imageSize ? Math.max(0, (160 * imageSize.height / Math.min(imageSize.width, imageSize.height) * zoom - 160) / 2) : 80 * (zoom - 1);
      setOffsetX(clamp(gesture.offsetX + (event.clientX - gesture.x) / Math.max(1, maxX) * 100, -100, 100));
      setOffsetY(clamp(gesture.offsetY + (event.clientY - gesture.y) / Math.max(1, maxY) * 100, -100, 100));
    }
  }
  function handleCropPointerEnd(event: PointerEvent<HTMLDivElement>) {
    pointersRef.current.delete(event.pointerId);
    const remaining = [...pointersRef.current.values()];
    if (remaining.length === 1) {
      gestureRef.current = { mode: 'pan', x: remaining[0].x, y: remaining[0].y, distance: 0, zoom, offsetX, offsetY };
    } else if (remaining.length >= 2) {
      gestureRef.current = { mode: 'pinch', x: 0, y: 0, distance: Math.max(1, pointerDistance(remaining.slice(0, 2))), zoom, offsetX, offsetY };
    } else gestureRef.current = null;
  }
  function cancelSelection() { if (previewRef.current) URL.revokeObjectURL(previewRef.current); previewRef.current = null; setSelectedFile(null); setPreviewUrl(avatarUrl); setError(null); resetAdjustment(); }
  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ''; setError(null); if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please choose an image file.'); return; }
    if (file.size > MAX_FILE_SIZE) { setError('Avatar must be 10 MB or smaller.'); return; }
    if (previewRef.current) URL.revokeObjectURL(previewRef.current); const localPreview = URL.createObjectURL(file); previewRef.current = localPreview;
    setSelectedFile(file); setPreviewUrl(localPreview); setImageSize(null); pointersRef.current.clear(); gestureRef.current = null; resetAdjustment();
  }
  async function createAdjustedImage(file: File): Promise<Blob> {
    const image = new Image(); const sourceUrl = URL.createObjectURL(file);
    try {
      image.src = sourceUrl; await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('Unable to read selected image.')); });
      const sourceSize = Math.min(image.naturalWidth, image.naturalHeight); const scale = (CROP_SIZE / sourceSize) * zoom;
      const drawWidth = image.naturalWidth * scale; const drawHeight = image.naturalHeight * scale; const canvas = document.createElement('canvas'); canvas.width = CROP_SIZE; canvas.height = CROP_SIZE;
      const context = canvas.getContext('2d'); if (!context) throw new Error('Image adjustment is not supported by this browser.');
      const maxX = Math.max(0, (drawWidth - CROP_SIZE) / 2); const maxY = Math.max(0, (drawHeight - CROP_SIZE) / 2);
      const x = (CROP_SIZE - drawWidth) / 2 + (offsetX / 100) * maxX; const y = (CROP_SIZE - drawHeight) / 2 + (offsetY / 100) * maxY; context.drawImage(image, x, y, drawWidth, drawHeight);
      return await new Promise<Blob>((resolve, reject) => { canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not create adjusted avatar.')), 'image/jpeg', 0.9); });
    } finally { URL.revokeObjectURL(sourceUrl); }
  }
  async function saveAdjustedAvatar() {
    if (!selectedFile) return; setUploading(true); setError(null);
    try {
      const adjustedBlob = await createAdjustedImage(selectedFile); const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, adjustedBlob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false }); if (uploadError) throw uploadError;
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path); const { error: profileError } = await updateAvatar(userId, data.publicUrl);
      if (profileError) { await supabase.storage.from(BUCKET).remove([path]); throw profileError; }
      onUploaded(data.publicUrl); if (previewRef.current) URL.revokeObjectURL(previewRef.current); previewRef.current = null; setSelectedFile(null); setPreviewUrl(data.publicUrl); resetAdjustment();
    } catch (uploadError) { setPreviewUrl(avatarUrl); setSelectedFile(null); setError(uploadError instanceof Error ? uploadError.message : 'Avatar upload failed.'); }
    finally { setUploading(false); }
  }

  return <div className="profile-avatar-editor premium-avatar-editor">
    <style>{`
      .premium-avatar-editor { width:100%; max-width:320px; min-width:0; box-sizing:border-box; display:grid; justify-items:center; gap:10px; padding:14px; border:1px solid #E5E7EB; border-radius:16px; background:#FFFFFF; box-shadow:0 2px 10px rgba(17,24,39,.05); overflow:hidden; }
      .premium-avatar-editor .profile-avatar-preview { position:relative; width:160px; height:160px; max-width:100%; overflow:hidden; border:4px solid #FFFFFF; border-radius:50%; display:grid; place-items:center; background:#F8F9FA; box-shadow:0 2px 8px rgba(17,24,39,.08); touch-action:none; user-select:none; -webkit-user-select:none; cursor:grab; }
      .premium-avatar-editor .profile-avatar-preview:active { cursor:grabbing; }
      .premium-avatar-editor .profile-avatar-preview::after { content:''; position:absolute; inset:0; border-radius:50%; box-shadow:inset 0 0 12px rgba(17,24,39,.04); border:1px solid rgba(37,99,235,.16); pointer-events:none; }
      .premium-avatar-editor .crop-guide { margin:0; color:#4B5563; font-size:11px; line-height:1.45; text-align:center; }
      .premium-avatar-editor > button { border:0; border-radius:999px; padding:9px 16px; font-weight:850; color:white; background:#2563EB; box-shadow:0 2px 6px rgba(37,99,235,.16); cursor:pointer; }
      .premium-avatar-editor > button:disabled { opacity:.55; cursor:default; }
      .premium-avatar-editor > div:not(.profile-avatar-preview) { width:100%; min-width:0; display:grid; gap:8px; padding:10px; box-sizing:border-box; border:1px solid #E5E7EB; border-radius:12px; background:#F8F9FA; }
      .premium-avatar-editor label { display:grid; gap:4px; font-size:12px; font-weight:800; color:#111827; }
      .premium-avatar-editor input[type=range] { width:100%; accent-color:#2563EB; }
      .premium-avatar-editor > div:not(.profile-avatar-preview) button { border:0; border-radius:999px; padding:8px 12px; font-weight:800; cursor:pointer; background:#EFF6FF; color:#4B5563; }
      .premium-avatar-editor > div:not(.profile-avatar-preview) button:first-of-type { background:#2563EB; color:#FFFFFF; box-shadow:0 1px 4px rgba(37,99,235,.14); }
      .premium-avatar-editor > p { margin:0; text-align:center; font-size:12px; line-height:1.35; color:#6B7280; opacity:1; }
      .premium-avatar-editor > p[role=alert] { color:#B4232D; opacity:1; font-weight:700; }

      .premium-profile-panel .premium-avatar-editor { max-width:100%;padding:16px;border-color:rgba(119,166,218,.34);border-radius:17px;background:linear-gradient(145deg,rgba(255,255,255,.96),rgba(239,248,255,.88));box-shadow:0 9px 24px rgba(37,99,235,.075),inset 0 1px 0 #fff; }
      .premium-profile-panel .premium-avatar-editor .profile-avatar-preview { width:min(180px,62vw);height:min(180px,62vw);border:4px solid #fff;outline:2px solid rgba(37,99,235,.18);box-shadow:0 0 0 5px rgba(255,255,255,.75),0 10px 24px rgba(37,99,235,.14); }
      .premium-profile-panel .premium-avatar-editor > button { min-height:42px;padding:10px 18px;background:linear-gradient(135deg,#2563EB,#3478F6 68%,#159ED4);box-shadow:0 7px 16px rgba(37,99,235,.18); }
      .premium-profile-panel .premium-avatar-editor > div:not(.profile-avatar-preview) { border-color:rgba(119,166,218,.32);border-radius:14px;background:rgba(246,250,255,.88); }
      .premium-profile-panel .premium-avatar-editor > div:not(.profile-avatar-preview) button { min-height:39px;border:1px solid #DBEAFE; }
      .premium-profile-panel .premium-avatar-editor > div:not(.profile-avatar-preview) button:first-of-type { background:linear-gradient(135deg,#2563EB,#3478F6 68%,#159ED4); }

    `}</style>
    <div className="profile-avatar-preview" onPointerDown={handleCropPointerDown} onPointerMove={handleCropPointerMove} onPointerUp={handleCropPointerEnd} onPointerCancel={handleCropPointerEnd} aria-label={selectedFile ? 'Photo crop area. Drag with one finger to reposition; pinch with two fingers to zoom.' : 'Profile photo preview'}>
      {previewUrl ? <img src={previewUrl} alt="Profile avatar preview" draggable={false} onLoad={(event) => { if (selectedFile) setImageSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight }); }} style={selectedFile && imageSize ? (() => { const baseWidth = 160 * imageSize.width / Math.min(imageSize.width, imageSize.height); const baseHeight = 160 * imageSize.height / Math.min(imageSize.width, imageSize.height); const drawWidth = baseWidth * zoom; const drawHeight = baseHeight * zoom; const maxX = Math.max(0, (drawWidth - 160) / 2); const maxY = Math.max(0, (drawHeight - 160) / 2); return { position:'absolute' as const, left:`calc(50% + ${(offsetX/100)*maxX}px)`, top:`calc(50% + ${(offsetY/100)*maxY}px)`, width:drawWidth, height:drawHeight, maxWidth:'none', maxHeight:'none', transform:'translate(-50%, -50%)', objectFit:'fill' as const, display:'block', pointerEvents:'none' as const }; })() : { width:'100%', height:'100%', objectFit:'cover', display:'block', pointerEvents:'none' }} /> : <span aria-hidden="true">👤</span>}
    </div>
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={handleFileChange}/>
    <button type="button" onClick={chooseFile} disabled={uploading}>📷 Choose profile photo</button>
    {selectedFile && !uploading && <div>
      <p className="crop-guide">Use two fingers to zoom in or out. Drag with one finger to move the photo and choose your focus. Sliders are also available below.</p>
      <label>Zoom<input type="range" min="1" max="4" step="0.05" value={zoom} onChange={(event)=>setZoom(Number(event.target.value))}/></label>
      <label>Horizontal focus<input type="range" min="-100" max="100" value={offsetX} onChange={(event)=>setOffsetX(Number(event.target.value))}/></label>
      <label>Vertical focus<input type="range" min="-100" max="100" value={offsetY} onChange={(event)=>setOffsetY(Number(event.target.value))}/></label>
      <button type="button" onClick={saveAdjustedAvatar}>✓ Use this photo</button><button type="button" onClick={cancelSelection}>Cancel</button>
    </div>}
    {uploading && <p>Saving profile photo…</p>}
    <p>JPG, PNG, WebP or GIF · max 10 MB</p>
    {error && <p role="alert">{error}</p>}
  </div>;
}
