import { useState } from 'react';

import { AddImageIcon, ArrowIcon } from '../../shared/Icon';
import type { MemoryRecord } from './memory-library';
import { describeDimensions, formatPhotographDate } from './memory-metadata';
import './library-surface.css';

interface LibrarySurfaceProps {
  readonly memories: readonly MemoryRecord[];
  readonly isImporting: boolean;
  readonly removingMemoryId: string | null;
  readonly notice: string | null;
  readonly error: string | null;
  readonly onClose: () => void;
  readonly onImport: () => void;
  readonly onRemove: (memoryId: string) => void;
}

export function LibrarySurface({
  memories,
  isImporting,
  removingMemoryId,
  notice,
  error,
  onClose,
  onImport,
  onRemove,
}: LibrarySurfaceProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<ReadonlySet<string>>(new Set());

  return (
    <section className="library-surface" role="region" aria-label="Photograph library">
      <header className="library-surface__header">
        <button type="button" onClick={onClose} aria-label="Return to memory">
          <ArrowIcon />
          <span>Memory</span>
        </button>
        <span className="library-surface__wordmark">Desiderium</span>
        <span className="library-surface__place">Library</span>
      </header>

      <div className="library-surface__content">
        <h1>Photographs in Desiderium</h1>
        {memories.length === 0 ? (
          <div className="library-surface__empty">
            <p>No photographs are kept here.</p>
            <button type="button" onClick={onImport} disabled={isImporting}>
              <AddImageIcon />
              <span>{isImporting ? 'Choosing…' : 'Choose photographs'}</span>
            </button>
          </div>
        ) : (
          <ol className="library-ledger">
            {memories.map((memory) => {
              const imageIsBroken = brokenIds.has(memory.id);
              const isConfirming = confirmingId === memory.id;
              const isRemoving = removingMemoryId === memory.id;
              return (
                <li className="library-entry" key={memory.id}>
                  <div className="library-entry__image">
                    {!imageIsBroken ? (
                      <img
                        src={memory.imageUrl}
                        alt={memory.originalName}
                        onError={() => setBrokenIds((current) => new Set([...current, memory.id]))}
                      />
                    ) : (
                      <span>Managed copy unavailable</span>
                    )}
                  </div>
                  <div className="library-entry__record">
                    <h2>{memory.originalName}</h2>
                    <p>{formatPhotographDate(memory.capturedAt, memory.importedAt)}</p>
                    <p>{describeDimensions(memory.width, memory.height, memory.orientation)}</p>
                  </div>
                  <div className="library-entry__stewardship">
                    {isConfirming ? (
                      <div
                        className="library-entry__confirmation"
                        role="group"
                        aria-label="Confirm removal"
                      >
                        <p>Your original photograph will not be changed.</p>
                        <div>
                          <button type="button" onClick={() => setConfirmingId(null)}>
                            Keep
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemove(memory.id)}
                            disabled={isRemoving}
                          >
                            {isRemoving ? 'Removing…' : 'Remove from Desiderium'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        className="library-entry__remove"
                        type="button"
                        onClick={() => setConfirmingId(memory.id)}
                        aria-label={`Remove ${memory.originalName} from Desiderium`}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {memories.length > 0 ? (
          <button
            className="library-surface__add"
            type="button"
            onClick={onImport}
            disabled={isImporting}
          >
            <AddImageIcon />
            <span>{isImporting ? 'Choosing…' : 'Choose more photographs'}</span>
          </button>
        ) : null}
        {notice !== null ? (
          <p className="library-surface__notice" role="status">
            {notice}
          </p>
        ) : null}
        {error !== null ? (
          <p className="library-surface__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
