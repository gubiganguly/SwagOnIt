import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import axios from 'axios';
import * as cheerio from 'cheerio';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Interface for extracted event data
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

/**
 * Extracts URLs from text input
 * @param text - Input text to search for URLs
 * @returns Array of found URLs
 */
function extractUrls(text: string): string[] {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  return text.match(urlRegex) || [];
}

/**
 * Scrapes webpage content using Cheerio
 * @param url - URL to scrape
 * @returns Scraped HTML content as text
 */
async function scrapeWebpage(url: string): Promise<string> {
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    const $ = cheerio.load(response.data);
    
    // Remove script and style elements
    $('script, style, nav, header, footer').remove();
    
    // Extract text content with better targeting for event pages
    let textContent = '';
    
    // Try to find specific content areas first (common patterns for event pages)
    const eventSelectors = [
      '[data-testid*="description"]',
      '[class*="description"]',
      '[class*="event-description"]',
      '[class*="event-details"]',
      '[class*="content"]',
      'main',
      'article',
      '.event-info',
      '.event-content'
    ];
    
    // Try each selector to find the most relevant content
    for (const selector of eventSelectors) {
      const element = $(selector);
      if (element.length > 0) {
        const selectorContent = element.text().trim();
        if (selectorContent.length > textContent.length) {
          textContent = selectorContent;
        }
      }
    }
    
    // If no specific content found, fall back to body but with better content extraction
    if (textContent.length < 100) {
      textContent = $('body').text();
    }
    
    // Clean up and limit content length for OpenAI (increased limit)
    textContent = textContent
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 15000); // Increased from 8000 to 15000 characters
    
    return textContent;
  } catch (error) {
    console.error('Web scraping error:', error);
    throw new Error('Failed to scrape webpage content');
  }
}

/**
 * Standardizes date format to MM/DD/YYYY HH:MM
 * @param dateString - Input date string in various formats
 * @returns Standardized date string or null if parsing fails
 */
function standardizeDate(dateString: string | null): string | null {
  if (!dateString) return null;
  
  try {
    const date = new Date(dateString);
    
    // Check if date is valid
    if (isNaN(date.getTime())) return null;
    
    // Format to MM/DD/YYYY HH:MM
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${month}/${day}/${year} ${hours}:${minutes}`;
  } catch (error) {
    console.error('Date parsing error:', error);
    return null;
  }
}

/**
 * Uses OpenAI to extract structured event data from text
 * @param content - Text content to analyze
 * @param sourceUrl - Original URL if scraped from web
 * @returns Extracted event data
 */
async function extractEventData(content: string, sourceUrl?: string, swagOrCash: string[] = []): Promise<EventData> {
  const systemPrompt = `You are an expert event information extractor. Analyze the provided text and extract event information in the exact JSON format specified. Be precise and only extract information that is clearly present.

Return a JSON object with these exact fields:
- eventLink: The main event URL (string or null)
- eventDescription: Complete detailed description of the event - include ALL available details, activities, agenda, and description text (string or null)
- eventSummary: A brief 2-sentence summary describing what the event is and what attendees can expect (e.g., "This is a networking happy hour for tech professionals. Attendees will enjoy drinks while making valuable industry connections.") (string or null)
- venueName: Name of the venue/location (string or null)
- venueAddress: Full address of venue (string or null)
- venueType: Type of venue (e.g., "restaurant", "park", "theater", "online") (string or null)
- startTime: Start date/time as a parseable date string (string or null)
- endTime: End date/time as a parseable date string (string or null)
- cost: Cost in dollars, 0 if free (number)
- otherHosts: List of additional hosts/organizers (array of strings)
- participantCount: Expected number of participants (number or null)

Important guidelines:
- For eventDescription: Extract the COMPLETE event description including all details, activities, what to expect, agenda items, and any other descriptive content. Do NOT truncate or summarize - include the full description as provided.
- For eventSummary: Create a brief 2-sentence summary that describes what the event is and what attendees can expect. Make it engaging and informative while staying concise.
- For dates/times, provide them in any clear format that JavaScript Date() can parse (e.g., "August 24, 2023 10:00 AM", "2023-08-24T10:00:00", "Aug 24 2023 10:00")
- If no year specified, assume current year (${new Date().getFullYear()})
- If no time specified, assume reasonable defaults (e.g., 12:00 PM for start time)
- For costs, extract numeric value only (no currency symbols)
- Set cost to 0 if event is free
- Only include information that is explicitly mentioned
- Return null for missing information
- Make reasonable inferences for venue types based on context`;

  const userPrompt = `${sourceUrl ? `Source URL: ${sourceUrl}\n\n` : ''}Event content to analyze:\n\n${content}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.1,
      response_format: { type: "json_object" }
    });

    const result = completion.choices[0].message.content;
    if (!result) {
      throw new Error('No response from OpenAI');
    }

    const parsedData = JSON.parse(result) as EventData;
    
    // Ensure required structure and defaults with date standardization
    return {
      eventLink: parsedData.eventLink || sourceUrl || null,
      eventDescription: parsedData.eventDescription || null,
      eventSummary: parsedData.eventSummary || null,
      venueName: parsedData.venueName || null,
      venueAddress: parsedData.venueAddress || null,
      venueType: parsedData.venueType || null,
      startTime: standardizeDate(parsedData.startTime),
      endTime: standardizeDate(parsedData.endTime),
      cost: typeof parsedData.cost === 'number' ? parsedData.cost : 0,
      otherHosts: Array.isArray(parsedData.otherHosts) ? parsedData.otherHosts : [],
      participantCount: parsedData.participantCount || null,
      swagOrCash: swagOrCash,
    };
  } catch (error) {
    console.error('OpenAI extraction error:', error);
    throw new Error('Failed to extract event data with AI');
  }
}

/**
 * Main processing function that handles both URL and text input
 * @param input - User input text
 * @returns Extracted event data
 */
async function processEventInput(input: string, swagOrCash: string[] = []): Promise<EventData> {
  // Step 1: Check if there are any URLs in the input
  const urls = extractUrls(input);
  
  if (urls.length > 0) {
    // Step 2: If URLs found, scrape the first one
    const primaryUrl = urls[0];
    console.log('Scraping URL:', primaryUrl);
    
    try {
      const scrapedContent = await scrapeWebpage(primaryUrl);
      console.log('Scraped content length:', scrapedContent.length);
      
      // Extract event data from scraped content
      return await extractEventData(scrapedContent, primaryUrl, swagOrCash);
    } catch (scrapeError) {
      console.warn('Web scraping failed, falling back to original input:', scrapeError);
      // If scraping fails, fall back to analyzing the original input
      return await extractEventData(input, undefined, swagOrCash);
    }
  } else {
    // Step 3: No URLs found, analyze the text directly
    console.log('No URLs found, analyzing text directly');
    return await extractEventData(input, undefined, swagOrCash);
  }
}

/**
 * POST endpoint handler
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const { eventInput, swagOrCash = [] } = body;

    // Validate input
    if (!eventInput || typeof eventInput !== 'string' || eventInput.trim().length === 0) {
      return NextResponse.json(
        { error: 'Event input is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    // Validate OpenAI API key
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      );
    }

    console.log('Processing event input:', eventInput.substring(0, 100) + '...');

    // Process the input and extract event data
    const eventData = await processEventInput(eventInput.trim(), swagOrCash);

    console.log('Successfully extracted event data');

    // Return the extracted data
    return NextResponse.json({
      success: true,
      data: eventData
    });

  } catch (error) {
    console.error('Event analyzer error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to analyze event information',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint handler for health check
 */
export async function GET() {
  return NextResponse.json({
    message: 'Event Analyzer API is running',
    status: 'healthy'
  });
}
