"use client";

import { useEffect, useState } from "react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { cn } from "@/lib/utils";

interface EscarapelaChartProps {
  data?: { subject: string; score: number; fullMark: number }[];
  className?: string;
}

const mockData = [
  {
    subject: "Novedad",
    score: 4.2,
    fullMark: 5,
  },
  {
    subject: "Resolución",
    score: 3.8,
    fullMark: 5,
  },
  {
    subject: "Estilo",
    score: 4.5,
    fullMark: 5,
  },
];

export function EscarapelaChart({ data = mockData, className }: EscarapelaChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted || !data || data.length === 0) {
    return (
      <div className={cn("w-full h-full flex flex-col items-center justify-center p-4 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl min-h-[400px]", className)}>
        <h3 className="text-xl font-semibold mb-4 text-white/90">Análisis CPSS</h3>
        <div className="w-full h-[300px] flex items-center justify-center text-slate-500 text-sm">
          <div className="flex flex-col items-center gap-2">
            <div className="w-6 h-6 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
            <span>Cargando gráfico de Escarapela...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("w-full h-full flex flex-col items-center justify-center p-4 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl", className)}>
      <h3 className="text-xl font-semibold mb-4 text-white/90">Análisis CPSS</h3>
      
      {/* Container for Recharts must have defined sizes, ResponsiveContainer fills the parent */}
      <div className="w-full h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
            <PolarGrid className="stroke-white/20" />
            <PolarAngleAxis 
              dataKey="subject" 
              tick={{ fill: 'rgba(255, 255, 255, 0.8)', fontSize: 14, fontWeight: 500 }} 
            />
            <PolarRadiusAxis 
              angle={30} 
              domain={[0, 5]} 
              tick={{ fill: 'rgba(255, 255, 255, 0.5)', fontSize: 10 }}
              axisLine={false} 
            />
            <Radar
              name="Evaluación Media"
              dataKey="score"
              stroke="#6366f1"
              strokeWidth={3}
              fill="#6366f1"
              fillOpacity={0.4}
              dot={{ r: 4, fill: '#818cf8', strokeWidth: 2 }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                color: '#fff'
              }}
              itemStyle={{ color: '#818cf8' }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 flex gap-8 text-sm font-medium">
        {data.map((item) => (
          <div key={item.subject} className="flex flex-col items-center">
            <span className="text-white/60 text-xs uppercase tracking-wider">{item.subject}</span>
            <span className="text-indigo-400 text-lg font-semibold mt-1">
              {typeof item.score === "number" ? item.score.toFixed(1) : item.score}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

