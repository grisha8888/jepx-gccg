import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-utils';
import { db, spotPrices } from '@/lib/db';
import { parse } from 'csv-parse/sync';
import { and, gte, lte } from 'drizzle-orm';

interface CsvRow {
  datetime: string;
  date: string;
  period_id: string;
}

// POST /api/import/spot-prices/check-duplicates
// Checks for duplicate datetime values in the uploaded CSV
export async function POST(request: NextRequest) {
  const { error } = await requireAuth();
  if (error) return error;

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { error: 'Invalid file type' },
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
        { error: 'CSV parse error' },
        { status: 400 }
      );
    }

    if (records.length === 0) {
      return NextResponse.json(
        { error: 'Empty file' },
        { status: 400 }
      );
    }

    // Extract datetime values from CSV
    const csvDatetimes = records
      .map(r => r.datetime)
      .filter(d => d) // Remove empty values
      .map(d => new Date(d));

    // Check which datetimes already exist in the database
    const duplicates: string[] = [];
    const batchSize = 500;

    for (let i = 0; i < csvDatetimes.length; i += batchSize) {
      const batch = csvDatetimes.slice(i, i + batchSize);

      // Query for existing records with these datetimes
      const existing = await db
        .select({ datetime: spotPrices.datetime })
        .from(spotPrices)
        .where(
          and(
            gte(spotPrices.datetime, batch[0]),
            lte(spotPrices.datetime, batch[batch.length - 1])
          )
        );

      const existingDatetimes = new Set(
        existing.map(e => new Date(e.datetime).toISOString())
      );

      // Find duplicates in this batch
      for (const dt of batch) {
        if (existingDatetimes.has(dt.toISOString())) {
          duplicates.push(dt.toISOString());
        }
      }
    }

    return NextResponse.json({
      success: true,
      hasDuplicates: duplicates.length > 0,
      duplicateCount: duplicates.length,
      totalRecords: csvDatetimes.length,
      duplicateDatetimes: duplicates.slice(0, 10), // Return first 10 for preview
      allDuplicateDatetimes: duplicates,
    });

  } catch (err) {
    console.error('Duplicate check error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
