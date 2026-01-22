/**
 * Session Activity Tracker
 *
 * Tracks user activity and ensures the session stays active by periodically
 * making requests to refresh the session token.
 *
 * The session will expire after 7 days of absolute inactivity, but with
 * activity tracking, the session is refreshed every 30 minutes of activity.
 */

const ACTIVITY_CHECK_INTERVAL = 5 * 60 * 1000; // Check every 5 minutes
const SESSION_REFRESH_THRESHOLD = 25 * 60 * 1000; // Refresh if last activity was 25+ minutes ago

let activityTrackerInterval: NodeJS.Timeout | null = null;
let lastActivityTime = Date.now();
let lastRefreshTime = Date.now();

/**
 * Activity events that should reset the inactivity timer
 */
const ACTIVITY_EVENTS = [
  'mousedown',
  'mousemove',
  'keydown',
  'scroll',
  'touchstart',
  'click',
] as const;

/**
 * Update the last activity timestamp
 */
function recordActivity() {
  lastActivityTime = Date.now();
}

/**
 * Check if session needs to be refreshed based on activity
 */
async function checkSessionRefresh() {
  const timeSinceLastRefresh = Date.now() - lastRefreshTime;

  // Only refresh if enough time has passed since last refresh
  if (timeSinceLastRefresh > SESSION_REFRESH_THRESHOLD) {
    try {
      // Make a request to get-session endpoint, which will refresh the session
      // if needed based on the updateAge configuration
      const response = await fetch('/api/auth/get-session', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Cache-Control': 'no-cache',
        },
      });

      if (response.ok) {
        lastRefreshTime = Date.now();
        console.debug('[Session Activity] Session refreshed successfully');
      }
    } catch (error) {
      console.error('[Session Activity] Failed to refresh session:', error);
    }
  }
}

/**
 * Start tracking user activity
 */
export function startActivityTracking() {
  if (activityTrackerInterval) {
    return; // Already tracking
  }

  // Record initial activity
  lastActivityTime = Date.now();
  lastRefreshTime = Date.now();

  // Add event listeners for user activity
  ACTIVITY_EVENTS.forEach((event) => {
    document.addEventListener(event, recordActivity, { passive: true });
  });

  // Start periodic check for session refresh
  activityTrackerInterval = setInterval(checkSessionRefresh, ACTIVITY_CHECK_INTERVAL);

  console.debug('[Session Activity] Started tracking user activity');
}

/**
 * Stop tracking user activity
 */
export function stopActivityTracking() {
  if (activityTrackerInterval) {
    clearInterval(activityTrackerInterval);
    activityTrackerInterval = null;
  }

  // Remove event listeners
  ACTIVITY_EVENTS.forEach((event) => {
    document.removeEventListener(event, recordActivity);
  });

  console.debug('[Session Activity] Stopped tracking user activity');
}

/**
 * Get the time since last user activity (in milliseconds)
 */
export function getTimeSinceLastActivity(): number {
  return Date.now() - lastActivityTime;
}

/**
 * Check if the user is currently active (had activity in the last 5 minutes)
 */
export function isUserActive(): boolean {
  return getTimeSinceLastActivity() < 5 * 60 * 1000;
}
