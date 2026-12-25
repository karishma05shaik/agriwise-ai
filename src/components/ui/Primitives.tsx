import React, { useState } from 'react';
import { Leaf } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147A4C] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer';
  const variants = {
    primary: 'bg-[#147A4C] text-white hover:bg-[#0F623C]',
    secondary: 'bg-white text-[#111F16] border border-[#CFDAD2] hover:bg-[#EEF4EF]',
    ghost: 'bg-transparent text-[#2B4234] hover:bg-[#E7F0EA]',
    danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C]',
  };
  const sizes = {
    sm: 'text-xs px-3 py-1.5 min-h-[34px]',
    md: 'text-sm px-4 py-2 min-h-[40px]',
    lg: 'text-sm px-5 py-2.5 min-h-[44px]',
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`bg-white border border-[#DCE5DE] rounded-xl ${className}`}>
      {children}
    </div>
  );
}

export function FieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-[#1D3225] mb-1.5">
      {children}
      {hint ? <span className="ml-2 text-xs font-normal text-[#566C5F]">{hint}</span> : null}
    </label>
  );
}

export function Input({ className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-lg border border-[#CED9D1] bg-white px-3.5 py-2.5 text-sm text-[#111F16] placeholder:text-[#74887B] focus:outline-none focus:ring-2 focus:ring-[#147A4C]/30 focus:border-[#147A4C] transition-colors ${className}`}
      {...props}
    />
  );
}

export function Select({ className = '', children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`w-full rounded-lg border border-[#CED9D1] bg-white px-3.5 py-2.5 text-sm text-[#111F16] focus:outline-none focus:ring-2 focus:ring-[#147A4C]/30 focus:border-[#147A4C] transition-colors ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-lg border border-[#CED9D1] bg-white px-3.5 py-2.5 text-sm text-[#111F16] placeholder:text-[#74887B] focus:outline-none focus:ring-2 focus:ring-[#147A4C]/30 focus:border-[#147A4C] transition-colors ${className}`}
      {...props}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-10 px-6 text-center">
      <p className="text-sm font-semibold text-[#182B20]">{title}</p>
      <p className="mt-1.5 text-sm text-[#546A5C] max-w-md mx-auto leading-relaxed">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EBF4EE] text-[#28593E] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Leaf className="w-7 h-7 opacity-70" />
        {fallbackTitle ? (
          <span className="mt-2 text-xs font-medium text-center">{fallbackTitle}</span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function decisionLabel(decision: string): { text: string; colorClass: string } {
  switch (decision) {
    case 'irrigate_now':
      return { text: 'Irrigate Today', colorClass: 'text-[#B45309]' };
    case 'light_irrigation':
      return { text: 'Light Irrigation', colorClass: 'text-[#0E7490]' };
    case 'postpone_rain':
      return { text: 'Postpone — Rain Expected', colorClass: 'text-[#147A4C]' };
    case 'not_needed':
      return { text: 'Not Needed', colorClass: 'text-[#147A4C]' };
    default:
      return { text: 'Monitor Soil', colorClass: 'text-[#4B5563]' };
  }
}

export function priorityLabel(priority: string): { text: string; colorClass: string } {
  switch (priority) {
    case 'urgent':
      return { text: 'Urgent', colorClass: 'text-[#B91C1C]' };
    case 'high':
      return { text: 'High', colorClass: 'text-[#B45309]' };
    case 'medium':
      return { text: 'Medium', colorClass: 'text-[#0F623C]' };
    default:
      return { text: 'Routine', colorClass: 'text-[#52675B]' };
  }
}
