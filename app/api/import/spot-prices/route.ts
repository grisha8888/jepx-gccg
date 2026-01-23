import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { db, spotPrices, NewSpotPrice } from '@/lib/db';
import { parse } from 'csv-parse/sync';
import { eq } from 'drizzle-orm';

// Expected CSV columns for JEPX spot prices
// Supports flexible header formats (case-insensitive, various naming conventions)

interface CsvRow {
  datetime: string;
  date: string;
  period_id: string;
  system_price?: string;
  hokkaido_price?: string;
  tohoku_price?: string;
  tokyo_price?: string;
  chuubu_price?: string;
  hokuriku_price?: string;
  kansai_price?: string;
  chuugoku_price?: string;
  shikoku_price?: string;
  kyushu_price?: string;
  contracted_volume?: string;
}

// Header mapping for flexible CSV import
const HEADER_MAPPINGS: Record<string, string> = {
  // datetime variations
  'datetime': 'datetime',
  'date_time': 'datetime',
  // date variations
  'date': 'date',
  // period_id variations
  'period_id': 'period_id',
  'periodid': 'period_id',
  'period': 'period_id',
  // system price variations
  'system_price': 'system_price',
  'systemprice': 'system_price',
  'system price': 'system_price',
  'system price yen/kwh': 'system_price',
  // regional price variations (hokkaido)
  'hokkaido_price': 'hokkaido_price',
  'hokkaido': 'hokkaido_price',
  'hokkaido yen/kwh': 'hokkaido_price',
  // tohoku
  'tohoku_price': 'tohoku_price',
  'tohoku': 'tohoku_price',
  'tohoku yen/kwh': 'tohoku_price',
  // tokyo
  'tokyo_price': 'tokyo_price',
  'tokyo': 'tokyo_price',
  'tokyo yen/kwh': 'tokyo_price',
  // chuubu
  'chuubu_price': 'chuubu_price',
  'chuubu': 'chuubu_price',
  'chuubu yen/kwh': 'chuubu_price',
  // hokuriku
  'hokuriku_price': 'hokuriku_price',
  'hokuriku': 'hokuriku_price',
  'hokuriku yen/kwh': 'hokuriku_price',
  // kansai
  'kansai_price': 'kansai_price',
  'kansai': 'kansai_price',
  'kansai yen/kwh': 'kansai_price',
  // chuugoku
  'chuugoku_price': 'chuugoku_price',
  'chuugoku': 'chuugoku_price',
  'chuugoku yen/kwh': 'chuugoku_price',
  // shikoku
  'shikoku_price': 'shikoku_price',
  'shikoku': 'shikoku_price',
  'shikoku yen/kwh': 'shikoku_price',
  // kyushu
  'kyushu_price': 'kyushu_price',
  'kyushu': 'kyushu_price',
  'kyushu yen/kwh': 'kyushu_price',
  // contracted volume
  'contracted_volume': 'contracted_volume',
  'contractedvolume': 'contracted_volume',
  'contracted volume': 'contracted_volume',
  'contracted volume kwh': 'contracted_volume',
};

// Normalize a single header to standard format
function normalizeHeader(header: string): string {
  const normalized = header.toLowerCase().trim();
  return HEADER_MAPPINGS[normalized] || normalized;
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

function parsePrice(value: string | undefined): string | null {
  if (!value || value.trim() === '') return null;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? null : parsed.toString();
}

function parseVolume(value: string | undefined): number | null {
  if (!value || value.trim() === '') return null;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? null : parsed;
}

export async function POST(request: NextRequest) {
  const { error, user } = await requireAuth();
  if (error) return error;

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const overwriteStr = formData.get('overwrite') as string | null;
    const overwrite = overwriteStr === 'true';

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

    // Normalize headers to standard format (handles case variations and different naming)
    const records: CsvRow[] = rawRecords.map(normalizeRecord);

    // Validate required columns exist (check normalized headers)
    const requiredColumns = ['datetime', 'date', 'period_id'];
    const firstRecord = records[0];
    const missingColumns = requiredColumns.filter(col => !(col in firstRecord) || !firstRecord[col as keyof CsvRow]);

    if (missingColumns.length > 0) {
      // Show what headers were found for debugging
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
    const spotPriceRecords: NewSpotPrice[] = [];
    const errors: string[] = [];

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const rowNum = i + 2; // +2 for header row and 1-based indexing

      // Validate required fields
      if (!row.datetime || !row.date || !row.period_id) {
        errors.push(`Row ${rowNum}: Missing required field(s)`);
        continue;
      }

      const periodId = parseInt(row.period_id, 10);
      if (isNaN(periodId) || periodId < 1 || periodId > 48) {
        errors.push(`Row ${rowNum}: Invalid period_id (must be 1-48)`);
        continue;
      }

      try {
        const record: NewSpotPrice = {
          datetime: new Date(row.datetime),
          date: row.date,
          periodId,
          systemPrice: parsePrice(row.system_price),
          hokkaidoPrice: parsePrice(row.hokkaido_price),
          tohokuPrice: parsePrice(row.tohoku_price),
          tokyoPrice: parsePrice(row.tokyo_price),
          chuubuPrice: parsePrice(row.chuubu_price),
          hokurikuPrice: parsePrice(row.hokuriku_price),
          kansaiPrice: parsePrice(row.kansai_price),
          chuugokuPrice: parsePrice(row.chuugoku_price),
          shikokuPrice: parsePrice(row.shikoku_price),
          kyushuPrice: parsePrice(row.kyushu_price),
          contractedVolume: parseVolume(row.contracted_volume),
        };
        spotPriceRecords.push(record);
      } catch (err) {
        errors.push(`Row ${rowNum}: Invalid datetime format`);
      }
    }

    if (spotPriceRecords.length === 0) {
      return NextResponse.json(
        {
          error: 'No valid records',
          message: 'No valid records could be parsed from the CSV',
          errors: errors.slice(0, 10) // Return first 10 errors
        },
        { status: 400 }
      );
    }

    // Insert records (with conflict handling based on overwrite option)
    let insertedCount = 0;
    let skippedCount = 0;
    let updatedCount = 0;

    // Process in batches to avoid overwhelming the database
    const batchSize = 100;
    for (let i = 0; i < spotPriceRecords.length; i += batchSize) {
      const batch = spotPriceRecords.slice(i, i + batchSize);

      try {
        if (overwrite) {
          // Delete existing records with matching datetimes, then insert
          for (const record of batch) {
            await db
              .delete(spotPrices)
              .where(eq(spotPrices.datetime, record.datetime));

            const result = await db
              .insert(spotPrices)
              .values(record)
              .returning({ id: spotPrices.id });

            if (result.length > 0) {
              updatedCount++;
            }
          }
        } else {
          // Use onConflictDoNothing to skip duplicate datetimes
          const result = await db
            .insert(spotPrices)
            .values(batch)
            .onConflictDoNothing({ target: spotPrices.datetime })
            .returning({ id: spotPrices.id });

          insertedCount += result.length;
          skippedCount += batch.length - result.length;
        }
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
      message: overwrite
        ? `Successfully processed ${spotPriceRecords.length} records (${updatedCount} overwritten)`
        : `Successfully processed ${spotPriceRecords.length} records`,
      stats: {
        totalRows: records.length,
        validRecords: spotPriceRecords.length,
        inserted: overwrite ? 0 : insertedCount,
        updated: overwrite ? updatedCount : 0,
        skipped: overwrite ? 0 : skippedCount, // Duplicates that were skipped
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
