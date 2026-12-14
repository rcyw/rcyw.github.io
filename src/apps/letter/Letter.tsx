import { useEffect, useRef, useState } from 'react';
import kitten from './kitten.jpg';
import rental from './rental.jpg';
import home from './home.jpg';
import './letter.css';

const photos = [
  { src: kitten, title: '小时候', alt: '小小的居居从门框旁探出头来' },
  {
    src: rental,
    title: '最后一间出租屋',
    alt: '居居并着两只前爪坐在门边，睁着金色的眼睛往里看',
  },
  {
    src: home,
    title: '我们自己的家',
    alt: '居居歪着头从门后看过来，一只前爪搭在门上',
  },
];

function Photographs() {
  const viewer = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const markFailed = (i: number) =>
    setFailed((prev) => ({ ...prev, [i]: true }));
  const photo = photos[index];
  const step = (delta: number) =>
    setIndex((current) => (current + delta + photos.length) % photos.length);

  return (
    <figure className="letter-photos">
      <div className="letter-prints">
        {photos.map(({ src, title, alt }, i) => (
          <button
            type="button"
            key={src}
            aria-label={`放大照片 · ${title}`}
            aria-haspopup="dialog"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              setIndex(i);
              viewer.current?.showModal();
            }}
          >
            {failed[i] ? (
              <span className="letter-missing">{title}</span>
            ) : (
              <img
                src={src}
                alt={alt}
                width={3}
                height={4}
                loading="lazy"
                onError={() => markFailed(i)}
              />
            )}
          </button>
        ))}
      </div>
      <dialog
        ref={viewer}
        className="letter-viewer"
        aria-label="居居的照片"
        onClick={(event) => {
          if (event.target === event.currentTarget) viewer.current?.close();
        }}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'ArrowLeft') step(-1);
          if (event.key === 'ArrowRight') step(1);
        }}
      >
        <button
          type="button"
          className="letter-viewer-close"
          aria-label="关闭照片"
          onClick={() => viewer.current?.close()}
        >
          ×
        </button>
        {failed[index] ? (
          <div className="letter-photo-error">
            <p role="alert">这张照片暂时没能打开。</p>
            <button
              type="button"
              onClick={() => {
                viewer.current?.focus({ preventScroll: true });
                setFailed((prev) => ({ ...prev, [index]: false }));
              }}
            >
              重新加载照片
            </button>
          </div>
        ) : (
          <img
            key={index}
            src={photo.src}
            alt={photo.alt}
            loading="lazy"
            onError={() => markFailed(index)}
          />
        )}
        <div className="letter-viewer-controls">
          <button type="button" aria-label="上一张" onClick={() => step(-1)}>
            ‹
          </button>
          <span aria-live="polite">{photo.title}</span>
          <button type="button" aria-label="下一张" onClick={() => step(1)}>
            ›
          </button>
        </div>
      </dialog>
      <figcaption>
        <span>从第一间出租屋，到我们自己的家，</span>
        <span>你一直都在门口。</span>
      </figcaption>
    </figure>
  );
}

export default function Letter({
  text,
  active = true,
}: {
  text: string;
  active?: boolean;
}) {
  const paper = useRef<HTMLElement>(null);
  useEffect(() => {
    if (active && !paper.current?.contains(document.activeElement)) {
      paper.current?.focus({ preventScroll: true });
    }
  }, [active]);

  return (
    <article
      className="letter-paper"
      lang="zh-CN"
      aria-label="给居居"
      tabIndex={0}
      ref={paper}
    >
      <div className="letter-page">
        <span className="letter-stamp" aria-hidden="true" />
        <h1>居居，</h1>
        {text
          .trim()
          .split(/\r?\n\r?\n/)
          .map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        <footer>
          永远爱你的爸爸妈妈
          <time dateTime="2026-12">2026 年 12 月</time>
        </footer>
        <Photographs />
      </div>
    </article>
  );
}
