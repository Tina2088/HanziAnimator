import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { HanziWriterInstance } from '../types';

interface HanziCanvasProps {
  character: string;
  onQuizComplete: (summary: { totalMistakes: number }) => void;
  onCorrectStroke: (data: { strokeNum: number; mistakesOnStroke: number }) => void;
  onMistake: (data: { strokeNum: number; mistakesOnStroke: number }) => void;
}

export interface HanziCanvasRef {
  animate: () => void;
  startQuiz: () => void;
  reset: () => void;
}

const HanziCanvas = forwardRef<HanziCanvasRef, HanziCanvasProps>(({ 
  character, 
  onQuizComplete, 
  onCorrectStroke, 
  onMistake 
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriterInstance | null>(null);

  useEffect(() => {
    if (!containerRef.current || !window.HanziWriter) return;

    // Clear previous instance content
    containerRef.current.innerHTML = '';

    // Create specific grid background (Tian Zi Ge)
    // Using SVG to draw the lines
    const size = 300;
    const svgBg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgBg.setAttribute('width', size.toString());
    svgBg.setAttribute('height', size.toString());
    svgBg.style.position = 'absolute';
    svgBg.style.top = '0';
    svgBg.style.left = '0';
    svgBg.style.zIndex = '-1';

    // Outer border
    const border = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    border.setAttribute('x', '0');
    border.setAttribute('y', '0');
    border.setAttribute('width', size.toString());
    border.setAttribute('height', size.toString());
    border.setAttribute('fill', '#fff');
    border.setAttribute('stroke', '#e2e8f0');
    border.setAttribute('stroke-width', '2');
    svgBg.appendChild(border);

    // Diagonal lines (dashed)
    const line1 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line1.setAttribute('x1', '0');
    line1.setAttribute('y1', '0');
    line1.setAttribute('x2', size.toString());
    line1.setAttribute('y2', size.toString());
    line1.setAttribute('stroke', '#cbd5e1');
    line1.setAttribute('stroke-width', '1');
    line1.setAttribute('stroke-dasharray', '5,5');
    svgBg.appendChild(line1);

    const line2 = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line2.setAttribute('x1', size.toString());
    line2.setAttribute('y1', '0');
    line2.setAttribute('x2', '0');
    line2.setAttribute('y2', size.toString());
    line2.setAttribute('stroke', '#cbd5e1');
    line2.setAttribute('stroke-width', '1');
    line2.setAttribute('stroke-dasharray', '5,5');
    svgBg.appendChild(line2);

    // Cross lines (solid or dashed, usually dashed for Tian Zi Ge internal lines)
    const hLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    hLine.setAttribute('x1', '0');
    hLine.setAttribute('y1', (size/2).toString());
    hLine.setAttribute('x2', size.toString());
    hLine.setAttribute('y2', (size/2).toString());
    hLine.setAttribute('stroke', '#cbd5e1');
    hLine.setAttribute('stroke-width', '1');
    hLine.setAttribute('stroke-dasharray', '5,5');
    svgBg.appendChild(hLine);

    const vLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    vLine.setAttribute('x1', (size/2).toString());
    vLine.setAttribute('y1', '0');
    vLine.setAttribute('x2', (size/2).toString());
    vLine.setAttribute('y2', size.toString());
    vLine.setAttribute('stroke', '#cbd5e1');
    vLine.setAttribute('stroke-width', '1');
    vLine.setAttribute('stroke-dasharray', '5,5');
    svgBg.appendChild(vLine);
    
    containerRef.current.appendChild(svgBg);


    writerRef.current = window.HanziWriter.create(containerRef.current, character, {
      width: size,
      height: size,
      padding: 20,
      showOutline: true,
      strokeAnimationSpeed: 1.5, // Slightly faster for better UX
      delayBetweenStrokes: 200,
      radicalColor: '#16a34a', // Green-600
      strokeColor: '#333333',
      outlineColor: '#ddd',
      showHintAfterMisses: 3,
      highlightOnVariation: true,
    });

    // Cleanup
    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [character]);

  useImperativeHandle(ref, () => ({
    animate: () => {
      writerRef.current?.cancelQuiz();
      writerRef.current?.showCharacter(); // Ensure visible before animating
      writerRef.current?.animateCharacter();
    },
    startQuiz: () => {
      writerRef.current?.hideCharacter();
      writerRef.current?.showOutline();
      writerRef.current?.quiz({
        onAlive: () => {}, // triggered on each frame
        onCorrectStroke: (data: any) => onCorrectStroke(data),
        onMistake: (data: any) => onMistake(data),
        onComplete: (summary: any) => onQuizComplete(summary),
      });
    },
    reset: () => {
        writerRef.current?.cancelQuiz();
        writerRef.current?.showCharacter();
        writerRef.current?.showOutline();
    }
  }));

  return (
    <div 
      className="relative mx-auto rounded-lg overflow-hidden bg-white shadow-lg border-4 border-green-100"
      style={{ width: '300px', height: '300px' }}
    >
      <div ref={containerRef} className="w-full h-full relative z-10" />
    </div>
  );
});

HanziCanvas.displayName = 'HanziCanvas';
export default HanziCanvas;
