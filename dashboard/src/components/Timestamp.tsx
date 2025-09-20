import { useState, useEffect } from 'react';

interface TimestampProps {
  format?: 'date' | 'time' | 'datetime';
  date?: Date;
  className?: string;
}

export function Timestamp({ 
  format = 'time', 
  date = new Date(), 
  className = '' 
}: TimestampProps) {
  const [mounted, setMounted] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    // Set mounted to true after component mounts to avoid hydration mismatch
    setMounted(true);
    
    const updateTime = () => {
      const now = date instanceof Date ? date : new Date();
      
      // Use consistent locale and format options
      const options: Intl.DateTimeFormatOptions = {
        hour12: false, // Force 24-hour format to avoid server/client mismatch
        timeZone: 'UTC' // Use UTC to avoid timezone differences
      };

      let formattedTime = '';
      
      switch (format) {
        case 'date':
          formattedTime = now.toLocaleDateString('en-US', {
            ...options,
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          });
          break;
        case 'time':
          formattedTime = now.toLocaleTimeString('en-US', {
            ...options,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          });
          break;
        case 'datetime':
          formattedTime = now.toLocaleString('en-US', {
            ...options,
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          });
          break;
      }
      
      setCurrentTime(formattedTime);
    };

    // Update immediately
    updateTime();
    
    // Update every second for live timestamps
    let interval: NodeJS.Timeout | null = null;
    if (format === 'time' || format === 'datetime') {
      interval = setInterval(updateTime, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [format, date]);

  // Show loading state during hydration to prevent mismatch
  if (!mounted) {
    return (
      <span className={className}>
        Loading...
      </span>
    );
  }

  return (
    <span className={className} suppressHydrationWarning>
      {currentTime}
    </span>
  );
}

// Specific timestamp components for common use cases
export function LiveClock({ className = '' }: { className?: string }) {
  return <Timestamp format="time" className={className} />;
}

export function FormattedDate({ date, className = '' }: { date: Date | string; className?: string }) {
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <span className={className}>Loading...</span>;
  }

  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  // Ensure valid date
  if (isNaN(dateObj.getTime())) {
    return <span className={className}>Invalid date</span>;
  }
  
  return (
    <span className={className} suppressHydrationWarning>
      {dateObj.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      })}
    </span>
  );
}

export default Timestamp;