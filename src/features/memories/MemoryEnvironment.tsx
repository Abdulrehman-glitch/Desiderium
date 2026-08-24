import { useState, type CSSProperties, type SyntheticEvent } from 'react';

import { AddImageIcon, PoetryIcon, SparkIcon } from '../../shared/Icon';
import { defaultAdaptiveTheme, deriveAdaptiveTheme, type AdaptiveTheme } from './adaptive-theme';
import { sampleImageElement } from './image-sampling';
import type { MemoryRecord } from './memory-library';
import './memory-environment.css';

interface MemoryEnvironmentProps {
  readonly memory: MemoryRecord | null;
  readonly isLoading: boolean;
  readonly isImporting: boolean;
  readonly notice: string | null;
  readonly error: string | null;
  readonly onImport: () => void;
  readonly onNext: () => void;
  readonly onOpenPoetry: () => void;
}

interface ThemeState {
  readonly memoryId: string;
  readonly theme: AdaptiveTheme;
}

function themeStyles(theme: AdaptiveTheme): CSSProperties {
  return {
    '--memory-foreground': theme.foreground,
    '--memory-muted': theme.mutedForeground,
    '--memory-scrim': theme.scrimColor,
    '--memory-scrim-opacity': theme.scrimOpacity,
    '--memory-surface': theme.surfaceColor,
    '--memory-surface-opacity': theme.surfaceOpacity,
    '--memory-border': theme.borderColor,
    '--memory-ambient': theme.ambientColor,
  } as CSSProperties;
}

function formatImportDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Kept locally';
  }

  return `Kept ${new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)}`;
}

export function MemoryEnvironment({
  memory,
  isLoading,
  isImporting,
  notice,
  error,
  onImport,
  onNext,
  onOpenPoetry,
}: MemoryEnvironmentProps) {
  const [themeState, setThemeState] = useState<ThemeState | null>(null);
  const [brokenMemoryId, setBrokenMemoryId] = useState<string | null>(null);
  const theme =
    memory !== null && themeState?.memoryId === memory.id ? themeState.theme : defaultAdaptiveTheme;
  const imageIsBroken = memory !== null && brokenMemoryId === memory.id;

  function handleImageLoad(event: SyntheticEvent<HTMLImageElement>) {
    if (memory === null) {
      return;
    }

    setThemeState({
      memoryId: memory.id,
      theme: deriveAdaptiveTheme(sampleImageElement(event.currentTarget)),
    });
  }

  return (
    <section
      className="memory-environment"
      data-tone={theme.tone}
      style={themeStyles(theme)}
      aria-label="Memory environment"
    >
      {memory !== null && !imageIsBroken ? (
        <div className="memory-environment__image" key={memory.id}>
          <img
            src={memory.imageUrl}
            alt={`Resurfaced memory — ${memory.originalName}`}
            draggable="false"
            onLoad={handleImageLoad}
            onError={() => setBrokenMemoryId(memory.id)}
          />
        </div>
      ) : null}
      <div className="memory-environment__ambient" aria-hidden="true" />
      <div className="memory-environment__veil" aria-hidden="true" />

      <header className="memory-environment__header">
        <span className="memory-environment__wordmark">Desiderium</span>
        <button
          className="quiet-action quiet-action--labelled"
          type="button"
          onClick={onOpenPoetry}
          aria-label="Enter poetry"
        >
          <PoetryIcon />
          <span>Poetry</span>
        </button>
      </header>

      {isLoading ? (
        <div className="memory-environment__loading" role="status">
          <span aria-hidden="true" />
          Listening for a memory…
        </div>
      ) : null}

      {!isLoading && memory === null && !imageIsBroken ? (
        <div className="memory-empty">
          <p className="memory-empty__eyebrow">A place for what you noticed</p>
          <h1>Begin with a photograph.</h1>
          <p>
            Choose skies, streets, people, or passing light. Desiderium will keep a private copy
            here and bring it back another day.
          </p>
          <button
            className="memory-empty__action"
            type="button"
            onClick={onImport}
            disabled={isImporting}
          >
            <AddImageIcon />
            <span>{isImporting ? 'Adding photographs…' : 'Add photographs'}</span>
          </button>
        </div>
      ) : null}

      {imageIsBroken ? (
        <div className="memory-problem" role="alert">
          <p>This memory could not be displayed.</p>
          <div className="memory-problem__actions">
            <button type="button" onClick={onNext}>
              Try another memory
            </button>
            <button type="button" onClick={onImport} disabled={isImporting}>
              {isImporting ? 'Adding photographs…' : 'Add photographs'}
            </button>
          </div>
        </div>
      ) : null}

      {memory !== null && !imageIsBroken ? (
        <footer className="memory-environment__footer">
          <div className="memory-caption">
            <span>{formatImportDate(memory.importedAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{memory.originalName}</span>
          </div>
          <div className="memory-actions" aria-label="Memory actions">
            <button
              className="quiet-action"
              type="button"
              onClick={onImport}
              aria-label="Add photographs"
              disabled={isImporting}
            >
              <AddImageIcon />
            </button>
            <button
              className="quiet-action quiet-action--labelled"
              type="button"
              onClick={onNext}
              aria-label="Another memory"
            >
              <SparkIcon />
              <span>Another memory</span>
            </button>
          </div>
        </footer>
      ) : null}

      <div className="memory-environment__announcer" aria-live="polite" aria-atomic="true">
        {error}
      </div>
      {notice !== null ? (
        <div className="memory-environment__notice" role="status">
          {notice}
        </div>
      ) : null}
      {error !== null ? (
        <div className="memory-environment__error" role="alert">
          {error}
        </div>
      ) : null}
    </section>
  );
}
