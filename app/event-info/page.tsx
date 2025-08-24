'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { EventInput, createEvent } from '@/lib/supabase/events';

export default function EventInfo() {
  const [eventData, setEventData] = useState<EventInput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Get event data from sessionStorage
    const storedData = sessionStorage.getItem('eventData');
    
    if (storedData) {
      try {
        const parsedData = JSON.parse(storedData) as EventInput;
        console.log('=== EVENT INFO LOADED ===');
        console.log('Raw JSON:', storedData);
        console.log('========================');
        setEventData(parsedData);
      } catch (error) {
        console.error('Error parsing event data:', error);
        router.push('/');
      }
    } else {
      console.log('No event data found in sessionStorage, redirecting to home');
      // No data found, redirect to home
      router.push('/');
    }
    
    setIsLoading(false);
  }, [router]);

  const formatDateTime = (isoString: string | null): string => {
    if (!isoString) return 'Not specified';
    
    try {
      const date = new Date(isoString);
      return date.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString; // Return original if parsing fails
    }
  };

  const formatCost = (cost: number): string => {
    if (cost === 0) return 'Free';
    return `$${cost.toFixed(2)}`;
  };

  const handleBack = () => {
    sessionStorage.removeItem('eventData');
    router.push('/');
  };

  const checkMissingFields = (data: EventInput): boolean => {
    // Check if any required fields are null or empty
    const fieldsToCheck = [
      data.eventLink,
      data.eventDescription,
      data.eventSummary,
      data.venueName,
      data.venueAddress,
      data.venueType,
      data.startTime,
      data.endTime,
      data.participantCount
    ];
    
    return fieldsToCheck.some(field => field === null || field === undefined || field === '');
  };

  const saveEventToDatabase = async (eventData: EventInput): Promise<boolean> => {
    setIsSaving(true);
    try {
      const result = await createEvent(eventData);
      if (result.error) {
        console.error('Error saving event:', result.error);
        // You might want to show a toast or alert here
        return false;
      }
      console.log('Event saved successfully:', result.data);
      return true;
    } catch (error) {
      console.error('Unexpected error saving event:', error);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleMatchBrands = async () => {
    if (!eventData) return;
    
    const hasMissingFields = checkMissingFields(eventData);
    
    if (hasMissingFields) {
      // Redirect to additional-event-info page to fill missing fields
      router.push('/additional-event-info');
    } else {
      // All fields are present, save to database then redirect to matched-brands page
      const saved = await saveEventToDatabase(eventData);
      if (saved) {
        router.push('/matched-brands');
      } else {
        // Handle save error - you might want to show an error message
        console.error('Failed to save event, but continuing to matched-brands');
        router.push('/matched-brands');
      }
    }
  };

  const InfoCard = ({ label, value, className = '' }: { label: string; value: React.ReactNode; className?: string }) => (
    <div className={`bg-foreground/5 rounded-lg p-4 ${className}`}>
      <div className="text-sm font-medium text-foreground/60 mb-2">{label}</div>
      <div className="text-foreground">{value}</div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-foreground border-t-transparent"></div>
      </div>
    );
  }

  if (!eventData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">No Event Data Found</h1>
          <button 
            onClick={handleBack}
            className="px-6 py-3 bg-foreground text-background rounded-lg hover:bg-foreground/90 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Event Information
            </h1>
            <p className="mt-2 text-sm text-foreground/60">
              Extracted event details from your input
            </p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={handleMatchBrands}
              disabled={isSaving}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSaving && (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
              )}
              {isSaving ? 'Saving...' : 'Match Brands'}
            </button>
            <button 
              onClick={handleBack}
              className="px-6 py-3 bg-foreground text-background rounded-lg hover:bg-foreground/90 transition-colors"
            >
              Analyze Another Event
            </button>
          </div>
        </div>

        {/* Event Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Event Summary */}
          {eventData.eventSummary && (
            <InfoCard 
              label="It sounds like you are hosting a" 
              value={
                <p className="leading-relaxed">{eventData.eventSummary}</p>
              }
              className="md:col-span-2"
            />
          )}

          {/* Event Link */}
          <InfoCard 
            label="Event Link" 
            value={
              eventData.eventLink ? (
                <a 
                  href={eventData.eventLink} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 underline break-all"
                >
                  {eventData.eventLink}
                </a>
              ) : (
                <span className="text-foreground/40 italic">Not provided</span>
              )
            }
            className="md:col-span-2"
          />

          {/* Event Description */}
          <InfoCard 
            label="Event Description" 
            value={
              eventData.eventDescription ? (
                <p className="leading-relaxed">{eventData.eventDescription}</p>
              ) : (
                <span className="text-foreground/40 italic">Not provided</span>
              )
            }
            className="md:col-span-2"
          />

          {/* Venue Information */}
          <InfoCard 
            label="Venue Name" 
            value={eventData.venueName || <span className="text-foreground/40 italic">Not specified</span>}
          />

          <InfoCard 
            label="Venue Type" 
            value={eventData.venueType || <span className="text-foreground/40 italic">Not specified</span>}
          />

          <InfoCard 
            label="Venue Address" 
            value={
              eventData.venueAddress ? (
                <address className="not-italic">{eventData.venueAddress}</address>
              ) : (
                <span className="text-foreground/40 italic">Not specified</span>
              )
            }
            className="md:col-span-2"
          />

          {/* Time Information */}
          <InfoCard 
            label="Start Time" 
            value={
              <time className="block">
                {formatDateTime(eventData.startTime)}
              </time>
            }
          />

          <InfoCard 
            label="End Time" 
            value={
              <time className="block">
                {formatDateTime(eventData.endTime)}
              </time>
            }
          />

          {/* Cost and Participants */}
          <InfoCard 
            label="Cost" 
            value={
              <span className={`font-semibold ${eventData.cost === 0 ? 'text-green-600 dark:text-green-400' : ''}`}>
                {formatCost(eventData.cost)}
              </span>
            }
          />

          <InfoCard 
            label="Expected Participants" 
            value={
              eventData.participantCount ? (
                <span className="font-medium">{eventData.participantCount.toLocaleString()}</span>
              ) : (
                <span className="text-foreground/40 italic">Not specified</span>
              )
            }
          />

          {/* Other Hosts */}
          <InfoCard 
            label="Other Hosts" 
            value={
              eventData.otherHosts && eventData.otherHosts.length > 0 ? (
                <ul className="space-y-1">
                  {eventData.otherHosts.map((host, index) => (
                    <li key={index} className="flex items-center">
                      <span className="w-2 h-2 bg-foreground/40 rounded-full mr-3 flex-shrink-0"></span>
                      {host}
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-foreground/40 italic">None specified</span>
              )
            }
            className="md:col-span-2"
          />

          {/* Swag or Cash */}
          <InfoCard 
            label="Offering" 
            value={
              eventData.swagOrCash && eventData.swagOrCash.length > 0 ? (
                <div className="flex gap-2">
                  {eventData.swagOrCash.map((item, index) => (
                    <span 
                      key={index} 
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        item === 'Swag' 
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                          : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      }`}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-foreground/40 italic">Not specified</span>
              )
            }
            className="md:col-span-2"
          />
        </div>

        {/* Footer */}
        <div className="text-center pt-8 border-t border-foreground/10">
          <p className="text-sm text-foreground/60">
            Event information extracted using AI. Please verify details independently.
          </p>
        </div>
      </div>
    </div>
  );
}
