import React from 'react';
import { X } from 'lucide-react';
import { APPROVED_REFERENCES } from '../../data/references';

export const SourcesModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ backgroundColor: 'rgba(8, 12, 18, 0.82)', backdropFilter: 'blur(8px)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Sources and Licenses"
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] overflow-y-auto p-6 flex flex-col gap-5"
        style={{
          backgroundColor: 'var(--surface)',
          color: 'var(--ink)',
          borderRadius: 'var(--radius-panel)',
          border: '1px solid var(--border-strong)',
        }}
      >
        <div className="flex items-center justify-between pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <h2 className="font-display text-2xl font-semibold m-0">
            Approved References &amp; 3D Asset Licenses
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: 'var(--surface-2)',
              color: 'var(--ink)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div>
          <h3 className="font-mono-tech text-xs uppercase tracking-wider mb-2.5" style={{ color: 'var(--neural)' }}>
            Symposium References (Abstract)
          </h3>
          <ol className="list-decimal pl-6 flex flex-col gap-2 text-base" style={{ color: 'var(--ink-muted)' }}>
            {APPROVED_REFERENCES.map((ref) => (
              <li key={ref.id}>{ref.citation}</li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="font-mono-tech text-xs uppercase tracking-wider mb-2.5" style={{ color: 'var(--neural)' }}>
            3D Models, Decoders &amp; Fonts (Offline)
          </h3>
          <ul className="list-disc pl-6 flex flex-col gap-2 text-base" style={{ color: 'var(--ink-muted)' }}>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Segmented Human Brain (brain.glb + manifest.json):</strong>{' '}
              itayinbarr/brainproject derived from Z-Anatomy / BodyParts3D —{' '}
              <span className="font-semibold">CC BY-SA 4.0</span>.
            </li>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Draco Mesh Decoder:</strong> Three.js Draco glTF decoder —{' '}
              <span className="font-semibold">Apache-2.0</span>.
            </li>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Typography:</strong> Manrope, Inter &amp; IBM Plex Mono (self-hosted WOFF2) —{' '}
              <span className="font-semibold">SIL Open Font License 1.1</span>.
            </li>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Clinical Vignette Simulations:</strong> Procedural Three.js scenes
              (badged <em>Simulated</em> on screen).
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
