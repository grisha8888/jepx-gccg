import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { db, weather, NewWeather } from '@/lib/db';
import { parse } from 'csv-parse/sync';

// Expected CSV columns for weather data
// Supports flexible header formats (case-insensitive, various naming conventions)

interface CsvRow {
  date: string;
  sapporo_tmax?: string;
  sapporo_tmin?: string;
  sendai_tmax?: string;
  sendai_tmin?: string;
  tokyo_tmax?: string;
  tokyo_tmin?: string;
  nagoya_tmax?: string;
  nagoya_tmin?: string;
  kanazawa_tmax?: string;
  kanazawa_tmin?: string;
  osaka_tmax?: string;
  osaka_tmin?: string;
  hiroshima_tmax?: string;
  hiroshima_tmin?: string;
  matsuyama_tmax?: string;
  matsuyama_tmin?: string;
  fukuoka_tmax?: string;
  fukuoka_tmin?: string;
}

// Normalize header to standard format
// Handles various formats like "Sapporo_47412_TMax" -> "sapporo_tmax"
function normalizeHeader(header: string): string {
  const lower = header.toLowerCase().trim();

  // Handle datetime/date variations
  if (lower === 'datetime' || lower === 'date') {
    return 'date';
  }

  // Map city names with station IDs to simple format
  // Pattern: City_StationID_TMax/TMin -> city_tmax/city_tmin
  const cityMappings: Record<string, string> = {
    'sapporo': 'sapporo',
    'sendai': 'sendai',
    'tokyo': 'tokyo',
    'nagoya': 'nagoya',
    'kanazawa': 'kanazawa',
    'osaka': 'osaka',
    'hiroshima': 'hiroshima',
    'matsuyama': 'matsuyama',
    'fukuoka': 'fukuoka',
  };

  // Check for patterns like "sapporo_47412_tmax" or "sapporo_tmax" or "sapporotmax"
  for (const [city, normalizedCity] of Object.entries(cityMappings)) {
    if (lower.includes(city)) {
      if (lower.includes('tmax') || lower.includes('t_max') || lower.includes('max')) {
        return `${normalizedCity}_tmax`;
      }
      if (lower.includes('tmin') || lower.includes('t_min') || lower.includes('min')) {
        return `${normalizedCity}_tmin`;
      }
    }
  }

  return lower;
}

// Normalize all headers in a record
function normalizeRecord(record: Record<string, string>): CsvRow {
  const normalized: Record<string, string> = {};
  for (const [key, value] of Object.entries(record)) {
    const normalizedKey = normalizeHeader(key);
    normalized[normalizedKey] = value;
  }
  return normalized as unknown as CsvRow;
}

function parseTemperature(value: string | undefined): string | null {
  if (!value || value.trim() === '') return null;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? null : parsed.toString();
}

export async function POST(request: NextRequest) {
  const { error, user } = await requireAuth();
  if (error) return error;

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided', message: 'Please upload a CSV file' },
        { status: 400 }
      );
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { error: 'Invalid file type', message: 'Only CSV files are allowed' },
        { status: 400 }
      );
    }

    const csvContent = await file.text();

    let rawRecords: Record<string, string>[];
    try {
      rawRecords = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true,
      });
    } catch (parseError) {
      return NextResponse.json(
        { error: 'CSV parse error', message: 'Failed to parse CSV file. Please check the format.' },
        { status: 400 }
      );
    }

    if (rawRecords.length === 0) {
      return NextResponse.json(
        { error: 'Empty file', message: 'The CSV file contains no data rows' },
        { status: 400 }
      );
    }

    // Normalize headers to standard format
    const records: CsvRow[] = rawRecords.map(normalizeRecord);

    // Validate required columns exist (check normalized headers)
    const requiredColumns = ['date'];
    const firstRecord = records[0];
    const missingColumns = requiredColumns.filter(col => !(col in firstRecord) || !firstRecord[col as keyof CsvRow]);

    if (missingColumns.length > 0) {
      const foundHeaders = Object.keys(rawRecords[0]).join(', ');
      return NextResponse.json(
        {
          error: 'Missing columns',
          message: `CSV is missing required columns: ${missingColumns.join(', ')}. Found headers: ${foundHeaders}`
        },
        { status: 400 }
      );
    }

    // Transform CSV rows to database records
    const weatherRecords: NewWeather[] = [];
    const errors: string[] = [];

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const rowNum = i + 2; // +2 for header row and 1-based indexing

      // Validate required fields
      if (!row.date) {
        errors.push(`Row ${rowNum}: Missing required field(s)`);
        continue;
      }

      // Parse date - handle both "YYYY-MM-DD" and "YYYY-MM-DD HH:MM:SS" formats
      let dateStr = row.date;
      if (dateStr.includes(' ') || dateStr.includes('T')) {
        // Extract just the date part
        dateStr = dateStr.split(/[T ]/)[0];
      }

      try {
        const record: NewWeather = {
          date: dateStr,
          sapporoTmax: parseTemperature(row.sapporo_tmax),
          sapporoTmin: parseTemperature(row.sapporo_tmin),
          sendaiTmax: parseTemperature(row.sendai_tmax),
          sendaiTmin: parseTemperature(row.sendai_tmin),
          tokyoTmax: parseTemperature(row.tokyo_tmax),
          tokyoTmin: parseTemperature(row.tokyo_tmin),
          nagoyaTmax: parseTemperature(row.nagoya_tmax),
          nagoyaTmin: parseTemperature(row.nagoya_tmin),
          kanazawaTmax: parseTemperature(row.kanazawa_tmax),
          kanazawaTmin: parseTemperature(row.kanazawa_tmin),
          osakaTmax: parseTemperature(row.osaka_tmax),
          osakaTmin: parseTemperature(row.osaka_tmin),
          hiroshimaTmax: parseTemperature(row.hiroshima_tmax),
          hiroshimaTmin: parseTemperature(row.hiroshima_tmin),
          matsuyamaTmax: parseTemperature(row.matsuyama_tmax),
          matsuyamaTmin: parseTemperature(row.matsuyama_tmin),
          fukuokaTmax: parseTemperature(row.fukuoka_tmax),
          fukuokaTmin: parseTemperature(row.fukuoka_tmin),
        };
        weatherRecords.push(record);
      } catch (err) {
        errors.push(`Row ${rowNum}: Invalid date format`);
      }
    }

    if (weatherRecords.length === 0) {
      return NextResponse.json(
        {
          error: 'No valid records',
          message: 'No valid records could be parsed from the CSV',
          errors: errors.slice(0, 10) // Return first 10 errors
        },
        { status: 400 }
      );
    }

    // Insert records (with conflict handling - skip duplicates based on date)
    let insertedCount = 0;
    let skippedCount = 0;

    // Process in batches to avoid overwhelming the database
    const batchSize = 100;
    for (let i = 0; i < weatherRecords.length; i += batchSize) {
      const batch = weatherRecords.slice(i, i + batchSize);

      try {
        // Use onConflictDoNothing to skip duplicate dates
        const result = await db
          .insert(weather)
          .values(batch)
          .onConflictDoNothing({ target: weather.date })
          .returning({ id: weather.id });

        insertedCount += result.length;
        skippedCount += batch.length - result.length;
      } catch (dbError) {
        console.error('Database insert error:', dbError);
        return NextResponse.json(
          {
            error: 'Database error',
            message: 'Failed to insert records into database. Please check database connection.',
            partialInsert: insertedCount > 0 ? { inserted: insertedCount } : undefined
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully processed ${weatherRecords.length} records`,
      stats: {
        totalRows: records.length,
        validRecords: weatherRecords.length,
        inserted: insertedCount,
        skipped: skippedCount, // Duplicates that were skipped
        parseErrors: errors.length,
      },
      errors: errors.length > 0 ? errors.slice(0, 10) : undefined, // Return first 10 parse errors
    });

  } catch (err) {
    console.error('Import error:', err);
    return NextResponse.json(
      { error: 'Internal server error', message: 'An unexpected error occurred during import' },
      { status: 500 }
    );
  }
}
