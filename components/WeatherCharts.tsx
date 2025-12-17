"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import { WeatherData } from "@/lib/api";
import { format } from "date-fns";

interface WeatherChartsProps {
  itinerary: {
    weather: WeatherData;
    type: "start" | "waypoint" | "end";
    label?: string;
  }[];
  isDark?: boolean;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-card-border p-3 rounded-lg shadow-xl text-foreground">
        <p className="font-bold mb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} style={{ color: entry.color }} className="text-sm">
            {entry.name}: {entry.value}
            {entry.unit}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function WeatherCharts({ itinerary, isDark = true }: WeatherChartsProps) {
  // Colors based on theme (passed as prop or could be hook if using context)
  const gridColor = isDark ? "#2f4f3e" : "#bbf7d0";
  const axisColor = isDark ? "#94a3b8" : "#475569";
  const tempColor = isDark ? "#22c55e" : "#16a34a";
  const precipColor = "#3b82f6";
  const dotFill = isDark ? "#0f1c15" : "#ffffff";
  
  // Format data for Recharts
  const data = itinerary.map((item) => {
    const date = new Date(item.weather.time);
    return {
      time: format(date, "HH:mm"),
      fullDate: format(date, "MMM d, HH:mm"),
      temp: item.weather.temperature,
      precip: item.weather.precipitation_probability,
      label: item.label || format(date, "HH:mm"),
    };
  });

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Temperature Chart */}
      <div className="bg-card rounded-2xl shadow-lg border border-card-border p-4 lg:p-6">
        <h3 className="text-sm font-bold text-muted mb-4 uppercase tracking-wider flex justify-between items-center">
          <span>Temperature Trend (°C)</span>
          <span className="text-xs font-normal normal-case bg-primary/10 px-2 py-1 rounded text-primary border border-primary/20">
             Avg: {(data.reduce((acc, curr) => acc + curr.temp, 0) / data.length).toFixed(1)}°C
          </span>
        </h3>
        <div className="h-48 lg:h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 10, right: 30, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis 
                dataKey="time" 
                stroke={axisColor} 
                fontSize={12} 
                tickMargin={12}
                tick={{fill: axisColor}}
              />
              <YAxis 
                stroke={axisColor} 
                fontSize={12} 
                domain={['auto', 'auto']}
                tick={{fill: axisColor}}
                width={40}
              />
              <Tooltip 
                content={<CustomTooltip />} 
                cursor={{ stroke: tempColor, strokeWidth: 1 }}
              />
              <Line
                type="monotone"
                dataKey="temp"
                name="Temperature"
                unit="°C"
                stroke={tempColor}
                strokeWidth={3}
                dot={{ fill: dotFill, stroke: tempColor, strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, fill: tempColor, strokeWidth: 0 }}
                animationDuration={1500}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Precipitation Chart */}
      <div className="bg-card rounded-2xl shadow-lg border border-card-border p-4 lg:p-6">
        <h3 className="text-sm font-bold text-muted mb-4 uppercase tracking-wider flex justify-between items-center">
            <span>Precipitation Chance (%)</span>
            {data.some(d => d.precip > 30) && (
                <span className="text-xs font-normal normal-case bg-blue-500/10 px-2 py-1 rounded text-blue-500 border border-blue-500/20">
                    High rain chance
                </span>
            )}
        </h3>
        <div className="h-48 lg:h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 10, right: 30, left: 0, bottom: 5 }}
            >
              <defs>
                <linearGradient id="colorPrecip" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={precipColor} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={precipColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis 
                dataKey="time" 
                stroke={axisColor} 
                fontSize={12} 
                tickMargin={12}
                tick={{fill: axisColor}}
              />
              <YAxis 
                stroke={axisColor} 
                fontSize={12} 
                domain={[0, 100]}
                tick={{fill: axisColor}}
                width={40}
              />
              <Tooltip 
                content={<CustomTooltip />}
                cursor={{ stroke: precipColor, strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey="precip"
                name="Precipitation"
                unit="%"
                stroke={precipColor}
                fillOpacity={1}
                fill="url(#colorPrecip)"
                animationDuration={1500}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
