/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Play,
  Pause,
  Download,
  Calendar,
  Clock,
  Phone,
  User,
  Building,
} from "lucide-react";

interface CallDetails {
  call_id: string;
  call_type: string;
  agent_id: string;
  agent_version: number;
  agent_name: string;
  collected_dynamic_variables: any;
  call_status: string;
  start_timestamp: number;
  end_timestamp: number;
  duration_ms: number;
  transcript: string;
  transcript_object: any[];
  transcript_with_tool_calls: any[];
  recording_url: string;
  recording_multi_channel_url: string;
  public_log_url: string;
  disconnection_reason: string;
  latency: any;
  call_cost: any;
  call_analysis: {
    in_voicemail: boolean;
    call_summary: string;
    user_sentiment: string;
    custom_analysis_data: any;
    call_successful: boolean;
  };
  opt_out_sensitive_data_storage: boolean;
  data_storage_setting: string;
  llm_token_usage: any;
  access_token: string;
  from_number?: string;
  to_number?: string;
  direction?: string;
}

interface CallDetailsDrawerProps {
  open: boolean;
  onClose: () => void;
  callDetails: CallDetails | null;
}

// Add this function to convert cost from API format to display format
const formatCost = (cost: number): number => {
  // If cost is less than 1, assume it's already in dollars
  if (cost < 1) {
    return parseFloat(cost.toFixed(3));
  }

  // If cost is between 1-10, assume it's in dimes (divide by 100)
  if (cost >= 1 && cost < 100) {
    return parseFloat((cost / 100).toFixed(3));
  }

  // If cost is larger, assume it's in cents (divide by 100)
  return parseFloat((cost / 100).toFixed(2));
};

// More precise cost calculation based on product costs
const calculatePreciseCost = (call: CallDetails): number => {
  if (!call.call_cost?.product_costs) {
    return formatCost(call.call_cost?.combined_cost || 0);
  }

  // Sum up all product costs
  const totalCost = call.call_cost.product_costs.reduce(
    (sum: number, product: any) => sum + (product.cost || 0),
    0
  );

  return formatCost(totalCost);
};

const CallDetailsDrawer: React.FC<CallDetailsDrawerProps> = ({
  open,
  onClose,
  callDetails,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Format duration from milliseconds to MM:SS format
  const formatTime = (ms: number) => {
    if (!ms || ms <= 0) return "0:00";
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  // Format timestamp to readable date
  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    return {
      date: date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      time: date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    };
  };

  // Handle audio playback
  const togglePlayback = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleDownload = () => {
    if (callDetails?.recording_url) {
      const link = document.createElement("a");
      link.href = callDetails.recording_url;
      link.download = `call-recording-${callDetails.call_id}.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Reset audio when call details change
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [callDetails]);

  if (!callDetails) return null;

  const timestamp = formatTimestamp(callDetails.start_timestamp);
  const totalDuration = formatTime(callDetails.duration_ms);

  // Calculate costs for display
  const totalCost = calculatePreciseCost(callDetails);
  const productCosts =
    callDetails.call_cost?.product_costs?.map((product: any) => ({
      ...product,
      displayCost: formatCost(product.cost || 0),
    })) || [];

  return (
    <>
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-white shadow-2xl transform transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Phone className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Call Details</h2>
              <p className="text-sm text-gray-500 font-mono">
                {callDetails.call_id}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-xl transition-all duration-200 hover:scale-105"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Content */}
        <div className="h-[calc(100vh-80px)] overflow-y-auto">
          <div className="p-6 space-y-6">
            {/* Call Information */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <Calendar className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Date</p>
                      <p className="text-sm text-gray-900">{timestamp.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <Clock className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Time</p>
                      <p className="text-sm text-gray-900">{timestamp.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <Phone className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">
                        Duration
                      </p>
                      <p className="text-sm text-gray-900">{totalDuration}</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <User className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Agent</p>
                      <p className="text-sm text-gray-900">
                        {callDetails.agent_name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <Building className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">
                        Campaign
                      </p>
                      <p className="text-sm text-gray-900">
                        {callDetails.agent_name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <div className="w-4 h-4 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">
                        Status
                      </p>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          callDetails.call_status === "ended"
                            ? "bg-green-100 text-green-800"
                            : callDetails.call_status === "ongoing"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {callDetails.call_status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Call Analysis */}
            {callDetails.call_analysis && (
              <div className="bg-white rounded-2xl border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Call Analysis
                </h3>
                <div className="grid grid-cols-2 gap-6 text-sm">
                  <div className="space-y-4">
                    <div>
                      <span className="font-medium text-gray-700">
                        Sentiment:
                      </span>
                      <span
                        className={`ml-2 px-3 py-1.5 rounded-full text-xs font-medium ${
                          callDetails.call_analysis.user_sentiment ===
                          "Positive"
                            ? "bg-green-100 text-green-800"
                            : callDetails.call_analysis.user_sentiment ===
                              "Negative"
                            ? "bg-red-100 text-red-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {callDetails.call_analysis.user_sentiment}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">
                        Successful:
                      </span>
                      <span
                        className={`ml-2 px-3 py-1.5 rounded-full text-xs font-medium ${
                          callDetails.call_analysis.call_successful
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {callDetails.call_analysis.call_successful
                          ? "Yes"
                          : "No"}
                      </span>
                    </div>
                  </div>
                  {callDetails.call_analysis.call_summary && (
                    <div>
                      <span className="font-medium text-gray-700">
                        Summary:
                      </span>
                      <p className="mt-2 text-gray-600 leading-relaxed">
                        {callDetails.call_analysis.call_summary}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Collected Data from Tool Calls */}
            {callDetails.transcript_with_tool_calls &&
              (() => {
                const toolCallResults = callDetails.transcript_with_tool_calls
                  .filter(
                    (item: any) =>
                      item.role === "tool_call_result" && item.content
                  )
                  .map((item: any) => {
                    try {
                      const content = JSON.parse(item.content);
                      return { ...item, parsedContent: content };
                    } catch {
                      return null;
                    }
                  })
                  .filter(Boolean);

                if (toolCallResults.length === 0) return null;

                return (
                  <div className="bg-white rounded-2xl border border-gray-200 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Collected Information
                    </h3>
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                      <div className="space-y-3">
                        {toolCallResults.map((result: any, index: number) =>
                          Object.entries(result.parsedContent).map(
                            ([key, value]) => (
                              <div
                                key={`${index}-${key}`}
                                className="flex justify-between items-center py-2 border-b border-gray-200 last:border-b-0"
                              >
                                <span className="font-medium text-gray-700 capitalize">
                                  {key.replace(/_/g, " ")}:
                                </span>
                                <span className="text-gray-900 font-mono text-sm bg-white px-3 py-1 rounded border">
                                  {String(value)}
                                </span>
                              </div>
                            )
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

            {/* Recording Player */}
            {callDetails.recording_url && (
              <div className="bg-white rounded-2xl border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Call Recording
                </h3>
                <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={togglePlayback}
                      className="p-4 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors shadow-lg"
                    >
                      {isPlaying ? (
                        <Pause className="w-5 h-5" />
                      ) : (
                        <Play className="w-5 h-5" />
                      )}
                    </button>

                    <div className="flex-1 space-y-3">
                      <input
                        type="range"
                        min="0"
                        max={duration || 0}
                        value={currentTime}
                        onChange={handleSeek}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-600"
                      />
                      <div className="flex justify-between text-sm text-gray-600">
                        <span>{formatTime(currentTime * 1000)}</span>
                        <span>{formatTime(callDetails.duration_ms)}</span>
                      </div>
                    </div>

                    <button
                      onClick={handleDownload}
                      className="p-3 text-gray-600 hover:text-gray-800 hover:bg-white rounded-xl transition-all duration-200 border border-transparent hover:border-gray-300"
                      title="Download recording"
                    >
                      <Download className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Hidden audio element */}
                  <audio
                    ref={audioRef}
                    src={callDetails.recording_url}
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onEnded={() => setIsPlaying(false)}
                  />
                </div>
              </div>
            )}

            {/* Transcript */}
            {callDetails.transcript && (
              <div className="bg-white rounded-2xl border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Transcript
                </h3>
                <div className="bg-gray-50 rounded-xl p-4 max-h-60 overflow-y-auto border border-gray-200">
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
                    {callDetails.transcript}
                  </pre>
                </div>
              </div>
            )}

            {/* Technical Details */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Technical Details
              </h3>
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="font-medium text-gray-700">Call ID:</span>
                    <span className="font-mono text-xs text-gray-900 bg-white px-3 py-1 rounded border">
                      {callDetails.call_id}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="font-medium text-gray-700">Agent ID:</span>
                    <span className="font-mono text-xs text-gray-900 bg-white px-3 py-1 rounded border">
                      {callDetails.agent_id}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="font-medium text-gray-700">
                      Disconnection Reason:
                    </span>
                    <span className="text-gray-900">
                      {callDetails.disconnection_reason || "N/A"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CallDetailsDrawer;
