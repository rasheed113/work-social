import type { OnlinePresence } from './useOnlinePresence';
import { formatLastSeen } from './presenceTime';
import { useLanguage } from '../../i18n/LanguageProvider';

export function OnlineStatusLabel({ status }: { status?: OnlinePresence }) {
  const { t, language } = useLanguage();
  if (!status) return null;
  const label = status.online
    ? t('online')
    : status.lastSeenAt
      ? `${t('lastSeen')} ${formatLastSeen(status.lastSeenAt, Date.now(), language)}`
      : t('offline');
  return (
    <span
      role="status"
      aria-label={label}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minHeight: 14, color: '#6B7280', fontSize: 11, lineHeight: 1.25, fontWeight: 600 }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-block',
          width: 7,
          height: 7,
          flex: '0 0 7px',
          borderRadius: '50%',
          background: status.online ? '#16A34A' : '#9CA3AF',
          boxShadow: status.online ? '0 0 0 2px rgba(22,163,74,.12)' : 'none',
        }}
      />
      <span>{label}</span>
    </span>
  );
}
