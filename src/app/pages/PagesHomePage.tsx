import { navigate } from '../navigationHistory';

export function PagesHomePage() {
  return (
    <main style={{ width: '100%', maxWidth: 900, minWidth: 0, boxSizing: 'border-box', margin: '0 auto', padding: '22px 14px 112px' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Back to Social Home"
          style={{ width: 40, height: 40, flex: '0 0 40px', border: '1px solid #E5E7EB', borderRadius: 10, background: '#FFFFFF', color: '#374151', fontSize: 20, cursor: 'pointer' }}
        >←</button>
        <div>
          <h1 style={{ margin: 0, color: '#111827', fontSize: 26, lineHeight: 1.15, fontWeight: 850, letterSpacing: '-.03em' }}>Pages</h1>
          <p style={{ margin: '5px 0 0', color: '#6B7280', fontSize: 13 }}>Your public spaces on Work Social</p>
        </div>
      </header>

      <section style={{ padding: '22px 18px', border: '1px solid #DBEAFE', borderRadius: 16, background: 'linear-gradient(145deg, #FFFFFF 0%, #EFF6FF 100%)', boxShadow: '0 8px 22px rgba(37,99,235,.06)' }}>
        <div aria-hidden="true" style={{ width: 48, height: 48, display: 'grid', placeItems: 'center', marginBottom: 15, borderRadius: 13, background: '#DBEAFE', color: '#1D4ED8', fontSize: 25, fontWeight: 800 }}>▤</div>
        <h2 style={{ margin: 0, color: '#111827', fontSize: 19, lineHeight: 1.3, fontWeight: 800 }}>Pages workspace</h2>
        <p style={{ margin: '8px 0 0', maxWidth: 560, color: '#4B5563', fontSize: 14, lineHeight: 1.65 }}>
          Create a public presence for your business, shop, job, or community. Page creation and management will be connected in the next Pages implementation step.
        </p>
      </section>
    </main>
  );
}
