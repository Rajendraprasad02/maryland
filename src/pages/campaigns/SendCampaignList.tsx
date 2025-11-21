import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";



import {
  PlusCircle,
  Eye,
  ArrowLeft,
  Filter,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { API_ENDPOINTS } from "@/config/api";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useNavigate, useParams, useLocation } from "react-router-dom";
// Add to your imports (replace existing lucide-react import)

import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";

import { DateRange } from "react-day-picker";

import { Calendar } from "@/components/ui/calendar";
import { Calendar as CalendarIcon } from "lucide-react";

interface SendLog {
  id: number;
  recipient: string;
  status: string;
  templateName: string;
  subject: string;
  error: string | null;
  sentAt: string;
  openCount: number;
  firstOpenedAt: string | null;
  lastOpenedAt: string | null;
  messageId?: string;
  repliedAt?: string | null;
  trackingToken?: string | null;
}

interface ReplyData {
  id: number;
  messageId: string;
  inReplyTo: string | null;
  from: string;
  subject: string;
  bodyText: string;
  receivedAt: string;
  trackingToken: string | null;
}

const SendCampaignList = ({ onCreate }: { onCreate?: () => void }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryStatus = new URLSearchParams(location.search).get("status") || "";
  console.log("dsdfcsd",queryStatus);
  

  const [rowsPerPage, setRowsPerPage] = useState<number | "All">(10); // default 10, can be "All"


  const { id } = useParams();
  const [logs, setLogs] = useState<SendLog[]>([]);
  const [replies, setReplies] = useState<ReplyData[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReply, setSelectedReply] = useState<ReplyData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [currentPage, setCurrentPage] = useState(1);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("sentAt_desc");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [selectedStatus, setSelectedStatus] = useState(
    queryStatus.toUpperCase()
  );
  // "" = all statuses

  const { toast } = useToast();

  const exportCSV = (data: SendLog[]) => {
    const csvRows = [];

    // CSV Header
    csvRows.push(
      [
        "ID",
        "Recipient",
        "Status",
        "Template",
        "Subject",
        "Open Count",
        "Sent At",
        "Reply From",
        "Reply Subject",
        "Reply Received At",
        "Reply Body",
      ].join(",")
    );

    // Data Rows
    data.forEach((log) => {
      const reply = findReplyMatch(log.recipient, log.subject);

      // ✅ Compute status like in table
      const status = reply
        ? "REPLIED"
        : log.openCount >= 1
        ? "READ"
        : log.status === "SENT"
        ? "SENT"
        : log.status === "FAILED"
        ? "FAILED"
        : "UNKNOWN";

      csvRows.push(
        [
          log.id,
          log.recipient,
          status,
          `"${log.templateName}"`,
          `"${log.subject}"`,
          log.openCount,
          log.sentAt,
          reply ? `"${reply.from}"` : "",
          reply ? `"${reply.subject}"` : "",
          reply ? `"${reply.receivedAt}"` : "",
          reply
            ? `"${reply.bodyText?.replace(/\n/g, " ").replace(/"/g, "'")}"`
            : "",
        ].join(",")
      );
    });

    // ✅ Create and trigger download
    const csv = csvRows.join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "campaign_logs_with_replies.csv";
    link.click();
  };

  useEffect(() => {
    if (id) {
      fetchAllData(Number(id));
    } else {
      console.warn("⚠️ No campaignId provided in URL");
    }
  }, [id]);

  const fetchAllData = async (campaignId: number) => {
    setLoading(true);
    try {
      const [logsRes, replyRes] = await Promise.all([
        fetch(`${API_ENDPOINTS.sendLogs}/${campaignId}`),
        fetch(API_ENDPOINTS.fetchreplydata),
      ]);

      const logsData = await logsRes.json();
      const replyData = await replyRes.json();

      if (logsData.success) {
        const processedLogs = (logsData.data || []).map((log: SendLog) => ({
          ...log,
          firstOpenedAt:
            log.openCount && log.openCount > 1 ? log.firstOpenedAt : null,
          lastOpenedAt:
            log.openCount && log.openCount > 1 ? log.lastOpenedAt : null,
        }));
        setLogs(processedLogs);
      } else {
        setLogs([]);
      }

      if (replyData.success) {
        const normalizedReplies = replyData.data.map((r: ReplyData) => ({
          ...r,
          from: r.from.match(/<([^>]+)>/)?.[1] || r.from,
        }));
        setReplies(normalizedReplies);
      } else {
        setReplies([]);
      }
    } catch (err) {
      console.error(err);
      toast({
        title: "Error",
        description: "Failed to fetch logs or replies.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    return format(new Date(dateString), "PPpp");
  };

  let collectedTrackingTokens: string[] = [];

  const findReplyMatch = (
    recipient: string,
    subject: string,
    trackingToken?: string
  ) => {
    if (trackingToken) {
      collectedTrackingTokens.push(trackingToken);

      // Debugging (optional)
      console.log(
        [...new Set(collectedTrackingTokens)],
        "unique 6 (all so far)"
      );
      console.log(
        replies.map((r) => r.trackingToken),
        "unique 5 (reply tokens)"
      );

      // ✅ Match only if both sides have valid tokens
      const matched = replies.find(
        (r) => r.trackingToken && r.trackingToken === trackingToken
      );

      console.log(
        `📬 Log token: ${trackingToken} → ${
          matched ? "✅ Matched" : "❌ Not Found"
        }`
      );

      return matched || null;
    }

    // ✅ Only fallback if no trackingToken exists
    return replies.find(
      (r) =>
        r.from.toLowerCase() === recipient.toLowerCase() &&
        (r.subject.trim().toLowerCase() === subject.trim().toLowerCase() ||
          r.subject.trim().toLowerCase().includes(subject.trim().toLowerCase()))
    );
  };

  const handleViewReply = (recipient: string, subject: string) => {
    const matched = findReplyMatch(recipient, subject);
    if (matched) {
      setSelectedReply(matched);
      setIsModalOpen(true);
    } else {
      toast({
        title: "No Reply Found",
        description: "No reply matches this recipient and subject.",
      });
    }
  };

  const normalizeRange = (range: DateRange | undefined) => {
    if (!range?.from || !range?.to) return range;

    const from = new Date(range.from);
    from.setHours(0, 0, 0, 0);

    const to = new Date(range.to);
    to.setHours(23, 59, 59, 999);

    return { from, to };
  };

  const normalized = normalizeRange(dateRange);

  const filteredLogs = logs.filter((log) => {
    const matchesDate =
      !normalized?.from || !normalized?.to
        ? true
        : (() => {
            const sentDate = new Date(log.sentAt);
            return sentDate >= normalized.from && sentDate <= normalized.to;
          })();



    const displayedStatus = (() => {
      if (findReplyMatch(log.recipient, log.subject)) return "REPLIED";
      if (log.openCount >= 1) return "READ";
      if (log.status === "SENT") return "SENT";
      if (log.status === "FAILED") return "FAILED";
      return "UNKNOWN";
    })();

    // const matchesStatus =
    //   selectedStatus === "" ||
    //   (() => {
    //     const logStatus = findReplyMatch(log.recipient, log.subject)
    //       ? "REPLIED"
    //       : log.openCount >= 1
    //       ? "READ"
    //       : log.status === "SENT"
    //       ? "SENT"
    //       : log.status === "FAILED"
    //       ? "FAILED"
    //       : "UNKNOWN";
    //     return logStatus === selectedStatus;
    //   })();

  const matchesStatus =
  selectedStatus === "" ||
  (() => {
    const logStatus = findReplyMatch(log.recipient, log.subject,log.trackingToken)
      ? "REPLIED"
      : log.openCount >= 1
      ? "READ"
      : log.status === "SENT"
      ? "SENT"
      : log.status === "FAILED"
      ? "FAILED"
      : "UNKNOWN";

    // ✅ READ filter includes READ + REPLIED
    if (selectedStatus === "READ") {
      return log.openCount > 0 || logStatus === "REPLIED";
    }

    // ✅ SENT filter includes SENT + READ + REPLIED
    if (selectedStatus === "SENT") {
      return logStatus === "SENT" || logStatus === "READ" || logStatus === "REPLIED";
    }

    // ✅ Other statuses match exactly
    return logStatus === selectedStatus;
  })();



    const matchesSearch =
      searchTerm === "" ||
      log.recipient.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.templateName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      displayedStatus.toLowerCase().includes(searchTerm.toLowerCase());

    // ✅ Add this part
    const matchesTemplate =
      selectedTemplate === "" || log.templateName === selectedTemplate;

    // ✅ Final return including the new filter
    return matchesDate && matchesSearch && matchesTemplate && matchesStatus;
  });

    

  const sortedLogs = [...filteredLogs].sort((a, b) => {
    switch (sortOption) {
      case "sentAt_asc":
        return new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime();
      case "sentAt_desc":
        return new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime();
      case "recipient_asc":
        return a.recipient.localeCompare(b.recipient);
      case "subject_asc":
        return a.subject.localeCompare(b.subject);
      case "status_asc":
        return a.status.localeCompare(b.status);
      default:
        return 0;
    }
  });
const itemsPerPage =
  rowsPerPage === "All" ? filteredLogs.length : rowsPerPage; // ✅ pagination limit
  // ✅ Pagination logic
 const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
const startIndex = (currentPage - 1) * itemsPerPage;
const paginatedLogs = sortedLogs.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, dateRange, selectedTemplate, selectedStatus]);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          {/* Back Button */}
          <Button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Campaigns
          </Button>

          <div className="flex items-center gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="flex items-center gap-2 rounded-lg px-4 py-2 border w-full sm:w-auto"
                >
                  <CalendarIcon className="w-4 h-4" />
                  {dateRange?.from && dateRange?.to
                    ? `${format(dateRange.from, "dd MMM")} - ${format(
                        dateRange.to,
                        "dd MMM"
                      )}`
                    : "Select Date Range"}
                </Button>
              </DialogTrigger>

              <DialogContent className="w-[95vw] max-w-lg p-6 rounded-2xl">
                <DialogHeader className="mb-3">
                  <DialogTitle className="text-xl font-semibold">
                    Filter by Date
                  </DialogTitle>
                </DialogHeader>

                {/* Calendar Container */}
                <div className="rounded-lg border p-4 flex justify-center">
                  <Calendar
                    mode="range"
                    selected={dateRange}
                    onSelect={setDateRange}
                    numberOfMonths={1}
                    className="rounded-lg"
                    disabled={{ after: new Date() }} // ✅ Disable all future dates
                  />
                </div>

                {/* Filter Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-5">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      const today = new Date();
                      const from = new Date(today);
                      from.setHours(0, 0, 0, 0);
                      const to = new Date(today);
                      to.setHours(23, 59, 59, 999);
                      setDateRange({ from, to });
                    }}
                  >
                    Today
                  </Button>

                  <Button
                    variant="secondary"
                    onClick={() => {
                      const today = new Date();
                      const lastWeek = new Date();
                      lastWeek.setDate(today.getDate() - 7);
                      setDateRange({ from: lastWeek, to: today });
                    }}
                  >
                    Last 7 Days
                  </Button>

                  <Button
                    variant="secondary"
                    onClick={() => {
                      const start = new Date(
                        new Date().getFullYear(),
                        new Date().getMonth(),
                        1
                      );
                      const end = new Date();
                      setDateRange({ from: start, to: end });
                    }}
                  >
                    This Month
                  </Button>

                  <Button
                    variant="destructive"
                    onClick={() => setDateRange(null)}
                  >
                    Clear
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            {/* Export Button */}
            <Button
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
              onClick={() => exportCSV(filteredLogs)}
            >
              Export CSV
            </Button>
          </div>
        </div>

        <div className="flex justify-between items-center">
          {/* <h1 className="text-3xl font-bold">Campaign Logs</h1> */}
          {/* <Button onClick={onCreate} className="flex items-center gap-2">
            <PlusCircle className="w-4 h-4" /> New Campaign
          </Button> */}
        </div>
      </div>

      <Card className="shadow-md">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-lg font-semibold text-black">
          <div className="flex items-center gap-3">
            <CardTitle>Campaign History</CardTitle>
            <CardTitle>({filteredLogs.length})</CardTitle>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            {/* 🔽 Template Filter Dropdown */}
            <div className="relative w-full sm:w-48">
              <select
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                className="w-full appearance-none px-3 py-2 pl-10 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Templates</option>
                {[...new Set(logs.map((log) => log.templateName))].map(
                  (template) => (
                    <option key={template} value={template}>
                      {template}
                    </option>
                  )
                )}
              </select>
              <Filter className="absolute left-2.5 top-2.5 w-4 h-4 text-gray-500 pointer-events-none" />
            </div>
            {/* 🔽 Status Filter Dropdown */}
            <div className="relative w-full sm:w-48">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full appearance-none px-3 py-2 pl-10 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Statuses</option>
                <option value="SENT">Sent</option>
                <option value="FAILED">Failed</option>
                <option value="READ">Read</option>
                <option value="REPLIED">Replied</option>
              </select>

              <SlidersHorizontal className="absolute left-2.5 top-2.5 w-4 h-4 text-gray-500 pointer-events-none" />
            </div>

            {/* 🔍 Search Bar */}
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Search by recipient, subject, status or template..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 pl-10 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-gray-500 pointer-events-none" />
            </div>

            {/* 🔽 Sort Dropdown */}
            <div className="relative w-full sm:w-48">
              <select
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value)}
                className="w-full appearance-none px-3 py-2 pl-10 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="sentAt_desc">Sort by: Date (Newest)</option>
                <option value="sentAt_asc">Sort by: Date (Oldest)</option>
                <option value="recipient_asc">Recipient (A–Z)</option>
                <option value="subject_asc">Subject (A–Z)</option>
                <option value="status_asc">Status (A–Z)</option>
              </select>
              <SlidersHorizontal className="absolute left-2.5 top-2.5 w-4 h-4 text-gray-500 pointer-events-none" />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p>Loading...</p>
          ) : logs.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">
              No send logs found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Template</TableHead>
                    <TableHead>Subject</TableHead>
                    {/* <TableHead>Seen</TableHead> */}
                    {/* <TableHead>First Opened</TableHead>
                    <TableHead>Last Opened</TableHead> */}
                    <TableHead>Sent At</TableHead>
                    <TableHead>Reply</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedLogs.map((log) => {
                    console.log(log.trackingToken, "matchedReply 1");

                    const matchedReply = findReplyMatch(
                      log.recipient,
                      log.subject,
                      log.trackingToken
                    );
                    console.log(matchedReply, "unique 9");
                    return (
                      <TableRow key={log.id}>
                        <TableCell>{log.id}</TableCell>
                        <TableCell>{log.recipient}</TableCell>
                        <TableCell>
                          <span
                            className={`px-2 py-1 text-xs rounded ${
                              matchedReply
                                ? "bg-yellow-100 text-yellow-700" // REPLAYED
                                : log.openCount >= 1
                                ? "bg-blue-100 text-blue-700" // SEEN
                                : log.status === "SENT"
                                ? "bg-green-100 text-green-700" // SENT
                                : log.status === "FAILED"
                                ? "bg-red-100 text-red-700" // FAILED
                                : "bg-gray-100 text-gray-700" // default/empty
                            }`}
                          >
                            {matchedReply
                              ? "REPLIED"
                              : log.openCount >= 1
                              ? "READ"
                              : log.status === "SENT"
                              ? "SENT"
                              : log.status === "FAILED"
                              ? "FAILED"
                              : ""}
                          </span>
                        </TableCell>
                        <TableCell>{log.templateName}</TableCell>
                        <TableCell>{log.subject}</TableCell>
                        {/* <TableCell>
                          {log.openCount > 1 ? (
                            <span className="text-green-600 font-medium">
                              Seen
                            </span>
                          ) : (
                            <span className="text-muted-foreground">
                              Not Seen
                            </span>
                          )}
                        </TableCell> */}
                        {/* <TableCell>{formatDate(log.firstOpenedAt)}</TableCell>
                        <TableCell>{formatDate(log.lastOpenedAt)}</TableCell> */}
                        <TableCell>{formatDate(log.sentAt)}</TableCell>
                        <TableCell>
                          {matchedReply ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleViewReply(log.recipient, log.subject)
                              }
                              className="flex items-center gap-1"
                            >
                              <Eye className="w-4 h-4" /> View
                            </Button>
                          ) : (
                            <span className="text-muted-foreground text-sm">
                              No Reply
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {/* ✅ Pagination Controls */}
              

              <div className="flex justify-between items-center mt-4 text-sm text-gray-700">

               <div className="flex items-center gap-2">
  <span>Rows per page:</span>
  <select
    value={rowsPerPage}
    onChange={(e) => {
      const val = e.target.value;
      setRowsPerPage(val === "All" ? "All" : Number(val));
      setCurrentPage(1); // reset to first page
    }}
    className="border rounded px-2 py-1 text-sm"
  >
    {[5, 10, 20, 50, 100, "All"].map((n) => (
      <option key={n} value={n}>
        {n}
      </option>
    ))}
  </select>
</div>
               


                <span>
                  Showing {startIndex + 1}–
                  {Math.min(startIndex + itemsPerPage, filteredLogs.length)} of{" "}
                  {filteredLogs.length} records
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <span className="px-2 py-1 border rounded">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reply Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Email Reply Details</DialogTitle>
            <DialogDescription>
              Below is the reply content received from the recipient.
            </DialogDescription>
          </DialogHeader>
          {selectedReply && (
            <div className="space-y-3">
              <p>
                <strong>From:</strong> {selectedReply.from}
              </p>
              <p>
                <strong>Subject:</strong> {selectedReply.subject}
              </p>
              <p>
                <strong>Received At:</strong>{" "}
                {formatDate(selectedReply.receivedAt)}
              </p>
              <div className="border rounded-md bg-gray-50 p-3 whitespace-pre-wrap max-h-80 overflow-auto">
                {selectedReply.bodyText || "(No body content)"}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SendCampaignList;
