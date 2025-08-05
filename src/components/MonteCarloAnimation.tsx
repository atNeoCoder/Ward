'use client';

import { useEffect, useRef } from 'react';

const NUM_LINES = 10; // Количество симуляционных линий
const ANIMATION_DURATION = 2000; // 2 секунды на цикл

// Набор цветов для симуляционных линий
const COLORS = [
  '#38bdf8', '#818cf8', '#c084fc', '#f472b6', '#fb7185',
  '#fb923c', '#facc15', '#a3e635', '#4ade80', '#2dd4bf'
];

export const MonteCarloAnimation = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = canvas.width / dpr;
    const height = canvas.height / dpr;
    const midpointX = width / 3;
    const startY = height / 2;
    const numSegments = 12; // Увеличиваем количество сегментов для большей извилистости

    // --- Функция для генерации цепочки плавных кривых Безье ---
    const generateSegmentedBezierPath = (startX: number, startY: number, endX: number, endY: number, segments: number, maxDeviation: number) => {
      const path: {p1: {x:number, y:number}, cp1: {x:number, y:number}, cp2: {x:number, y:number}, p2: {x:number, y:number}}[] = [];
      let currentX = startX;
      let currentY = startY;

      const segmentWidth = (endX - startX) / segments;

      for (let i = 0; i < segments; i++) {
        const p1 = { x: currentX, y: currentY };
        
        const targetY = startY + (endY - startY) * ((i + 1) / segments);
        const p2_y = (i === segments - 1) ? endY : targetY + (Math.random() - 0.5) * maxDeviation;
        const p2_x = currentX + segmentWidth;
        const p2 = { x: p2_x, y: p2_y };

        const cp1 = { 
          x: p1.x + segmentWidth * 0.3, 
          y: p1.y + (Math.random() - 0.5) * 15 
        };
        const cp2 = { 
          x: p2.x - segmentWidth * 0.3, 
          y: p2.y + (Math.random() - 0.5) * 15 
        };

        path.push({ p1, cp1, cp2, p2 });

        currentX = p2.x;
        currentY = p2.y;
      }
      return path;
    };

    const generateAllPaths = () => ({
      history: generateSegmentedBezierPath(0, startY, midpointX, startY, numSegments, 15),
      simulations: Array.from({ length: NUM_LINES }, () => {
        const endY = startY + (Math.random() - 0.5) * (height * 0.9);
        return generateSegmentedBezierPath(midpointX, startY, width, endY, numSegments, 30);
      })
    });

    let allPaths = generateAllPaths();
    let startTime = Date.now();

    const draw = () => {
      const totalElapsed = Date.now() - startTime;
      const progress = totalElapsed / ANIMATION_DURATION;

      if (progress >= 1) {
        startTime = Date.now();
        allPaths = generateAllPaths();
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // --- Функция для отрисовки пути Безье ---
      const drawBezierPath = (path: any[], progress: number, color: string, lineWidth: number) => {
        const totalSegments = path.length;
        const currentSegmentF = progress * totalSegments;
        const currentSegmentI = Math.floor(currentSegmentF);
        const progressInSegment = currentSegmentF - currentSegmentI;

        ctx.beginPath();
        ctx.moveTo(path[0].p1.x, path[0].p1.y);

        for (let i = 0; i < totalSegments; i++) {
          if (i < currentSegmentI) {
            const s = path[i];
            ctx.bezierCurveTo(s.cp1.x, s.cp1.y, s.cp2.x, s.cp2.y, s.p2.x, s.p2.y);
          } else if (i === currentSegmentI) {
            const s = path[i];
            const t = progressInSegment;
            const B = (p0:any, p1:any, p2:any, p3:any) => ({
                x: Math.pow(1-t,3)*p0.x + 3*Math.pow(1-t,2)*t*p1.x + 3*(1-t)*t*t*p2.x + t*t*t*p3.x,
                y: Math.pow(1-t,3)*p0.y + 3*Math.pow(1-t,2)*t*p1.y + 3*(1-t)*t*t*p2.y + t*t*t*p3.y
            });
            const currentPoint = B(s.p1, s.cp1, s.cp2, s.p2);
            ctx.lineTo(currentPoint.x, currentPoint.y); // Рисуем до текущей точки на кривой
          }
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };

      // --- Фаза 1: Исторический график ---
      const historyProgress = Math.min(1, progress / 0.5);
      drawBezierPath(allPaths.history, historyProgress, '#64748b', 2);

      // --- Фаза 2: Симуляции и точка расхождения ---
      if (progress > 0.5) {
        // Точка-"искра" в месте расхождения
        const sparkProgress = Math.min(1, (progress - 0.5) / 0.2); // Быстро появляется
        ctx.beginPath();
        ctx.arc(midpointX, startY, 6 * sparkProgress, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(255, 255, 224, ${1 - sparkProgress})`; // Исчезающий светло-желтый
        ctx.shadowColor = '#fef08a';
        ctx.shadowBlur = 15 * sparkProgress;
        ctx.fill();
        ctx.shadowBlur = 0;

        const simulationProgress = (progress - 0.5) / 0.5;
        for (let i = 0; i < NUM_LINES; i++) {
          ctx.globalAlpha = 0.7;
          drawBezierPath(allPaths.simulations[i], simulationProgress, COLORS[i % COLORS.length], 1.5);
          ctx.globalAlpha = 1.0;
        }
      }

      // --- Фаза 3: Синяя точка ---
      if (progress > 0.95) {
        ctx.beginPath();
        ctx.arc(midpointX, startY, 5, 0, 2 * Math.PI);
        ctx.fillStyle = '#3b82f6';
        ctx.shadowColor = '#3b82f6';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '120px' }} />;
};