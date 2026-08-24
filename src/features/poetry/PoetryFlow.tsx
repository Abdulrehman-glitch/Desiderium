import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type UIEvent,
} from 'react';

import { ArrowIcon } from '../../shared/Icon';
import { createPoetryOrder } from './ordering';
import { poems, type PoemRecord } from './poems';
import { desktopPoetrySourceOpener, type PoetrySourceOpener } from './source-opener';
import './poetry-flow.css';

const LAST_POEM_KEY = 'desiderium.last-poem';

interface PoetryFlowProps {
  readonly onClose: () => void;
  readonly random?: () => number;
  readonly openSource?: PoetrySourceOpener;
}

function readLastPoem(): string | null {
  try {
    return localStorage.getItem(LAST_POEM_KEY);
  } catch {
    return null;
  }
}

function rememberPoem(id: string) {
  try {
    localStorage.setItem(LAST_POEM_KEY, id);
  } catch {
    // The poetry flow remains usable when browser storage is unavailable.
  }
}

function orderedCollection(random: () => number): readonly PoemRecord[] {
  const recordsById = new Map(poems.map((poem) => [poem.id, poem]));
  return createPoetryOrder(
    poems.map((poem) => poem.id),
    readLastPoem(),
    random,
  ).flatMap((id) => {
    const poem = recordsById.get(id);
    return poem === undefined ? [] : [poem];
  });
}

export function PoetryFlow({
  onClose,
  random = Math.random,
  openSource = desktopPoetrySourceOpener,
}: PoetryFlowProps) {
  const orderedPoems = useMemo(() => orderedCollection(random), [random]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const viewportRef = useRef<HTMLElement>(null);
  const poemRefs = useRef<Array<HTMLElement | null>>([]);
  const threadStyle = {
    '--poetry-position': activeIndex / Math.max(1, orderedPoems.length - 1),
  } as CSSProperties;

  useEffect(() => {
    viewportRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const mostVisible = [...entries]
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => second.intersectionRatio - first.intersectionRatio)[0];
        const indexValue = mostVisible?.target.getAttribute('data-poem-index');
        if (indexValue === null || indexValue === undefined) {
          return;
        }

        const index = Number(indexValue);
        const poem = orderedPoems[index];
        if (Number.isInteger(index) && poem !== undefined) {
          setActiveIndex(index);
          rememberPoem(poem.id);
        }
      },
      { root: viewportRef.current, threshold: [0.55, 0.72, 0.9] },
    );
    poemRefs.current.forEach((element) => {
      if (element !== null) {
        observer.observe(element);
      }
    });

    return () => observer.disconnect();
  }, [orderedPoems]);

  function moveTo(index: number) {
    const nextIndex = Math.max(0, Math.min(orderedPoems.length - 1, index));
    const target = poemRefs.current[nextIndex];
    if (target === null || target === undefined) {
      return;
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    setActiveIndex(nextIndex);
    const poem = orderedPoems[nextIndex];
    if (poem !== undefined) {
      rememberPoem(poem.id);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      onClose();
      return;
    }

    const target = event.target;
    if (
      target instanceof Element &&
      target.closest('button, a, input, select, textarea, [role="button"]') !== null
    ) {
      return;
    }

    const nextKeys = ['ArrowDown', 'PageDown', ' '];
    const previousKeys = ['ArrowUp', 'PageUp'];

    if (nextKeys.includes(event.key)) {
      event.preventDefault();
      moveTo(activeIndex + 1);
    } else if (previousKeys.includes(event.key)) {
      event.preventDefault();
      moveTo(activeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      moveTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      moveTo(orderedPoems.length - 1);
    }
  }

  async function handleOpenSource(poem: PoemRecord) {
    setSourceError(null);
    try {
      await openSource(poem);
    } catch {
      setSourceError('The source could not be opened in your browser.');
    }
  }

  function handleScroll(event: UIEvent<HTMLElement>) {
    const viewportHeight = event.currentTarget.clientHeight;
    if (viewportHeight === 0) {
      return;
    }

    const index = Math.max(
      0,
      Math.min(orderedPoems.length - 1, Math.round(event.currentTarget.scrollTop / viewportHeight)),
    );
    if (index !== activeIndex) {
      setActiveIndex(index);
      const poem = orderedPoems[index];
      if (poem !== undefined) {
        rememberPoem(poem.id);
      }
    }
  }

  return (
    <section
      ref={viewportRef}
      className="poetry-flow"
      role="region"
      aria-label="Poetry"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onScroll={handleScroll}
    >
      <header className="poetry-flow__header">
        <button type="button" onClick={onClose} aria-label="Return to memory">
          <ArrowIcon />
          <span>Memory</span>
        </button>
        <span className="poetry-flow__wordmark">Desiderium</span>
        <span
          className="poetry-flow__count"
          aria-label={`Poem ${String(activeIndex + 1)} of ${String(orderedPoems.length)}`}
        >
          {String(activeIndex + 1).padStart(2, '0')}
          <i aria-hidden="true" />
          {String(orderedPoems.length).padStart(2, '0')}
        </span>
      </header>

      <div className="poetry-flow__thread" aria-hidden="true">
        <span style={threadStyle} />
      </div>

      {orderedPoems.map((poem, index) => (
        <article
          className="poetry-sheet"
          data-active={index === activeIndex}
          data-poem-index={index}
          key={poem.id}
          ref={(element) => {
            poemRefs.current[index] = element;
          }}
          aria-current={index === activeIndex ? 'true' : undefined}
        >
          <div className="poetry-piece">
            <p className="poetry-piece__urdu" lang="ur" dir="rtl">
              {poem.urdu.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
            <p className="poetry-piece__roman" lang="ur-Latn">
              {poem.romanUrdu.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
            <footer className="poetry-piece__attribution">
              <span>
                <b>{poem.poet.nameUrdu}</b>
                {poem.poet.name} · {poem.poet.lifespan}
              </span>
              <button
                className="poetry-piece__source"
                type="button"
                onClick={() => void handleOpenSource(poem)}
                title={`${poem.source.title}. ${poem.source.rightsNote}`}
              >
                Source
              </button>
            </footer>
          </div>
        </article>
      ))}

      <p className="poetry-flow__hint" aria-hidden="true">
        Scroll or use the arrow keys
      </p>
      {sourceError !== null ? (
        <p className="poetry-flow__source-error" role="alert">
          {sourceError}
        </p>
      ) : null}
    </section>
  );
}
