import { WeatherData, getWeatherDescription } from "@/lib/api";
import { 
  Cloud, 
  CloudDrizzle, 
  CloudFog, 
  CloudLightning, 
  CloudRain, 
  CloudSnow, 
  Sun, 
  CloudSun 
} from "lucide-react";
import clsx from "clsx";

interface WeatherCardProps {
  data: WeatherData;
  locationLabel?: string;
  isStart?: boolean;
  isEnd?: boolean;
}

const getWeatherIcon = (code: number) => {
  if (code === 0) return <Sun className="w-8 h-8 text-yellow-500" />;
  if (code >= 1 && code <= 3) return <CloudSun className="w-8 h-8 text-muted" />;
  if (code === 45 || code === 48) return <CloudFog className="w-8 h-8 text-muted" />;
  if (code >= 51 && code <= 55) return <CloudDrizzle className="w-8 h-8 text-blue-300" />;
  if (code >= 61 && code <= 67) return <CloudRain className="w-8 h-8 text-blue-500" />;
  if (code >= 71 && code <= 77) return <CloudSnow className="w-8 h-8 text-cyan-300" />;
  if (code >= 80 && code <= 82) return <CloudRain className="w-8 h-8 text-blue-600" />;
  if (code >= 95) return <CloudLightning className="w-8 h-8 text-purple-500" />;
  return <Cloud className="w-8 h-8 text-muted" />;
};

export default function WeatherCard({ data, locationLabel, isStart, isEnd }: WeatherCardProps) {
  const date = new Date(data.time);
  const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className={clsx(
        "flex items-center p-4 bg-card rounded-xl shadow-sm border border-card-border transition-transform",
        isStart ? "border-l-4 border-l-green-500 bg-green-500/10" : "",
        isEnd ? "border-l-4 border-l-red-500 bg-red-500/10" : "",
        !isStart && !isEnd ? "border-l-4 border-l-emerald-600/50" : ""
    )}>
      <div className="flex-shrink-0 mr-4">
        {getWeatherIcon(data.weather_code)}
      </div>
      
      <div className="flex-grow">
        <div className="flex justify-between items-start">
            <div>
                <p className="text-sm text-muted font-medium">
                    {locationLabel || timeString}
                </p>
                <p className="text-lg font-bold text-foreground">
                    {data.temperature}°C
                </p>
            </div>
            <div className="text-right">
                <p className="text-xs text-muted capitalize">
                    {getWeatherDescription(data.weather_code)}
                </p>
                <p className="text-xs text-primary font-medium mt-1">
                    {data.precipitation_probability}% Precip
                </p>
            </div>
        </div>
      </div>
    </div>
  );
}
