import { useEffect, useState } from 'react';
import { listRecordAttachments } from './recordAttachments';
import type { RecordAttachment } from './recordAttachments';

type Props = { recordType: RecordAttachment['record_type']; recordId: string; compact?: boolean };

export function RecordPhotoThumbnail({ recordType, recordId, compact = false }: Props) {
  const [items, setItems] = useState<RecordAttachment[]>([]);
  const [viewer, setViewer] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void listRecordAttachments(recordType, recordId).then(value => { if (active) setItems(value); }).catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, [recordType, recordId]);
  if (!items.length) return null;
  return <>
    <div aria-label={`${items.length} attached photos`} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: compact ? 5 : 9 }}>
      {items.slice(0, compact ? 3 : 5).map(item => <img key={item.id} src={item.signedUrl} alt="Attached photo thumbnail" role="button" tabIndex={0} onClick={event => { event.stopPropagation(); setViewer(item.signedUrl); }} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); setViewer(item.signedUrl); } }} style={{ width: compact ? 42 : 64, height: compact ? 42 : 64, borderRadius: 9, objectFit: 'cover', border: '1px solid #e2e8f0', cursor: 'zoom-in' }} />)}
      {items.length > (compact ? 3 : 5) && <span style={{ alignSelf: 'center', color: '#475569', fontSize: 11, fontWeight: 800 }}>+{items.length - (compact ? 3 : 5)}</span>}
    </div>
    {viewer && <div role="dialog" aria-modal="true" aria-label="Photo preview" onClick={() => setViewer(null)} style={{ position: 'fixed', inset: 0, zIndex: 6000, display: 'grid', placeItems: 'center', padding: 16, background: '#020617ed' }}>
      <button type="button" onClick={() => setViewer(null)} aria-label="Close photo preview" style={{ position: 'absolute', top: 18, right: 18, width: 44, height: 44, border: 0, borderRadius: 99, background: '#fff', fontSize: 22 }}>×</button>
      <img src={viewer} alt="Full-screen attached photo" style={{ maxWidth: '100%', maxHeight: '88dvh', objectFit: 'contain', borderRadius: 12 }} />
    </div>}
  </>;
}
