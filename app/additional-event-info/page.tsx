'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { EventInput, createEvent } from '@/lib/supabase/events';

export default function AdditionalEventInfo() {
  const [eventData, setEventData] = useState<EventInput | null>(null);
  const [formData, setFormData] = useState<EventInput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Get event data from sessionStorage
    const storedData = sessionStorage.getItem('eventData');
    
    if (storedData) {
      try {
        const parsedData = JSON.parse(storedData) as EventInput;
        setEventData(parsedData);
        setFormData(parsedData);
      } catch (error) {
        console.error('Error parsing event data:', error);
        router.push('/');
      }
    } else {
      console.log('No event data found in sessionStorage, redirecting to home');
      router.push('/');
    }
    
    setIsLoading(false);
  }, [router]);

  const handleInputChange = (field: keyof EventInput, value: string | number | string[] | null) => {
    if (!formData) return;
    
    setFormData({
      ...formData,
      [field]: value
    });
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

  const handleSubmit = async () => {
    if (!formData) return;
    
    // Save to database first
    const saved = await saveEventToDatabase(formData);
    
    if (saved) {
      // Update sessionStorage with the new data
      sessionStorage.setItem('eventData', JSON.stringify(formData));
      
      // Navigate to matched-brands page
      router.push('/matched-brands');
    } else {
      // Handle save error - you might want to show an error message
      console.error('Failed to save event, but continuing to matched-brands');
      
      // Update sessionStorage anyway and continue
      sessionStorage.setItem('eventData', JSON.stringify(formData));
      router.push('/matched-brands');
    }
  };

  const handleSkip = () => {
    // Navigate to matched-brands page without updating data
    router.push('/matched-brands');
  };

  const handleBack = () => {
    router.push('/event-info');
  };

  const formatDateTimeForInput = (isoString: string | null): string => {
    if (!isoString) return '';
    
    try {
      const date = new Date(isoString);
      // Format for datetime-local input (YYYY-MM-DDTHH:MM)
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    } catch {
      return '';
    }
  };

  const handleDateTimeChange = (field: 'startTime' | 'endTime', value: string) => {
    if (!formData) return;
    
    const isoString = value ? new Date(value).toISOString() : null;
    handleInputChange(field, isoString);
  };

  const handleArrayChange = (field: 'otherHosts' | 'swagOrCash', value: string) => {
    if (!formData) return;
    
    const arrayValue = value.split(',').map(item => item.trim()).filter(item => item.length > 0);
    handleInputChange(field, arrayValue);
  };

  const FormField = ({ 
    label, 
    value, 
    onChange, 
    type = 'text', 
    placeholder, 
    isTextArea = false 
  }: {
    label: string;
    value: string | number;
    onChange: (value: string | number) => void;
    type?: string;
    placeholder?: string;
    isTextArea?: boolean;
  }) => (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-foreground">
        {label}
      </label>
      {isTextArea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          rows={3}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      )}
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-foreground border-t-transparent"></div>
      </div>
    );
  }

  if (!eventData || !formData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">No Event Data Found</h1>
          <button 
            onClick={() => router.push('/')}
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
              Complete Event Information
            </h1>
            <p className="mt-2 text-sm text-foreground/60">
              Fill in any missing details to get better brand matches. All fields are optional.
            </p>
          </div>
          <button 
            onClick={handleBack}
            className="px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
          >
            Back
          </button>
        </div>

        {/* Form */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Event Link */}
          <FormField
            label="Event Link"
            value={formData.eventLink || ''}
            onChange={(value) => handleInputChange('eventLink', value as string)}
            type="url"
            placeholder="https://example.com/event"
          />

          {/* Event Summary */}
          <FormField
            label="Event Summary"
            value={formData.eventSummary || ''}
            onChange={(value) => handleInputChange('eventSummary', value as string)}
            placeholder="Brief summary of your event"
          />

          {/* Event Description */}
          <div className="md:col-span-2">
            <FormField
              label="Event Description"
              value={formData.eventDescription || ''}
              onChange={(value) => handleInputChange('eventDescription', value as string)}
              placeholder="Detailed description of your event"
              isTextArea={true}
            />
          </div>

          {/* Venue Name */}
          <FormField
            label="Venue Name"
            value={formData.venueName || ''}
            onChange={(value) => handleInputChange('venueName', value as string)}
            placeholder="Name of the venue"
          />

          {/* Venue Type */}
          <FormField
            label="Venue Type"
            value={formData.venueType || ''}
            onChange={(value) => handleInputChange('venueType', value as string)}
            placeholder="e.g., Conference Center, Hotel, Park"
          />

          {/* Venue Address */}
          <div className="md:col-span-2">
            <FormField
              label="Venue Address"
              value={formData.venueAddress || ''}
              onChange={(value) => handleInputChange('venueAddress', value as string)}
              placeholder="Full address of the venue"
            />
          </div>

          {/* Start Time */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">
              Start Time
            </label>
            <input
              type="datetime-local"
              value={formatDateTimeForInput(formData.startTime)}
              onChange={(e) => handleDateTimeChange('startTime', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* End Time */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">
              End Time
            </label>
            <input
              type="datetime-local"
              value={formatDateTimeForInput(formData.endTime)}
              onChange={(e) => handleDateTimeChange('endTime', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Cost */}
          <FormField
            label="Cost"
            value={formData.cost}
            onChange={(value) => handleInputChange('cost', value as number)}
            type="number"
            placeholder="0"
          />

          {/* Participant Count */}
          <FormField
            label="Expected Participants"
            value={formData.participantCount || ''}
            onChange={(value) => handleInputChange('participantCount', value as number)}
            type="number"
            placeholder="Number of expected participants"
          />

          {/* Other Hosts */}
          <div className="md:col-span-2">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">
                Other Hosts
              </label>
              <input
                type="text"
                value={formData.otherHosts.join(', ')}
                onChange={(e) => handleArrayChange('otherHosts', e.target.value)}
                placeholder="Comma-separated list of other hosts"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-xs text-gray-500">Separate multiple hosts with commas</p>
            </div>
          </div>

          {/* Swag or Cash */}
          <div className="md:col-span-2">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">
                Offering (Swag, Cash, etc.)
              </label>
              <input
                type="text"
                value={formData.swagOrCash.join(', ')}
                onChange={(e) => handleArrayChange('swagOrCash', e.target.value)}
                placeholder="e.g., Swag, Cash, Prizes"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-xs text-gray-500">Separate multiple items with commas</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-4 pt-8 border-t border-foreground/10">
          <button
            onClick={handleSkip}
            disabled={isSaving}
            className="px-8 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Skip & Continue
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSaving}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSaving && (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            )}
            {isSaving ? 'Saving...' : 'Update & Continue to Brand Matching'}
          </button>
        </div>
      </div>
    </div>
  );
}
