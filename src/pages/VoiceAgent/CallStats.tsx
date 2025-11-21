import React from "react";

// Types based on Retell AI API
interface RetellCall {
  call_id: string;
  agent_id: string;
  agent_name: string;
  call_status: "ongoing" | "ended" | "not_connected" | "error";
  start_timestamp: number;
  end_timestamp: number;
  duration_ms: number;
  from_number: string;
  to_number: string;
  call_cost?: {
    combined_cost: number;
  };
  call_analysis?: {
    call_summary: string;
    user_sentiment: string;
    call_successful: boolean;
  };
  transcript?: string;
  disconnection_reason?: string;
  direction?: "outbound" | "inbound";
}

interface CallStatsProps {
  calls: RetellCall[];
}

// Format duration from milliseconds to MM:SS format
const formatDuration = (ms: number): string => {
  if (!ms || ms <= 0) return "0:00";
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

// Format cost from API format to display format
const formatCost = (cost: number): number => {
  if (cost < 1) {
    return parseFloat(cost.toFixed(3));
  }
  if (cost >= 1 && cost < 100) {
    return parseFloat((cost / 100).toFixed(3));
  }
  return parseFloat((cost / 100).toFixed(2));
};

const CallStats: React.FC<CallStatsProps> = ({ calls }) => {
  // Calculate all stats from the calls data
  const calculateStats = () => {
    const totalCalls = calls.length;
    const completedCalls = calls.filter(
      (call) => call.call_status === "ended"
    ).length;
    const failedCalls = calls.filter(
      (call) =>
        call.call_status === "not_connected" || call.call_status === "error"
    ).length;
    const ongoingCalls = calls.filter(
      (call) => call.call_status === "ongoing"
    ).length;

    const totalCost = calls.reduce(
      (sum, call) => sum + (call.call_cost?.combined_cost || 0),
      0
    );
    const totalDurationMs = calls.reduce(
      (sum, call) => sum + call.duration_ms,
      0
    );

    // Successful calls (where call_analysis.call_successful is true)
    const successfulCalls = calls.filter(
      (call) => call.call_analysis?.call_successful
    ).length;

    // Pickup rate (calls that were answered vs total attempted)
    const answeredCalls = calls.filter(
      (call) => call.call_status === "ended" || call.call_status === "ongoing"
    ).length;

    const averageDurationMs = totalCalls > 0 ? totalDurationMs / totalCalls : 0;
    const successRate =
      totalCalls > 0 ? (completedCalls / totalCalls) * 100 : 0;
    const conversionRate =
      completedCalls > 0 ? (successfulCalls / completedCalls) * 100 : 0;
    const pickupRate = totalCalls > 0 ? (answeredCalls / totalCalls) * 100 : 0;
    const averageCostPerCall =
      totalCalls > 0 ? formatCost(totalCost / totalCalls) : 0;

    // Sentiment analysis
    const sentiments = calls.reduce((acc, call) => {
      const sentiment = call.call_analysis?.user_sentiment || "Unknown";
      acc[sentiment] = (acc[sentiment] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Campaign performance
    const campaignStats = calls.reduce((acc, call) => {
      const campaign = call.agent_name;
      if (!acc[campaign]) {
        acc[campaign] = { total: 0, successful: 0, completed: 0 };
      }
      acc[campaign].total++;
      if (call.call_analysis?.call_successful) acc[campaign].successful++;
      if (call.call_status === "ended") acc[campaign].completed++;
      return acc;
    }, {} as Record<string, { total: number; successful: number; completed: number }>);

    return {
      totalCalls,
      completedCalls,
      failedCalls,
      ongoingCalls,
      totalCost: formatCost(totalCost),
      averageDuration: formatDuration(averageDurationMs),
      successRate: parseFloat(successRate.toFixed(1)),
      pickupRate: parseFloat(pickupRate.toFixed(1)),
      conversionRate: parseFloat(conversionRate.toFixed(1)),
      averageCostPerCall,
      totalDuration: formatDuration(totalDurationMs),
      sentiments,
      campaignStats,
    };
  };

  const stats = calculateStats();

  if (calls.length === 0) {
    return (
      <div className="p-4">
        <div className="bg-white rounded-lg border p-6 text-center">
          <p className="text-muted-foreground">
            No call data available for stats
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h3 className="text-lg font-semibold mb-4">Call Performance Stats</h3>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        {/* Ongoing Calls */}
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Ongoing Calls
              </p>
              <p className="text-2xl font-bold text-yellow-600">
                {stats.ongoingCalls}
              </p>
            </div>
            <div className="p-2 bg-yellow-100 rounded-lg">
              <svg
                className="w-4 h-4 text-yellow-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Pickup Rate */}
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Pickup Rate
              </p>
              <p className="text-2xl font-bold text-cyan-600">
                {stats.pickupRate}%
              </p>
            </div>
            <div className="p-2 bg-cyan-100 rounded-lg">
              <svg
                className="w-4 h-4 text-cyan-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192L5.636 18.364M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Conversion Rate
              </p>
              <p className="text-2xl font-bold text-emerald-600">
                {stats.conversionRate}%
              </p>
            </div>
            <div className="p-2 bg-emerald-100 rounded-lg">
              <svg
                className="w-4 h-4 text-emerald-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Average Cost Per Call */}
        {/* <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Avg Cost/Call
              </p>
              <p className="text-2xl font-bold text-pink-600">
                ${stats.averageCostPerCall.toFixed(3)}
              </p>
            </div>
            <div className="p-2 bg-pink-100 rounded-lg">
              <svg
                className="w-4 h-4 text-pink-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                />
              </svg>
            </div>
          </div>
        </div> */}
      </div>

      {/* Additional Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sentiment Analysis */}
        <div className="bg-white rounded-lg border p-4">
          <h4 className="font-semibold mb-3">Sentiment Analysis</h4>
          <div className="space-y-2">
            {Object.entries(stats.sentiments).map(([sentiment, count]) => (
              <div
                key={sentiment}
                className="flex justify-between items-center"
              >
                <span className="text-sm capitalize">
                  {sentiment.toLowerCase()}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{count}</span>
                  <span className="text-xs text-muted-foreground">
                    ({((count / stats.totalCalls) * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Campaign Performance */}
        {/* <div className="bg-white rounded-lg border p-4">
          <h4 className="font-semibold mb-3">Campaign Performance</h4>
          <div className="space-y-3">
            {Object.entries(stats.campaignStats).map(([campaign, data]) => (
              <div key={campaign}>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-medium truncate">
                    {campaign}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {data.completed}/{data.total} calls
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full"
                    style={{ width: `${(data.completed / data.total) * 100}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>Success: {data.successful}</span>
                  <span>
                    {((data.completed / data.total) * 100).toFixed(1)}%
                    completed
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div> */}
        <div className="bg-white rounded-lg border p-4">
  <h4 className="font-semibold mb-3">Campaign Performance</h4>

  <div className="space-y-3 max-h-32 overflow-y-auto pr-2">
    {Object.entries(stats.campaignStats).map(([campaign, data]) => (
      <div key={campaign}>
        <div className="flex justify-between items-center mb-1">
          <span className="text-sm font-medium truncate">{campaign}</span>
          <span className="text-xs text-muted-foreground">
            {data.completed}/{data.total} calls
          </span>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-green-600 h-2 rounded-full"
            style={{ width: `${(data.completed / data.total) * 100}%` }}
          />
        </div>

        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>Success: {data.successful}</span>
          <span>{((data.completed / data.total) * 100).toFixed(1)}% completed</span>
        </div>
      </div>
    ))}
  </div>
</div>

      </div>
    </div>
  );
};

export default CallStats;
