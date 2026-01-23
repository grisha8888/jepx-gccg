'use client';

export default function HelpPage() {
  return (
    <div className="p-6 h-[calc(100vh-4rem)] flex flex-col">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-foreground">Help & Documentation</h1>
        <p className="text-muted-foreground mt-1">User guide for the JEPX Shadow Trading platform</p>
      </div>

      <div className="flex-1 bg-card border border-border rounded-lg overflow-hidden">
        <iframe
          src="/JEPX_Battery_Arbitrage_Simulation.pdf"
          className="w-full h-full"
          title="JEPX Battery Arbitrage Simulation Guide"
        />
      </div>
    </div>
  );
}
