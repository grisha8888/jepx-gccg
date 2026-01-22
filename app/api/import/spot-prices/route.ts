import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { db, spotPrices, NewSpotPrice } from '@/lib/db';
import { parse } from 'csv-parse/sync';
import { eq } from 'drizzle-orm';

// Expected CSV columns for JEPX spot prices
// datetime, date, period_id, system_price, hokkaido_price, tohoku_price, tokyo_price,
// chuubu_price, hokuriku_price, kansai_price, chuugoku_price, shikoku_price, kyushu_price, contracted_volume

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
    const requiredColumns = ['datetime', 'date', 'period_id'];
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
