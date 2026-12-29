'use client';

import { useEffect, useRef, useState } from 'react';
import { paint, VIEW_H, VIEW_W, type Stories } from '@/lib/learn/stories/kit';

const LOAD: Record<string, () => Promise<Stories>> = {
  dsa: () => import('@/lib/learn/stories/dsa').then((m) => m.dsa),
  'system-design': () => import('@/lib/learn/stories/system-design').then((m) => m.systemDesign),
  sql: () => import('@/lib/learn/stories/sql').then((m) => m.sql),
  apis: () => import('@/lib/learn/stories/apis').then((m) => m.apis),
  microservices: () => import('@/lib/learn/stories/microservices').then((m) => m.microservices),
  networks: () => import('@/lib/learn/stories/networks').then((m) => m.networks),
  linux: () => import('@/lib/learn/stories/linux').then((m) => m.linux),
};

interface Props {
  story: [topic: string, lesson: string];
  title: string;
  step: number;
  /** ms since the step started. */
  clock: number;
  hits: Array<number | null>;
}

/** Draws an everyday story live on a canvas: no video file, sharp on every screen. */
export default function StoryView({ story: [topic, lesson], title, step, clock, hits }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stories, setStories] = useState<Stories | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    let alive = true;
    void LOAD[topic]?.().then((found) => alive && setStories(found));
    return () => {
      alive = false;
    };
  }, [topic]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) =>
      setWidth(Math.round(entry.contentRect.width * Math.min(2, window.devicePixelRatio || 1)))
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    const story = stories?.[lesson];
    if (!el || !ctx || !story || !width) return;
    if (el.width !== width) {
      el.width = width;
      el.height = Math.round((width * VIEW_H) / VIEW_W);
    }
    const family = getComputedStyle(el).fontFamily;
    paint(ctx, width, family, story, step, clock / 1000, hits.map((hit) => (hit === null ? -1 : (clock - hit) / 1000)));
  }, [stories, lesson, step, clock, hits, width]);

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={title}
      style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
      className="block w-full bg-[#1B1546]"
    />
  );
}
