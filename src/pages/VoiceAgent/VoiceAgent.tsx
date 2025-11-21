import React, { useEffect, useState, useMemo } from "react";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import BatchCallDrawer, { BatchSummary } from "./BatchCallDrawer";
import CallHistoryFilters from "./CallHistoryFilters";
import CallHistoryTable from "./CallHistoryTable";
import CallDetailsDrawer from "./CallDetailsDrawer";
import CallStats from "./CallStats";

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

interface CallHistoryItem {
  id: string;
  contact: string;
  contactNumber: string;
  campaign: string;
  duration: string;
  durationMs: number;
  status: "Completed" | "Failed" | "Sending";
  outcome: string;
  timestamp: string;
  timestampMs: number;
  cost?: number;
  sentiment?: string;
  transcript?: string;
}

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

export interface FilterOptions {
  status: string;
  search: string;
  dateRange: {
    from: Date | null;
    to: Date | null;
  };
  sortBy: string;
  sortOrder: "asc" | "desc";
}

const RETELL_API_KEY = import.meta.env.VITE_APP_RETELL_API_KEY;
const RETELL_BASE_URL = import.meta.env.VITE_APP_RETELL_BASE_URL;

const VoiceAgent: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedCall, setSelectedCall] = useState<CallDetails | null>(null);
  const [batches, setBatches] = useState<BatchSummary[]>([]);
  const [callHistory, setCallHistory] = useState<CallHistoryItem[]>([]);
  const [filteredCallHistory, setFilteredCallHistory] = useState<
    CallHistoryItem[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rawCalls, setRawCalls] = useState<RetellCall[]>([]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Filter state
  const [filters, setFilters] = useState<FilterOptions>({
    status: "all",
    search: "",
    dateRange: {
      from: null,
      to: null,
    },
    sortBy: "timestamp",
    sortOrder: "desc",
  });

  // Format duration from milliseconds to MM:SS format
  const formatDuration = (ms: number): string => {
    if (!ms || ms <= 0) return "0:00";
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  // Format timestamp to readable date
  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    return (
      date.toLocaleDateString("en-CA") +
      " " +
      date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    );
  };

  // Add this interface for KPIs
  interface CallKPIs {
    totalCalls: number;
    completedCalls: number;
    failedCalls: number;
    totalCost: number;
    averageDuration: string;
    successRate: number;
  }

  // Add this state variable after your existing states
  const [callKPIs, setCallKPIs] = useState<CallKPIs>({
    totalCalls: 0,
    completedCalls: 0,
    failedCalls: 0,
    totalCost: 0,
    averageDuration: "0:00",
    successRate: 0,
  });

  // Add this function to calculate KPIs from call data
  // const calculateKPIs = (calls: RetellCall[]): CallKPIs => {
  //   const totalCalls = calls.length;
  //   const completedCalls = calls.filter(
  //     (call) => call.call_status === "ended"
  //   ).length;
  //   const failedCalls = calls.filter(
  //     (call) =>
  //       call.call_status === "not_connected" || call.call_status === "error"
  //   ).length;

  //   const totalCost = calls.reduce(
  //     (sum, call) => sum + (call.call_cost?.combined_cost || 0),
  //     0
  //   );

  //   const totalDurationMs = calls.reduce(
  //     (sum, call) => sum + call.duration_ms,
  //     0
  //   );

  //   const averageDurationMs = totalCalls > 0 ? totalDurationMs / totalCalls : 0;
  //   const successRate =
  //     totalCalls > 0 ? (completedCalls / totalCalls) * 100 : 0;

  //   return {
  //     totalCalls,
  //     completedCalls,
  //     failedCalls,
  //     totalCost: parseFloat(totalCost.toFixed(2)),
  //     averageDuration: formatDuration(averageDurationMs),
  //     successRate: parseFloat(successRate.toFixed(1)),
  //   };
  // };

  // Update the calculateKPIs function to use the formatCost function
  const calculateKPIs = (calls: RetellCall[]): CallKPIs => {
    const totalCalls = calls.length;
    const completedCalls = calls.filter(
      (call) => call.call_status === "ended"
    ).length;
    const failedCalls = calls.filter(
      (call) =>
        call.call_status === "not_connected" || call.call_status === "error"
    ).length;

    const totalCost = calls.reduce(
      (sum, call) => sum + (call.call_cost?.combined_cost || 0),
      0
    );

    const totalDurationMs = calls.reduce(
      (sum, call) => sum + call.duration_ms,
      0
    );

    const averageDurationMs = totalCalls > 0 ? totalDurationMs / totalCalls : 0;
    const successRate =
      totalCalls > 0 ? (completedCalls / totalCalls) * 100 : 0;

    return {
      totalCalls,
      completedCalls,
      failedCalls,
      totalCost: formatCost(totalCost), // Use the formatCost function here
      averageDuration: formatDuration(averageDurationMs),
      successRate: parseFloat(successRate.toFixed(1)),
    };
  };

  // Add this function to export CSV
  const exportToCSV = () => {
    if (callHistory.length === 0) return;

    const headers = [
      "Call ID",
      "Contact",
      "Contact Number",
      "Campaign",
      "Duration",
      "Status",
      "Outcome",
      "Timestamp",
      "Cost",
      "Sentiment",
    ];

    const csvData = callHistory.map((call) => [
      call.id,
      call.contact,
      call.contactNumber,
      call.campaign,
      call.duration,
      call.status,
      call.outcome,
      call.timestamp,
      call.cost ? formatCost(call.cost).toFixed(3) : "0.000",
      call.sentiment || "N/A",
    ]);

    const csvContent = [
      headers.join(","),
      ...csvData.map((row) => row.map((field) => `"${field}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `call-history-${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Update the loadCalls function inside useEffect to calculate KPIs
  useEffect(() => {
    const loadCalls = async () => {
      try {
        setLoading(true);
        const calls = await fetchCalls();
        const history = transformCallsToHistory(calls);
        setCallHistory(history);

        // Calculate KPIs from the calls data
        const kpis = calculateKPIs(calls);
        setCallKPIs(kpis);

        setError(null);

        // Also transform for batch summary
        const batchSummaries: BatchSummary[] = calls.map((call, index) => ({
          id: call.call_id,
          name: `Call ${index + 1}`,
          status: mapStatus(call.call_status),
          sent: 1,
          pickedUp: call.call_status === "ended" ? 1 : 0,
          successful: call.call_analysis?.call_successful ? 1 : 0,
          createdAt: new Date(call.start_timestamp),
        }));
        setBatches(batchSummaries);
      } catch (err) {
        setError("Failed to load calls");
        console.error(err);

        // Fallback to mock data if API fails
        const mockCallHistory: CallHistoryItem[] = [
          // ... your existing mock data
        ];
        setCallHistory(mockCallHistory);

        // Calculate KPIs from mock data too
        const mockKPIs = calculateKPIs([
          {
            call_id: "1",
            agent_id: "agent_1",
            agent_name: "Q1 Follow-up Calls",
            call_status: "ended",
            start_timestamp: new Date("2024-01-15 10:30").getTime(),
            end_timestamp: new Date("2024-01-15 10:35").getTime(),
            duration_ms: 345000,
            from_number: "5551234567",
            to_number: "5512821255",
            call_cost: { combined_cost: 9.52 },
            call_analysis: {
              call_summary: "Meeting scheduled",
              user_sentiment: "Positive",
              call_successful: true,
            },
          },
          {
            call_id: "2",
            agent_id: "agent_2",
            agent_name: "Product Demo Outreach",
            call_status: "ended",
            start_timestamp: new Date("2024-01-15 11:15").getTime(),
            end_timestamp: new Date("2024-01-15 11:23").getTime(),
            duration_ms: 512000,
            from_number: "5559876543",
            to_number: "5512821255",
            call_cost: { combined_cost: 12.45 },
            call_analysis: {
              call_summary: "Interested",
              user_sentiment: "Positive",
              call_successful: true,
            },
          },
          {
            call_id: "3",
            agent_id: "agent_3",
            agent_name: "Q1 Follow-up Calls",
            call_status: "not_connected",
            start_timestamp: new Date("2024-01-14 14:20").getTime(),
            end_timestamp: new Date("2024-01-14 14:20").getTime(),
            duration_ms: 0,
            from_number: "5554567890",
            to_number: "5512821255",
            call_cost: { combined_cost: 0 },
            call_analysis: {
              call_summary: "Not connected",
              user_sentiment: "Unknown",
              call_successful: false,
            },
          },
        ]);
        setCallKPIs(mockKPIs);
      } finally {
        setLoading(false);
      }
    };

    loadCalls();
  }, []);

  // Map Retell status to app status
  const mapStatus = (
    callStatus: string
  ): "Completed" | "Failed" | "Sending" => {
    switch (callStatus) {
      case "ended":
        return "Completed";
      case "ongoing":
        return "Sending";
      case "not_connected":
      case "error":
      default:
        return "Failed";
    }
  };

  // Determine outcome based on call analysis
  const getOutcome = (call: RetellCall): string => {
    if (call.call_status === "not_connected") {
      return "Not connected";
    }

    if (call.call_analysis) {
      if (call.call_analysis.call_successful) {
        return "Successful";
      }
      return call.call_analysis.call_summary || "No outcome";
    }

    return call.disconnection_reason || "Unknown";
  };

  // Get contact name from phone number
  const getContactName = (phoneNumber: string): string => {
    const contactMap: { [key: string]: string } = {
      "5512821255": "John Smith",
      "918667789015": "Sarah Johnson",
      "5551234567": "Mike Johnson",
      "5559876543": "Emily Davis",
      "5554567890": "Robert Wilson",
    };

    return contactMap[phoneNumber] || `Unknown (${phoneNumber})`;
  };

  // Fetch calls from Retell AI
  const fetchCalls = async (): Promise<RetellCall[]> => {
    try {
      const response = await fetch(`${RETELL_BASE_URL}/list-calls`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RETELL_API_KEY}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch calls: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (err) {
      console.error("Error fetching calls:", err);
      throw err;
    }
  };

  // Fetch specific call details
  const fetchCallDetails = async (callId: string): Promise<CallDetails> => {
    try {
      const response = await fetch(`${RETELL_BASE_URL}/get-call/${callId}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${RETELL_API_KEY}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch call details: ${response.statusText}`);
      }

      return await response.json();
    } catch (err) {
      console.error("Error fetching call details:", err);
      throw err;
    }
  };

  // Transform Retell calls to CallHistoryItem format
  const transformCallsToHistory = (calls: RetellCall[]): CallHistoryItem[] => {
    return calls.map((call) => {
      const contactName =
        call.direction === "outbound"
          ? getContactName(call.to_number)
          : getContactName(call.from_number);

      const contactNumber =
        call.direction === "outbound" ? call.to_number : call.from_number;

      return {
        id: call.call_id,
        contact: contactName,
        contactNumber: contactNumber,
        campaign: call.agent_name,
        duration: formatDuration(call.duration_ms),
        durationMs: call.duration_ms,
        status: mapStatus(call.call_status),
        outcome: getOutcome(call),
        timestamp: formatTimestamp(call.start_timestamp),
        timestampMs: call.start_timestamp,
        cost: call.call_cost?.combined_cost,
        sentiment: call.call_analysis?.user_sentiment,
        transcript: call.transcript,
      };
    });
  };

  // Handle view call details
  const handleViewCall = async (callId: string) => {
    try {
      const callDetails = await fetchCallDetails(callId);
      setSelectedCall(callDetails);
      setDetailsOpen(true);
    } catch (err) {
      console.error("Error fetching call details:", err);
      setError("Failed to load call details");
    }
  };

  // Apply filters and sorting
  const applyFiltersAndSorting = useMemo(() => {
    let filtered = [...callHistory];

    // Filter by status
    if (filters.status !== "all") {
      filtered = filtered.filter((call) => call.status === filters.status);
    }

    // Filter by search term (contact name or number)
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(
        (call) =>
          call.contact.toLowerCase().includes(searchTerm) ||
          call.contactNumber.includes(searchTerm) ||
          call.campaign.toLowerCase().includes(searchTerm) ||
          call.outcome.toLowerCase().includes(searchTerm)
      );
    }

    // Filter by date range
    if (filters.dateRange.from) {
      filtered = filtered.filter(
        (call) => call.timestampMs >= filters.dateRange.from!.getTime()
      );
    }
    if (filters.dateRange.to) {
      // Add one day to include the entire end date
      const endOfDay = new Date(filters.dateRange.to);
      endOfDay.setHours(23, 59, 59, 999);
      filtered = filtered.filter(
        (call) => call.timestampMs <= endOfDay.getTime()
      );
    }

    // Sort the data
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (filters.sortBy) {
        case "contact":
          aValue = a.contact;
          bValue = b.contact;
          break;
        case "campaign":
          aValue = a.campaign;
          bValue = b.campaign;
          break;
        case "duration":
          aValue = a.durationMs;
          bValue = b.durationMs;
          break;
        case "status":
          aValue = a.status;
          bValue = b.status;
          break;
        case "outcome":
          aValue = a.outcome;
          bValue = b.outcome;
          break;
        case "timestamp":
        default:
          aValue = a.timestampMs;
          bValue = b.timestampMs;
          break;
      }

      if (typeof aValue === "string" && typeof bValue === "string") {
        return filters.sortOrder === "asc"
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      } else {
        return filters.sortOrder === "asc"
          ? aValue < bValue
            ? -1
            : aValue > bValue
            ? 1
            : 0
          : aValue > bValue
          ? -1
          : aValue < bValue
          ? 1
          : 0;
      }
    });

    return filtered;
  }, [callHistory, filters]);

  // Update filtered calls when filters change
  useEffect(() => {
    setFilteredCallHistory(applyFiltersAndSorting);
    setCurrentPage(1); // Reset to first page when filters change
  }, [applyFiltersAndSorting]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredCallHistory.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedCalls = filteredCallHistory.slice(startIndex, endIndex);

  // Load calls on component mount
  useEffect(() => {
    const loadCalls = async () => {
      try {
        setLoading(true);
        const calls = await fetchCalls();
        setRawCalls(calls);
        const history = transformCallsToHistory(calls);
        setCallHistory(history);
        setError(null);

        // Also transform for batch summary
        const batchSummaries: BatchSummary[] = calls.map((call, index) => ({
          id: call.call_id,
          name: `Call ${index + 1}`,
          status: mapStatus(call.call_status),
          sent: 1,
          pickedUp: call.call_status === "ended" ? 1 : 0,
          successful: call.call_analysis?.call_successful ? 1 : 0,
          createdAt: new Date(call.start_timestamp),
        }));
        setBatches(batchSummaries);
      } catch (err) {
        setError("Failed to load calls");
        console.error(err);

        // Fallback to mock data if API fails
        const mockCallHistory: CallHistoryItem[] = [
          {
            id: "1",
            contact: "John Smith",
            contactNumber: "5551234567",
            campaign: "Q1 Follow-up Calls",
            duration: "5:45",
            durationMs: 345000,
            status: "Completed",
            outcome: "Meeting scheduled",
            timestamp: "2024-01-15 10:30",
            timestampMs: new Date("2024-01-15 10:30").getTime(),
          },
          {
            id: "2",
            contact: "Sarah Johnson",
            contactNumber: "5559876543",
            campaign: "Product Demo Outreach",
            duration: "8:32",
            durationMs: 512000,
            status: "Completed",
            outcome: "Interested",
            timestamp: "2024-01-15 11:15",
            timestampMs: new Date("2024-01-15 11:15").getTime(),
          },
          {
            id: "3",
            contact: "Mike Johnson",
            contactNumber: "5554567890",
            campaign: "Q1 Follow-up Calls",
            duration: "2:15",
            durationMs: 135000,
            status: "Failed",
            outcome: "Not connected",
            timestamp: "2024-01-14 14:20",
            timestampMs: new Date("2024-01-14 14:20").getTime(),
          },
        ];
        setCallHistory(mockCallHistory);
      } finally {
        setLoading(false);
      }
    };

    loadCalls();
  }, []);

  // ESC closes drawers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (detailsOpen) {
          setDetailsOpen(false);
        } else if (open) {
          setOpen(false);
        }
      }
    };

    if (open || detailsOpen) {
      window.addEventListener("keydown", onKey);
    }
    return () => window.removeEventListener("keydown", onKey);
  }, [open, detailsOpen]);

  const handleCreated = (summary: BatchSummary) => {
    setBatches((prev) => [summary, ...prev]);
  };

  const handleStop = async (batchId: string) => {
    try {
      console.log("Stopping batch:", batchId);
      setBatches((prev) =>
        prev.map((batch) =>
          batch.id === batchId ? { ...batch, status: "Completed" } : batch
        )
      );
    } catch (err) {
      console.error("Error stopping batch:", err);
    }
  };

  const handleDuplicate = (batchId: string) => {
    const batchToDuplicate = batches.find((b) => b.id === batchId);
    if (batchToDuplicate) {
      const duplicatedBatch: BatchSummary = {
        ...batchToDuplicate,
        id: Date.now().toString(),
        name: `${batchToDuplicate.name} (Copy)`,
        createdAt: new Date(),
      };
      setBatches((prev) => [duplicatedBatch, ...prev]);
    }
  };

  const handleDelete = (batchId: string) => {
    setBatches((prev) => prev.filter((b) => b.id !== batchId));
    setCallHistory((prev) => prev.filter((call) => call.id !== batchId));
  };

  const handleFilterChange = (newFilters: FilterOptions) => {
    setFilters(newFilters);
  };

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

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

  const hasCallHistory = callHistory.length > 0;

  if (loading) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <div className="text-center">Loading calls...</div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Phone className="w-4 h-4" />
          <span>Batch Call</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Add the Export CSV button here */}
          <Button
            onClick={exportToCSV}
            variant="outline"
            className="rounded-full"
            disabled={!hasCallHistory}
          >
            Export CSV
          </Button>
          <Button onClick={() => setOpen(true)} className="rounded-full">
            Create a batch call
          </Button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-destructive/10 text-destructive text-sm">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      {hasCallHistory && (
        <div className="p-4 pb-0">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
            {/* Total Calls - Replace the first Total Cost card with this */}
            <div className="bg-white rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Calls
                  </p>
                  <p className="text-2xl font-bold">{callKPIs.totalCalls}</p>
                </div>
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Phone className="w-4 h-4 text-blue-600" />
                </div>
              </div>
            </div>

            {/* Completed Calls */}
            <div className="bg-white rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Completed
                  </p>
                  <p className="text-2xl font-bold text-green-600">
                    {callKPIs.completedCalls}
                  </p>
                </div>
                <div className="p-2 bg-green-100 rounded-lg">
                  <svg
                    className="w-4 h-4 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Failed Calls */}
            <div className="bg-white rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Failed
                  </p>
                  <p className="text-2xl font-bold text-red-600">
                    {callKPIs.failedCalls}
                  </p>
                </div>
                <div className="p-2 bg-red-100 rounded-lg">
                  <svg
                    className="w-4 h-4 text-red-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Success Rate */}
            <div className="bg-white rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Success Rate
                  </p>
                  <p className="text-2xl font-bold text-purple-600">
                    {callKPIs.successRate}%
                  </p>
                </div>
                <div className="p-2 bg-purple-100 rounded-lg">
                  <svg
                    className="w-4 h-4 text-purple-600"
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

            {/* Average Duration */}
            <div className="bg-white rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Avg Duration
                  </p>
                  <p className="text-2xl font-bold text-orange-600">
                    {callKPIs.averageDuration}
                  </p>
                </div>
                <div className="p-2 bg-orange-100 rounded-lg">
                  <svg
                    className="w-4 h-4 text-orange-600"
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
          </div>
        </div>
      )}

      {/* Call Stats Section */}
      {hasCallHistory && <CallStats calls={rawCalls} />}

      {/* Content */}
      {hasCallHistory ? (
        <div className="p-4">
          {/* Filters */}
          <CallHistoryFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            totalItems={filteredCallHistory.length}
          />

          {/* Call History Table */}
          <div className="bg-white rounded-lg border">
            <CallHistoryTable
              data={paginatedCalls}
              onViewCall={handleViewCall}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>
                Showing {startIndex + 1}-
                {Math.min(endIndex, filteredCallHistory.length)} of{" "}
                {filteredCallHistory.length} calls
              </span>

              <select
                value={itemsPerPage}
                onChange={(e) =>
                  handleItemsPerPageChange(Number(e.target.value))
                }
                className="border rounded px-2 py-1 text-sm"
              >
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded text-sm ${
                        currentPage === pageNum
                          ? "bg-blue-600 text-white"
                          : "border hover:bg-gray-50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={currentPage === totalPages}
                className="px-3 py-1 border rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Empty state */
        <div className="flex items-center justify-center h-[calc(100vh-56px)] px-4">
          <div className="text-center text-sm text-muted-foreground space-y-3">
            <div className="mx-auto w-10 h-10 rounded-lg border flex items-center justify-center">
              <Phone className="w-4 h-4" />
            </div>
            <p>You don&apos;t have any call history</p>
          </div>
        </div>
      )}

      {/* Overlays */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />
      )}

      {detailsOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={() => setDetailsOpen(false)}
        />
      )}

      {/* Drawers */}
      <BatchCallDrawer
        open={open}
        onClose={() => setOpen(false)}
        onCreated={handleCreated}
      />

      <CallDetailsDrawer
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        callDetails={selectedCall}
      />
    </div>
  );
};

export default VoiceAgent;
