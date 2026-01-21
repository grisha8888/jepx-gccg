export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center space-y-6">
        <h1 className="text-4xl font-bold">JEPX Shadow Trading</h1>
        <p className="text-muted-foreground max-w-md">
          Battery energy storage arbitrage simulation for the Japan Electric Power Exchange
          wholesale electricity market.
        </p>
        <div className="mt-8">
          <a
            href="/api/auth/signin"
            className="inline-flex items-center justify-center rounded-md bg-primary px-8 py-3 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
          >
            Sign in with Google
          </a>
        </div>
      </div>
    </main>
  );
}
