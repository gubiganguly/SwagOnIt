'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { EventInput } from '@/lib/supabase/events';

interface Brand {
  id: string;
  name: string;
  description: string;
  matchScore: number;
  category: string;
  logo?: string;
  website?: string;
  contactEmail?: string;
}

export default function MatchedBrands() {
  const [eventData, setEventData] = useState<EventInput | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Get event data from sessionStorage
    const storedData = sessionStorage.getItem('eventData');
    
    if (storedData) {
      try {
        const parsedData = JSON.parse(storedData) as EventInput;
        setEventData(parsedData);
        
        // Simulate brand matching based on event data
        const mockBrands = generateMockBrands(parsedData);
        setBrands(mockBrands);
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

  const generateMockBrands = (data: EventInput): Brand[] => {
    // This is a mock function - in a real app, this would be an API call
    const mockBrands: Brand[] = [
      {
        id: '1',
        name: 'TechCorp Solutions',
        description: 'Leading technology solutions provider specializing in enterprise software and developer tools.',
        matchScore: 95,
        category: 'Technology',
        website: 'https://techcorp.com',
        contactEmail: 'partnerships@techcorp.com'
      },
      {
        id: '2',
        name: 'DevTools Pro',
        description: 'Professional development tools and services for modern software teams.',
        matchScore: 88,
        category: 'Developer Tools',
        website: 'https://devtools.pro',
        contactEmail: 'events@devtools.pro'
      },
      {
        id: '3',
        name: 'CloudServe Inc',
        description: 'Cloud infrastructure and hosting services for businesses of all sizes.',
        matchScore: 82,
        category: 'Cloud Services',
        website: 'https://cloudserve.com',
        contactEmail: 'sponsorship@cloudserve.com'
      },
      {
        id: '4',
        name: 'StartupAccelerator',
        description: 'Supporting startups with funding, mentorship, and growth opportunities.',
        matchScore: 76,
        category: 'Business Services',
        website: 'https://startupaccelerator.com',
        contactEmail: 'partnerships@startupaccelerator.com'
      },
      {
        id: '5',
        name: 'FoodieDelight',
        description: 'Premium catering and event food services for corporate events.',
        matchScore: 70,
        category: 'Food & Beverage',
        website: 'https://foodiedelight.com',
        contactEmail: 'events@foodiedelight.com'
      }
    ];

    // Sort by match score (highest first)
    return mockBrands.sort((a, b) => b.matchScore - a.matchScore);
  };

  const handleBack = () => {
    router.push('/event-info');
  };

  const handleStartOver = () => {
    sessionStorage.removeItem('eventData');
    router.push('/');
  };

  const getMatchScoreColor = (score: number): string => {
    if (score >= 90) return 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900';
    if (score >= 80) return 'text-blue-600 bg-blue-100 dark:text-blue-400 dark:bg-blue-900';
    if (score >= 70) return 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900';
    return 'text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-900';
  };

  const BrandCard = ({ brand }: { brand: Brand }) => (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-foreground mb-2">{brand.name}</h3>
          <p className="text-sm text-foreground/70 mb-3">{brand.description}</p>
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
              {brand.category}
            </span>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-full text-sm font-medium ${getMatchScoreColor(brand.matchScore)}`}>
          {brand.matchScore}% match
        </div>
      </div>
      
      <div className="flex gap-3">
        {brand.website && (
          <a
            href={brand.website}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          >
            Visit Website
          </a>
        )}
        {brand.contactEmail && (
          <a
            href={`mailto:${brand.contactEmail}?subject=Partnership Opportunity - ${eventData?.eventSummary || 'Event'}`}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
          >
            Contact
          </a>
        )}
      </div>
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
            onClick={handleStartOver}
            className="px-6 py-3 bg-foreground text-background rounded-lg hover:bg-foreground/90 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Matched Brands
            </h1>
            <p className="mt-2 text-sm text-foreground/60">
              We found {brands.length} brands that match your event
            </p>
            {eventData.eventSummary && (
              <p className="mt-1 text-sm text-foreground/80">
                Event: {eventData.eventSummary}
              </p>
            )}
          </div>
          <div className="flex gap-3">
            <button 
              onClick={handleBack}
              className="px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Back to Event Info
            </button>
            <button 
              onClick={handleStartOver}
              className="px-6 py-3 bg-foreground text-background rounded-lg hover:bg-foreground/90 transition-colors"
            >
              Analyze New Event
            </button>
          </div>
        </div>

        {/* Match Summary */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Match Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {brands.filter(b => b.matchScore >= 90).length}
              </div>
              <div className="text-sm text-foreground/60">Excellent Matches</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {brands.filter(b => b.matchScore >= 80 && b.matchScore < 90).length}
              </div>
              <div className="text-sm text-foreground/60">Good Matches</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                {brands.filter(b => b.matchScore >= 70 && b.matchScore < 80).length}
              </div>
              <div className="text-sm text-foreground/60">Fair Matches</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-foreground">
                {brands.length}
              </div>
              <div className="text-sm text-foreground/60">Total Brands</div>
            </div>
          </div>
        </div>

        {/* Brand Cards */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-foreground">Recommended Brands</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {brands.map((brand) => (
              <BrandCard key={brand.id} brand={brand} />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center pt-8 border-t border-foreground/10">
          <p className="text-sm text-foreground/60">
            Brand matches are generated based on your event details. Contact brands directly for partnership opportunities.
          </p>
        </div>
      </div>
    </div>
  );
}
