import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  iconColor?: string;
  iconBgColor?: string;
  onClick?: () => void;
  clickable?: boolean;
}

export default function StatsCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend = 'neutral',
  iconColor = 'text-primary',
  iconBgColor = 'bg-primary/10',
  onClick,
  clickable = false
}: StatsCardProps) {
  const getTrendColor = () => {
    switch (trend) {
      case 'up':
        return 'text-accent';
      case 'down':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  return (
    <div 
      className={`group bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 p-6 border border-transparent hover:border-primary/20 ${
        clickable ? 'cursor-pointer hover:scale-[1.02] hover:-translate-y-1 active:scale-[0.98]' : 'hover:scale-[1.01] hover:-translate-y-0.5'
      }`}
      onClick={clickable ? onClick : undefined}
      data-testid={clickable ? `clickable-${title.toLowerCase().replace(/\s+/g, '-')}` : `stats-${title.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 transition-colors duration-200 group-hover:text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-neutral-dark mt-1 transition-all duration-200 group-hover:text-primary">{value}</p>
          <p className={`text-sm font-medium mt-1 transition-colors duration-200 ${getTrendColor()}`}>
            {subtitle}
          </p>
        </div>
        <div className={`w-12 h-12 ${iconBgColor} rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-3`}>
          <Icon className={`w-6 h-6 ${iconColor} transition-transform duration-300 group-hover:scale-110`} />
        </div>
      </div>
    </div>
  );
}
