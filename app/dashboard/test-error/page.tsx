'use client';

import { useEffect } from 'react';

// This page is for testing error boundary behavior
export default function TestErrorPage() {
  useEffect(() => {
    // Simulate a network error by throwing an error
    throw new Error('Network request failed - simulated network error for testing');
  }, []);

  return (
    <div>
      <h1>Test Error Page</h1>
      <p>This page will throw an error to test the error boundary.</p>
    </div>
  );
}
