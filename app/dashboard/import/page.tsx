'use client';

import { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Upload, FileText, CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react';

interface ImportResult {
  success: boolean;
  message: string;
  stats?: {
    totalRows: number;
    validRecords: number;
    inserted: number;
    skipped: number;
    parseErrors: number;
  };
  errors?: string[];
  error?: string;
}

export default function ImportPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setResult(null); // Clear previous result
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file && file.name.endsWith('.csv')) {
      setSelectedFile(file);
      setResult(null);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch('/api/import/spot-prices', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      setResult(data);
    } catch (error) {
      setResult({
        success: false,
        message: 'Network error. Please check your connection and try again.',
        error: 'Network error',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Data Import</h1>
        <p className="text-gray-500 mt-1">Import market data from CSV files</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-blue-500" />
            Import Spot Prices
          </CardTitle>
          <CardDescription>
            Upload a CSV file containing JEPX spot price data. The file should include columns for
            datetime, date, period_id, and regional prices.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* File Drop Zone */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors
              ${selectedFile
                ? 'border-blue-300 bg-blue-50'
                : 'border-gray-300 hover:border-gray-400 bg-gray-50'
              }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
              id="csv-upload"
            />

            {selectedFile ? (
              <div className="space-y-3">
                <FileText className="h-12 w-12 mx-auto text-blue-500" />
                <div>
                  <p className="font-medium text-gray-900">{selectedFile.name}</p>
                  <p className="text-sm text-gray-500">
                    {(selectedFile.size / 1024).toFixed(2)} KB
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleClearFile}>
                  Remove File
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <Upload className="h-12 w-12 mx-auto text-gray-400" />
                <div>
                  <p className="font-medium text-gray-700">
                    Drag and drop your CSV file here
                  </p>
                  <p className="text-sm text-gray-500">or</p>
                </div>
                <label htmlFor="csv-upload">
                  <Button variant="outline" asChild>
                    <span className="cursor-pointer">Browse Files</span>
                  </Button>
                </label>
              </div>
            )}
          </div>

          {/* Expected Format Info */}
          <div className="bg-gray-50 rounded-lg p-4 text-sm">
            <p className="font-medium text-gray-700 mb-2">Expected CSV Format:</p>
            <div className="bg-white rounded border p-3 font-mono text-xs overflow-x-auto">
              <p className="text-gray-600">datetime,date,period_id,system_price,hokkaido_price,tohoku_price,tokyo_price,chuubu_price,hokuriku_price,kansai_price,chuugoku_price,shikoku_price,kyushu_price,contracted_volume</p>
              <p className="text-gray-500 mt-1">2024-01-01T00:00:00+09:00,2024-01-01,1,15.50,16.00,15.80,...</p>
            </div>
            <p className="text-gray-500 mt-2">
              Required columns: datetime, date, period_id. Regional prices and volume are optional.
            </p>
          </div>

          {/* Upload Button */}
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || isUploading}
            className="w-full"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Upload and Import
              </>
            )}
          </Button>

          {/* Results Display */}
          {result && (
            <div
              className={`rounded-lg p-4 ${
                result.success
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-red-50 border border-red-200'
              }`}
            >
              <div className="flex items-start gap-3">
                {result.success ? (
                  <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className={`font-medium ${result.success ? 'text-green-800' : 'text-red-800'}`}>
                    {result.message}
                  </p>

                  {/* Stats */}
                  {result.stats && (
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
                      <div className="bg-white rounded p-2 text-center">
                        <p className="text-gray-500">Total Rows</p>
                        <p className="font-semibold text-gray-900">{result.stats.totalRows}</p>
                      </div>
                      <div className="bg-white rounded p-2 text-center">
                        <p className="text-gray-500">Valid</p>
                        <p className="font-semibold text-gray-900">{result.stats.validRecords}</p>
                      </div>
                      <div className="bg-white rounded p-2 text-center">
                        <p className="text-gray-500">Inserted</p>
                        <p className="font-semibold text-green-600">{result.stats.inserted}</p>
                      </div>
                      <div className="bg-white rounded p-2 text-center">
                        <p className="text-gray-500">Skipped</p>
                        <p className="font-semibold text-yellow-600">{result.stats.skipped}</p>
                      </div>
                      <div className="bg-white rounded p-2 text-center">
                        <p className="text-gray-500">Errors</p>
                        <p className="font-semibold text-red-600">{result.stats.parseErrors}</p>
                      </div>
                    </div>
                  )}

                  {/* Error Details */}
                  {result.errors && result.errors.length > 0 && (
                    <div className="mt-3">
                      <div className="flex items-center gap-2 text-amber-700 mb-2">
                        <AlertCircle className="h-4 w-4" />
                        <span className="text-sm font-medium">Parse Errors (showing first 10):</span>
                      </div>
                      <ul className="text-xs text-gray-600 space-y-1 max-h-32 overflow-y-auto bg-white rounded p-2">
                        {result.errors.map((err, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-red-400">•</span>
                            {err}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Additional Import Types - Placeholder Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="opacity-50">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4 text-gray-400" />
              Import Demand Data
            </CardTitle>
            <CardDescription>
              Upload regional demand data (Coming soon)
            </CardDescription>
          </CardHeader>
        </Card>

        <Card className="opacity-50">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4 text-gray-400" />
              Import Weather Data
            </CardTitle>
            <CardDescription>
              Upload temperature data (Coming soon)
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
