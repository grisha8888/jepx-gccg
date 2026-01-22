import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { db, demand, NewDemand } from '@/lib/db';
import { parse } from 'csv-parse/sync';

// Expected CSV columns for JEPX demand data
// datetime, date, hour, hokkaido, tohoku, tokyo, chuubu, hokuriku, kansai, chuugoku, shikoku, kyushu

interface CsvRow {
  datetime: string;
  date: string;
  hour: string;
  hokkaido?: string;
  tohoku?: string;
  tokyo?: string;
  chuubu?: string;
  hokuriku?: string;
  kansai?: string;
  chuugoku?: string;
  shikoku?: string;
  kyushu?: string;
}

function parseDemandValue(value: string | undefined): number | null {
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

    let records: CsvRow[];
    try {
      records = parse(csvContent, {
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

    if (records.length === 0) {
      return NextResponse.json(
        { error: 'Empty file', message: 'The CSV file contains no data rows' },
        { status: 400 }
      );
    }

    // Validate required columns exist
    const requiredColumns = ['datetime', 'date', 'hour'];
    const firstRecord = records[0];
    const missingColumns = requiredColumns.filter(col => !(col in firstRecord));

    if (missingColumns.length > 0) {
      return NextResponse.json(
        {
          error: 'Missing columns',
          message: `CSV is missing required columns: ${missingColumns.join(', ')}`
        },
        { status: 400 }
      );
    }

    // Transform CSV rows to database records
    const demandRecords: NewDemand[] = [];
    const errors: string[] = [];

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      const rowNum = i + 2; // +2 for header row and 1-based indexing

      // Validate required fields
      if (!row.datetime || !row.date || !row.hour) {
        errors.push(`Row ${rowNum}: Missing required field(s)`);
        continue;
      }

      const hour = parseInt(row.hour, 10);
      if (isNaN(hour) || hour < 0 || hour > 23) {
        errors.push(`Row ${rowNum}: Invalid hour (must be 0-23)`);
        continue;
      }

      try {
        const record: NewDemand = {
          datetime: new Date(row.datetime),
          date: row.date,
          hour,
          hokkaido: parseDemandValue(row.hokkaido),
          tohoku: parseDemandValue(row.tohoku),
          tokyo: parseDemandValue(row.tokyo),
          chuubu: parseDemandValue(row.chuubu),
          hokuriku: parseDemandValue(row.hokuriku),
          kansai: parseDemandValue(row.kansai),
          chuugoku: parseDemandValue(row.chuugoku),
          shikoku: parseDemandValue(row.shikoku),
          kyushu: parseDemandValue(row.kyushu),
        };
        demandRecords.push(record);
      } catch (err) {
        errors.push(`Row ${rowNum}: Invalid datetime format`);
      }
    }

    if (demandRecords.length === 0) {
      return NextResponse.json(
        {
          error: 'No valid records',
          message: 'No valid records could be parsed from the CSV',
          errors: errors.slice(0, 10) // Return first 10 errors
        },
        { status: 400 }
      );
    }

    // Insert records (with conflict handling - skip duplicates based on datetime)
    let insertedCount = 0;
    let skippedCount = 0;

    // Process in batches to avoid overwhelming the database
    const batchSize = 100;
    for (let i = 0; i < demandRecords.length; i += batchSize) {
      const batch = demandRecords.slice(i, i + batchSize);

      try {
        // Use onConflictDoNothing to skip duplicate datetimes
        const result = await db
          .insert(demand)
          .values(batch)
          .onConflictDoNothing({ target: demand.datetime })
          .returning({ id: demand.id });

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
      message: `Successfully processed ${demandRecords.length} records`,
      stats: {
        totalRows: records.length,
        validRecords: demandRecords.length,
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
