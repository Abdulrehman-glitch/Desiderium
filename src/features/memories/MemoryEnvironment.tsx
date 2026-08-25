import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type SyntheticEvent,
} from 'react';

import { AddImageIcon, ArrowIcon, LibraryIcon, PoetryIcon } from '../../shared/Icon';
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
  readonly onOpenLibrary: () => void;
  readonly onOpenPoetry: () => void;
}

interface ThemeState {
  readonly memoryId: string;
  readonly theme: AdaptiveTheme;
}

function themeStyles(theme: AdaptiveTheme): CSSProperties {
  const { topLeft, topRight, bottomLeft, bottomRight } = theme.zones;
  return {
    '--memory-foreground': theme.foreground,
    '--memory-muted': theme.mutedForeground,
    '--memory-scrim': theme.scrimColor,
    '--memory-scrim-opacity': theme.scrimOpacity,
    '--memory-surface': theme.surfaceColor,
    '--memory-surface-opacity': theme.surfaceOpacity,
    '--memory-border': theme.borderColor,
    '--memory-ambient': theme.ambientColor,
    '--memory-tl-foreground': topLeft.foreground,
    '--memory-tl-scrim': topLeft.scrimColor,
    '--memory-tl-scrim-opacity': topLeft.scrimOpacity,
    '--memory-tr-foreground': topRight.foreground,
    '--memory-tr-scrim': topRight.scrimColor,
    '--memory-tr-scrim-opacity': topRight.scrimOpacity,
    '--memory-tr-surface': topRight.surfaceColor,
    '--memory-tr-surface-opacity': topRight.surfaceOpacity,
    '--memory-tr-border': topRight.borderColor,
    '--memory-bl-foreground': bottomLeft.foreground,
    '--memory-bl-muted': bottomLeft.mutedForeground,
    '--memory-bl-scrim': bottomLeft.scrimColor,
    '--memory-bl-scrim-opacity': bottomLeft.scrimOpacity,
    '--memory-br-foreground': bottomRight.foreground,
    '--memory-br-scrim': bottomRight.scrimColor,
    '--memory-br-scrim-opacity': bottomRight.scrimOpacity,
    '--memory-br-surface': bottomRight.surfaceColor,
    '--memory-br-surface-opacity': bottomRight.surfaceOpacity,
    '--memory-br-border': bottomRight.borderColor,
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
  onOpenLibrary,
  onOpenPoetry,
}: MemoryEnvironmentProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [themeState, setThemeState] = useState<ThemeState | null>(null);
  const [brokenMemoryId, setBrokenMemoryId] = useState<string | null>(null);
  const theme =
    memory !== null && themeState?.memoryId === memory.id ? themeState.theme : defaultAdaptiveTheme;
  const imageIsBroken = memory !== null && brokenMemoryId === memory.id;

  const updateTheme = useCallback(
    (image: HTMLImageElement) => {
      if (memory === null) {
        return;
      }

      setThemeState({
        memoryId: memory.id,
        theme: deriveAdaptiveTheme(sampleImageElement(image)),
      });
    },
    [memory],
  );

  useEffect(() => {
    const image = imageRef.current;
    if (image === null || typeof ResizeObserver === 'undefined') {
      return;
    }

    let animationFrame: number | null = null;
    const observer = new ResizeObserver(() => {
      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
      }
      animationFrame = requestAnimationFrame(() => {
        if (image.complete && image.naturalWidth > 0) {
          updateTheme(image);
        }
      });
    });
    observer.observe(image);

    return () => {
      observer.disconnect();
      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [updateTheme]);

  function handleImageLoad(event: SyntheticEvent<HTMLImageElement>) {
    updateTheme(event.currentTarget);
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
            ref={imageRef}
            crossOrigin="anonymous"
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
        <div className="memory-environment__header-actions">
          {memory !== null ? (
            <button
              className="quiet-action"
              type="button"
              onClick={onOpenLibrary}
              aria-label="Open photograph library"
            >
              <LibraryIcon />
            </button>
          ) : null}
          <button
            className="quiet-action quiet-action--labelled"
            type="button"
            onClick={onOpenPoetry}
            aria-label="Enter poetry"
          >
            <PoetryIcon />
            <span>Poetry</span>
          </button>
        </div>
      </header>

      {isLoading ? (
        <div className="memory-environment__loading" role="status">
          Opening your library
        </div>
      ) : null}

      {!isLoading && memory === null && !imageIsBroken ? (
        <div className="memory-empty">
          <h1>Begin with a photograph.</h1>
          <p>Desiderium keeps its own local copy.</p>
          <button
            className="memory-empty__action"
            type="button"
            onClick={onImport}
            disabled={isImporting}
          >
            <AddImageIcon />
            <span>{isImporting ? 'Choosing…' : 'Choose photographs'}</span>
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
              {isImporting ? 'Choosing…' : 'Choose photographs'}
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
              <ArrowIcon />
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
