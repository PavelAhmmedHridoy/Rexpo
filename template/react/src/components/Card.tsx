import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

interface CardHeaderProps {
  children: React.ReactNode;
}

interface CardContentProps {
  children: React.ReactNode;
}

interface CardFooterProps {
  children: React.ReactNode;
}

export function Card({ children, className = "" }: CardProps) {
  return (
    <div className={`bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200 ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ children }: CardHeaderProps) {
  return (
    <div className="px-6 py-4 border-b border-gray-100">
      {children}
    </div>
  );
}

export function CardContent({ children }: CardContentProps) {
  return (
    <div className="p-6">
      {children}
    </div>
  );
}

export function CardFooter({ children }: CardFooterProps) {
  return (
    <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
      {children}
    </div>
  );
}
