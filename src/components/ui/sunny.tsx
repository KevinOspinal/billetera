import { useId } from "react";
import { cn } from "@/lib/cn";

// El sol de Lúmina. `worried` cambia la sonrisa cuando hay algo que revisar.
export function Sunny({ className, worried = false }: { className?: string; worried?: boolean }) {
  const id = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={cn("shrink-0", className)}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fde047" />
          <stop offset="1" stopColor="#fb923c" />
        </linearGradient>
      </defs>
      <g className="origin-center animate-[spin_24s_linear_infinite]" stroke="#fbbf24" strokeWidth="7" strokeLinecap="round">
        {Array.from({ length: 10 }, (_, index) => (
          <path key={index} d={index % 2 ? "M50 7v5" : "M50 5v9"} transform={`rotate(${index * 36} 50 50)`} />
        ))}
      </g>
      <circle cx="50" cy="50" r="28" fill={`url(#${id})`} />
      <g fill="#7c2d12">
        <g className="origin-[50px_47px] animate-parpadeo">
          <circle cx="41" cy="47" r="3.2" />
          <circle cx="59" cy="47" r="3.2" />
        </g>
        <path d={worried ? "M44 60q6-4 12 0" : "M41 55q9 10 18 0"} fill="none" stroke="#7c2d12" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g fill="#f43f5e" opacity=".45">
        <circle cx="34" cy="54" r="4" />
        <circle cx="66" cy="54" r="4" />
      </g>
    </svg>
  );
}
