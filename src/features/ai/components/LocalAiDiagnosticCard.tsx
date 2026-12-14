import React, { useState } from 'react';
import type { LocalAiDiagnostic } from '../runtime/localAiDiagnostics';
import { diagnosticNextAction, formatDiagnosticForClipboard } from '../runtime/localAiDiagnostics';

export function LocalAiDiagnosticCard({ diagnostic }: { diagnostic: LocalAiDiagnostic }) {
  const [copied, setCopied] = useState(false);
  const passed = diagnostic.result === 'PASS';
  const copy = async () => { try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(formatDiagnosticForClipboard(diagnostic)); setCopied(true); setTimeout(() => setCopied(false), 1600); } } catch { setCopied(false); } };
  const http = diagnostic.status === undefined ? 'No HTTP response received' : `${diagnostic.status} ${diagnostic.statusText ?? ''}`.trim();
  const bytes = diagnostic.downloadedBytes === undefined ? null : diagnostic.contentLength !== undefined ? `${diagnostic.downloadedBytes} / ${diagnostic.contentLength} bytes` : `${diagnostic.downloadedBytes} bytes`;
  return <details className="ws-local-ai-diagnostic" open={false}>
    <summary className="ws-local-ai-diagnostic-summary">Technical details <span aria-hidden="true">▸</span></summary>
    <div className="ws-local-ai-diagnostic-content" role={passed ? 'status' : 'alert'} aria-label="Offline AI technical diagnostics">
      <div className="ws-local-ai-diagnostic-title">{passed ? 'Offline AI verification' : 'Offline AI diagnostic'}</div>
      <div className="ws-local-ai-diagnostic-scroll">
        <div className="ws-local-ai-diagnostic-grid">
          <div><b>Status</b><span>{passed ? 'PASS' : 'Failed'}</span></div><div><b>Stage</b><span>{diagnostic.stage}</span></div><div><b>Error code</b><span>{diagnostic.code}</span></div>
          {diagnostic.resource && <div><b>Resource</b><span>{diagnostic.resource}</span></div>}
          {diagnostic.url && <div className="wide"><b>Sanitized URL</b><span>{diagnostic.url}</span></div>}
          <div><b>HTTP status</b><span>{http}</span></div>
          {diagnostic.responseOk !== undefined && <div><b>Response OK</b><span>{String(diagnostic.responseOk)}</span></div>}
          {diagnostic.responseType && <div><b>Response type</b><span>{diagnostic.responseType}</span></div>}
          {diagnostic.responseRedirected !== undefined && <div><b>Redirected</b><span>{String(diagnostic.responseRedirected)}</span></div>}
          {diagnostic.responseBodyAvailable !== undefined && <div><b>Response body</b><span>{diagnostic.responseBodyAvailable ? 'Available' : 'Unavailable'}</span></div>}
          {diagnostic.contentType && <div><b>Content type</b><span>{diagnostic.contentType}</span></div>}
          {bytes && <div><b>Downloaded</b><span>{bytes}</span></div>}
          {diagnostic.elapsedMs !== undefined && <div><b>Elapsed</b><span>{diagnostic.elapsedMs} ms</span></div>}
          {diagnostic.filename && <div><b>Model</b><span>{diagnostic.filename}</span></div>}
          {diagnostic.expectedBytes !== undefined && <div><b>Expected bytes</b><span>{diagnostic.expectedBytes}</span></div>}
          {diagnostic.actualBytes !== undefined && <div><b>Actual bytes</b><span>{diagnostic.actualBytes}</span></div>}
          {diagnostic.sha256 && <div className="wide"><b>SHA-256</b><span>{diagnostic.sha256}</span></div>}
          {diagnostic.checksum && <div><b>Checksum</b><span>{diagnostic.checksum}</span></div>}
          {diagnostic.gguf && <div><b>GGUF</b><span>{diagnostic.gguf}</span></div>}
          {diagnostic.storage && <div><b>Storage</b><span>{diagnostic.storage}</span></div>}
          {diagnostic.provider && <div><b>Provider</b><span>{diagnostic.provider}</span></div>}
          {diagnostic.runtime && <div><b>Runtime</b><span>{diagnostic.runtime}</span></div>}
          {diagnostic.source && <div className="wide"><b>Source</b><span>{diagnostic.source}</span></div>}
          {diagnostic.errorName && <div className="wide"><b>Browser error</b><span>{diagnostic.errorName}: {diagnostic.errorMessage ?? diagnostic.message}</span></div>}
          <div className="wide"><b>Message</b><span>{diagnostic.message}</span></div>
          <div className="wide"><b>Next action</b><span>{diagnosticNextAction(diagnostic)}</span></div>
        </div>
      </div>
      <button type="button" onClick={() => void copy()} className="ws-local-ai-diagnostic-copy">{copied ? 'Copied' : 'Copy diagnostic'}</button>
    </div>
    <style>{`
.ws-local-ai-diagnostic{margin-top:10px;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF;color:#374151;box-sizing:border-box;font:400 11px/1.5 var(--font,'Poppins',sans-serif);overflow:hidden}
.ws-local-ai-diagnostic-summary{padding:10px 12px;cursor:pointer;list-style:none;font-size:11px;font-weight:600;color:#4B5563}
.ws-local-ai-diagnostic-summary::-webkit-details-marker{display:none}
.ws-local-ai-diagnostic-summary span{display:inline-block;margin-left:4px;transition:transform .15s ease}
.ws-local-ai-diagnostic[open] .ws-local-ai-diagnostic-summary span{transform:rotate(90deg)}
.ws-local-ai-diagnostic-summary:focus-visible{outline:2px solid #2563EB;outline-offset:-2px}
.ws-local-ai-diagnostic-content{padding:0 12px 12px;min-width:0}
.ws-local-ai-diagnostic-title{font-size:12px;font-weight:700;margin-bottom:8px;color:#111827}
.ws-local-ai-diagnostic-scroll{max-height:min(42vh,360px);min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-gutter:stable}
.ws-local-ai-diagnostic-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;min-width:0}
.ws-local-ai-diagnostic-grid>div{min-width:0;padding:7px 8px;border:1px solid #E5E7EB;border-radius:8px;background:#F8F9FA}
.ws-local-ai-diagnostic-grid .wide{grid-column:1/-1}
.ws-local-ai-diagnostic-grid b{display:block;font-size:9px;text-transform:uppercase;letter-spacing:.04em;color:#6B7280;margin-bottom:2px}
.ws-local-ai-diagnostic-grid span{display:block;overflow-wrap:anywhere;color:#111827}
.ws-local-ai-diagnostic-copy{min-height:34px;margin-top:9px;border:1px solid #BFDBFE;border-radius:8px;padding:7px 10px;background:#EFF6FF;color:#1D4ED8;font:600 10px/1 var(--font,'Poppins',sans-serif);cursor:pointer}
.ws-local-ai-diagnostic-copy:hover{background:#DBEAFE}
.ws-local-ai-diagnostic-copy:focus-visible{outline:2px solid #2563EB;outline-offset:2px}
@media(max-width:520px){.ws-local-ai-diagnostic-grid{grid-template-columns:1fr}.ws-local-ai-diagnostic-grid .wide{grid-column:auto}}
`}</style>
  </details>;
}
