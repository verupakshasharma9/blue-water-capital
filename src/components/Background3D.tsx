import React, { useEffect, useState } from 'react';

export const Background3D: React.FC = () => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Calculate normalized mouse positions (-0.5 to 0.5)
      const x = (e.clientX / window.innerWidth) - 0.5;
      const y = (e.clientY / window.innerHeight) - 0.5;
      setMousePos({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  // Parallax translation values based on mouse position
  const glowTranslateX = mousePos.x * 45;
  const glowTranslateY = mousePos.y * 45;
  const bullTranslateX = mousePos.x * -20;
  const bullTranslateY = mousePos.y * -20;

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none z-0 bg-brand-black">
      {/* Deep Dark Ocean Layer */}
      <div className="absolute inset-0 bg-[#02040a] bg-gradient-to-b from-brand-black via-[#040816] to-[#010205] opacity-98" />

      {/* Moving Electric Blue & Cyan Ambient Lights */}
      <div 
        className="absolute top-[-25%] left-[-15%] w-[65%] h-[65%] rounded-full bg-brand-blue/8 blur-[130px] ambient-glow-1"
        style={{
          transform: `translate(${glowTranslateX}px, ${glowTranslateY}px)`,
          transition: 'transform 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        }}
      />
      <div 
        className="absolute bottom-[-15%] right-[-10%] w-[55%] h-[55%] rounded-full bg-brand-cyan/4 blur-[110px] ambient-glow-2"
        style={{
          transform: `translate(${glowTranslateX * -1.3}px, ${glowTranslateY * -1.3}px)`,
          transition: 'transform 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        }}
      />
      
      {/* Soft Neon Blue center glow */}
      <div className="absolute top-[30%] left-[25%] w-[40%] h-[40%] rounded-full bg-brand-neon/2 blur-[100px] animate-pulse-slow" />

      {/* Terminal grid overlay */}
      <div className="absolute inset-0 opacity-[0.015] bg-[linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] bg-[size:40px_40px]" />

      {/* Wall Street Bull Silhouette Watermark (Subtle Electric Blue) */}
      <div 
        className="absolute bottom-[2%] left-[1%] w-[90%] max-w-[650px] aspect-[4/3] opacity-[0.018] select-none pointer-events-none transition-transform duration-700 ease-out"
        style={{
          transform: `translate(${bullTranslateX}px, ${bullTranslateY}px) scale(1.03)`,
        }}
      >
        <svg 
          viewBox="0 0 800 600" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg" 
          className="w-full h-full text-brand-blue animate-float"
        >
          <path 
            d="M 680 180 
               C 690 190, 710 200, 720 180 
               C 730 160, 680 100, 640 120 
               C 600 140, 560 180, 530 190 
               C 490 200, 440 180, 390 170 
               C 340 160, 310 180, 270 210 
               C 230 240, 200 280, 160 330 
               C 120 380, 80 430, 90 470 
               C 100 510, 150 510, 180 470 
               C 210 430, 250 370, 270 350 
               C 290 330, 320 310, 360 300 
               C 400 290, 430 310, 450 340 
               C 470 370, 480 430, 490 480 
               C 500 530, 520 540, 540 500 
               C 560 460, 570 410, 580 370 
               C 595 330, 620 290, 650 260 
               C 680 230, 700 210, 730 200 
               C 760 190, 790 195, 780 220 
               C 770 245, 740 280, 720 310 
               C 700 340, 690 380, 710 440 
               C 725 485, 740 500, 750 490 
               C 760 480, 765 440, 770 420 
               C 775 400, 790 395, 785 415 
               C 775 450, 775 500, 755 520 
               C 735 540, 705 520, 690 470 
               C 675 420, 680 375, 685 345 
               C 690 315, 650 285, 625 315 
               C 600 345, 590 410, 575 470 
               C 560 530, 535 555, 510 540 
               C 485 525, 470 495, 460 430 
               C 450 365, 435 325, 395 335 
               C 355 345, 305 390, 275 445 
               C 245 500, 215 545, 175 550 
               C 135 555, 95 530, 75 480 
               C 55 430, 70 360, 105 300 
               C 140 240, 190 190, 240 155 
               C 290 120, 360 100, 440 105 
               C 520 110, 580 135, 630 110 
               C 660 95, 695 70, 700 90 
               C 705 110, 670 150, 680 180 Z" 
            stroke="currentColor" 
            strokeWidth="2.5" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />
          <path 
            d="M 520 195 L 480 235 L 500 245 L 545 205 Z" 
            stroke="currentColor" 
            strokeWidth="1.5" 
          />
          <circle cx="630" cy="160" r="4" fill="currentColor" opacity="0.6" />
        </svg>
      </div>

      {/* Floating Ocean-Blue Sparkles/Particles */}
      <div className="absolute inset-0">
        {[...Array(25)].map((_, i) => {
          const size = Math.random() * 2 + 1;
          const left = Math.random() * 100;
          const top = Math.random() * 100;
          const delay = Math.random() * 10;
          const duration = Math.random() * 7 + 8;
          const isCyan = Math.random() > 0.5;

          return (
            <div
              key={i}
              className={`absolute rounded-full ${isCyan ? 'bg-brand-cyan/15' : 'bg-brand-blue/15'}`}
              style={{
                width: `${size}px`,
                height: `${size}px`,
                left: `${left}%`,
                top: `${top}%`,
                animation: `float ${duration}s ease-in-out infinite`,
                animationDelay: `${delay}s`,
                boxShadow: `0 0 10px ${isCyan ? 'rgba(0, 240, 255, 0.3)' : 'rgba(0, 82, 255, 0.3)'}`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
