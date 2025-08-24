'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface EventData {
  eventLink: string | null;
  eventDescription: string | null;
  eventSummary: string | null;
  venueName: string | null;
  venueAddress: string | null;
  venueType: string | null;
  startTime: string | null;
  endTime: string | null;
  cost: number;
  otherHosts: string[];
  participantCount: number | null;
  swagOrCash: string[];
}

export default function Home() {
  const [eventInput, setEventInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [swagOrCash, setSwagOrCash] = useState<string[]>([]);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!eventInput.trim()) {
      setError('Please enter an event link or description');
      return;
    }

    if (swagOrCash.length === 0) {
      setError('Please select what you are offering (Swag, Cash, or both)');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/event-analyzer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ eventInput: eventInput.trim(), swagOrCash }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to analyze event');
      }

      if (result.success && result.data) {
        // Store the event data in sessionStorage and navigate to results page
        sessionStorage.setItem('eventData', JSON.stringify(result.data));
        router.push('/event-info');
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('Error analyzing event:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Event Scraper
          </h1>
          <p className="mt-2 text-sm text-foreground/60">
            Extract event information from event links or descriptions
          </p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            <textarea
              value={eventInput}
              onChange={(e) => setEventInput(e.target.value)}
              placeholder="Enter event link or description..."
              rows={6}
              className="w-full px-4 py-4 border border-foreground/20 rounded-lg bg-background text-foreground placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-foreground/20 focus:border-transparent text-base resize-vertical"
              disabled={isLoading}
            />
            
            {/* Swag or Cash Selection */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">
                What are you offering? <span className="text-red-500">*</span> (Select all that apply)
              </label>
              <div className="flex gap-4">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    value="Swag"
                    checked={swagOrCash.includes('Swag')}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSwagOrCash(prev => [...prev, 'Swag']);
                      } else {
                        setSwagOrCash(prev => prev.filter(item => item !== 'Swag'));
                      }
                    }}
                    className="w-4 h-4 text-foreground bg-background border-foreground/20 rounded focus:ring-foreground/20 focus:ring-2"
                    disabled={isLoading}
                  />
                  <span className="ml-2 text-sm text-foreground">Swag</span>
                </label>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    value="Cash"
                    checked={swagOrCash.includes('Cash')}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSwagOrCash(prev => [...prev, 'Cash']);
                      } else {
                        setSwagOrCash(prev => prev.filter(item => item !== 'Cash'));
                      }
                    }}
                    className="w-4 h-4 text-foreground bg-background border-foreground/20 rounded focus:ring-foreground/20 focus:ring-2"
                    disabled={isLoading}
                  />
                  <span className="ml-2 text-sm text-foreground">Cash</span>
                </label>
              </div>
            </div>

            {error && (
              <div className="text-red-500 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-800">
                {error}
              </div>
            )}
            
            <button 
              type="submit"
              disabled={isLoading || !eventInput.trim() || swagOrCash.length === 0}
              className="w-full px-6 py-3 bg-foreground text-background rounded-lg hover:bg-foreground/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-background border-t-transparent mr-2"></div>
                  Analyzing Event...
                </>
              ) : (
                'Scrape Event'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
