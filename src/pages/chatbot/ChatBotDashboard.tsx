import React, { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Calendar,
  MessageCircle,
  User,
  Mail,
  Phone,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  X,
  Clock,
  DollarSign,
  Hash,
  ChevronLeft,
  ChevronRight,
  Ticket,
  Shield,
  AlertTriangle,
  BarChart3,
  DownloadCloud,
  Settings,
  Bell,
  HelpCircle,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const BASE_URL = import.meta.env.VITE_CHATBOT;

// Type definitions
interface Usage {
  input_tokens: number;
  total_tokens: number;
  output_tokens: number;
  estimated_cost_inr: number;
  estimated_cost_usd: number;
}

interface Conversation {
  bot: string;
  user: string;
  usage?: Usage;
  botTimestamp: string;
  userTimestamp: string;
  quick_replies?: string[];
}

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface Session {
  id: string;
  firstName: string;
  email: string;
  whatsapp: string | null;
  service: string | null;
  best_time: string | null;
  created_at: string;
  updated_at: string;
  misuse_count: number;
  misuse_notes: string[];
  conversation_count: number;
  conversation: Conversation[];
  tickets: Ticket[];
}

const ChatBotDashboard: React.FC = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [filterService, setFilterService] = useState<string>("all");
  const [filterDate, setFilterDate] = useState<string>("all");
  const [filterMessageCount, setFilterMessageCount] = useState<string>("all");
  const [filterMisuse, setFilterMisuse] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<
    "conversation" | "tickets" | "security"
  >("conversation");

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  useEffect(() => {
    const fetchSessions = async (): Promise<void> => {
      try {
        const response = await fetch(`${BASE_URL}/sessions`);
        if (!response.ok) {
          throw new Error(`Error: ${response.status} ${response.statusText}`);
        }
        const data: Session[] = await response.json();
        setSessions(data);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching sessions:", error);
        setLoading(false);
      }
    };

    fetchSessions();
  }, []);

  // Filter sessions based on search term and filters
  const filteredSessions = sessions?.filter((session: Session) => {
    const matchesSearch =
      // session?.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session?.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (session?.service?.toLowerCase().includes(searchTerm.toLowerCase()) ??
        false);

    const matchesService =
      filterService === "all" || session.service === filterService;

    const matchesDate = filterDate === "all" || true;

    const matchesMessageCount =
      filterMessageCount === "all" ||
      (filterMessageCount === "low" && session.conversation_count <= 2) ||
      (filterMessageCount === "medium" &&
        session.conversation_count > 2 &&
        session.conversation_count <= 5) ||
      (filterMessageCount === "high" && session.conversation_count > 5);

    const matchesMisuse =
      filterMisuse === "all" ||
      (filterMisuse === "safe" && session.misuse_count === 0) ||
      (filterMisuse === "warning" &&
        session.misuse_count > 0 &&
        session.misuse_count <= 2) ||
      (filterMisuse === "critical" && session.misuse_count > 2);

    return (
      matchesSearch &&
      matchesService &&
      matchesDate &&
      matchesMessageCount &&
      matchesMisuse
    );
  });

  // Pagination calculations
  const totalItems = filteredSessions.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentSessions = filteredSessions.slice(startIndex, endIndex);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterService, filterDate, filterMessageCount, filterMisuse]);

  // Get unique services for filter dropdown
  const services: string[] = [
    "all",
    ...new Set(
      sessions
        .map((session: Session) => session.service)
        .filter(Boolean) as string[]
    ),
  ];

  // Parse misuse notes from string format
  const parseMisuseNotes = (
    notes: string | string[]
  ): Array<{ timestamp: string; message: string }> => {
    console.log("notes", notes);

    // Handle both string and array formats
    let notesArray: string[] = [];

    if (typeof notes === "string") {
      // Split by newline to handle the string format with multiple entries
      notesArray = notes.split("\n").filter((note) => note.trim() !== "");
    } else if (Array.isArray(notes)) {
      notesArray = notes;
    } else {
      console.warn("Unexpected notes format:", notes);
      return [];
    }

    return notesArray.map((note) => {
      const match = note.match(/\[(.*?)\]\s*(.*)/);
      if (match) {
        return {
          timestamp: match[1],
          message: match[2],
        };
      }
      return {
        timestamp: "",
        message: note,
      };
    });
  };
  const openModal = (session: Session): void => {
    setSelectedSession(session);
    setIsModalOpen(true);
    setActiveTab("conversation");
  };

  const closeModal = (): void => {
    setIsModalOpen(false);
    setSelectedSession(null);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString + "Z");
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const getTotalCost = (session: Session): number => {
    return session.conversation.reduce((total, conv) => {
      return total + (conv.usage?.estimated_cost_usd || 0);
    }, 0);
  };

  const getStatusColor = (status: string): string => {
    switch (status.toLowerCase()) {
      case "open":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "closed":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "in progress":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getMisuseSeverity = (
    count: number
  ): { color: string; bgColor: string; label: string } => {
    if (count === 0) {
      return {
        color: "text-emerald-600",
        bgColor: "bg-emerald-50 border-emerald-200",
        label: "Safe",
      };
    } else if (count <= 2) {
      return {
        color: "text-amber-600",
        bgColor: "bg-amber-50 border-amber-200",
        label: "Warning",
      };
    } else {
      return {
        color: "text-rose-600",
        bgColor: "bg-rose-50 border-rose-200",
        label: "Critical",
      };
    }
  };

  // Pagination handlers
  const goToPage = (page: number): void => {
    setCurrentPage(page);
  };

  const goToNextPage = (): void => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPreviousPage = (): void => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleItemsPerPageChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ): void => {
    setItemsPerPage(Number(e.target.value));
    setCurrentPage(1);
  };

  // Stats calculations
  const totalSessions = sessions.length;
  const totalMisuseAttempts = sessions.reduce(
    (sum, session) => sum + session.misuse_count,
    0
  );
  const averageCost =
    sessions.reduce((sum, session) => sum + getTotalCost(session), 0) /
      totalSessions || 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center ">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-slate-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className=" ">
        <div className="w-full  px-2">
          <div className="flex justify-between items-center py-2">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <MessageCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Chat bot analytics
                </h1>
                <p className="text-slate-600 mt-1">
                  Monitor and analyze chatbot conversations
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className=" p-2">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">
                  Total Sessions
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-2">
                  {totalSessions}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">
                  Misuse Attempts
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-2">
                  {totalMisuseAttempts}
                </p>
              </div>
              <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center">
                <Shield className="w-6 h-6 text-rose-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">
                  Avg. Cost/Session
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-2">
                  ${averageCost.toFixed(6)}
                </p>
              </div>
              <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">
                  Active Tickets
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-2">
                  {sessions.reduce(
                    (sum, session) => sum + (session.tickets?.length || 0),
                    0
                  )}
                </p>
              </div>
              <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
                <Ticket className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-2 mb-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search by name, email, or service."
                className="w-full text-sm pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-slate-50/50"
                value={searchTerm}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setSearchTerm(e.target.value)
                }
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {/* Service Filter */}
              <div className="relative">
                <Filter className="w-4 h-4 text-slate-400 absolute left-3 top-3" />

                <Select value={filterService} onValueChange={setFilterService}>
                  <SelectTrigger className=" pl-10 pr-8 py-3 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white font-medium text-slate-700">
                    <SelectValue placeholder="All Services" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Services</SelectItem>
                    {services
                      .filter((service) => service !== "all")
                      .map((service) => (
                        <SelectItem key={service} value={service}>
                          {service}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Misuse Filter */}
              <div className="relative">
                <Shield className="w-4 h-4 text-slate-400 absolute left-3 top-3" />

                <Select value={filterMisuse} onValueChange={setFilterMisuse}>
                  <SelectTrigger className="pl-10 pr-8 py-3 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white font-medium text-slate-700">
                    <SelectValue placeholder="All Security" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Security</SelectItem>
                    <SelectItem value="safe">Safe</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Message Count Filter */}
              <div className="relative">
                <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-3" />

                <Select
                  value={filterMessageCount}
                  onValueChange={setFilterMessageCount}
                >
                  <SelectTrigger className="pl-10 pr-8 py-3 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white font-medium text-slate-700">
                    <SelectValue placeholder="All Messages" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Messages</SelectItem>
                    <SelectItem value="low">Low (1-2)</SelectItem>
                    <SelectItem value="medium">Medium (3-5)</SelectItem>
                    <SelectItem value="high">High (5+)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div
          className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col"
          style={{ height: "calc(100vh - 200px)" }}
        >
          <div className="overflow-x-auto flex-1">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 ">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Service & Security
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Metrics
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Date & Cost
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentSessions.map((session: Session) => {
                  const misuseSeverity = getMisuseSeverity(
                    session.misuse_count
                  );
                  return (
                    <tr
                      key={session.id}
                      className="hover:bg-slate-50/80 transition-colors duration-150 cursor-pointer group"
                      onClick={() => openModal(session)}
                    >
                      <td className="p-4">
                        <div className="flex items-center">
                          <div>
                            <div className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                              {session.name}
                            </div>
                            <div className="text-sm text-slate-600 truncate max-w-[200px]">
                              {session.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        {session.whatsapp && (
                          <div className="flex items-center text-sm text-slate-600">
                            <Phone className="w-4 h-4 mr-2" />
                            <span className="font-mono">
                              {session.whatsapp}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="space-y-2 ">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                            {session.service || "Not specified"}
                          </span>
                          {session.misuse_count > 0 && (
                            <div
                              className={`inline-flex items-center px-3 py-1 ml-2 rounded-full text-xs font-medium border ${misuseSeverity.bgColor} ${misuseSeverity.color}`}
                            >
                              <Shield className="w-3 h-3 mr-1 " />
                              {session.misuse_count} misuse
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          <div className="flex items-center text-sm text-slate-600">
                            <MessageCircle className="w-4 h-4 mr-2" />
                            {session.conversation_count}
                          </div>
                          <div className="flex items-center text-sm text-slate-600">
                            <Ticket className="w-4 h-4 mr-2" />
                            {session.tickets?.length || 0}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          <div className="text-xs text-slate-600">
                            {formatDate(session.created_at)}
                          </div>
                          <div className="flex items-center text-sm font-semibold text-emerald-600">
                            ${getTotalCost(session).toFixed(6)}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openModal(session);
                          }}
                          className="text-xs inline-flex items-center text-blue-700  font-medium"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Empty State */}
            {filteredSessions?.length === 0 && (
              <div className="text-center py-16">
                <MessageCircle className="w-16 h-16 text-slate-300  mb-4" />
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  No sessions found
                </h3>
                <p className="text-slate-600 max-w-sm ">
                  {searchTerm ||
                  filterService !== "all" ||
                  filterDate !== "all" ||
                  filterMessageCount !== "all"
                    ? "Try adjusting your search or filters to see more results"
                    : "No chatbot sessions available yet"}
                </p>
              </div>
            )}
          </div>

          {/* Pagination */}
          {filteredSessions?.length > 0 && (
            <div className="border-t border-slate-200 bg-slate-50/50 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-700">Show</span>
                  <select
                    value={itemsPerPage}
                    onChange={handleItemsPerPageChange}
                    className="border border-slate-300 rounded-lg px-3 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                  >
                    <option value="5">5</option>
                    <option value="10">10</option>
                    <option value="20">20</option>
                    <option value="50">50</option>
                  </select>
                  <span className="text-sm text-slate-700">entries</span>
                </div>
                <span className="text-sm text-slate-700">
                  Showing {startIndex + 1} to {Math.min(endIndex, totalItems)}{" "}
                  of {totalItems}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={goToPreviousPage}
                  disabled={currentPage === 1}
                  className={`p-2 rounded-lg border transition-all duration-200 ${
                    currentPage === 1
                      ? "text-slate-400 border-slate-200 cursor-not-allowed"
                      : "text-slate-700 border-slate-300 hover:bg-white hover:shadow-sm"
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (page) => {
                      if (
                        page === 1 ||
                        page === totalPages ||
                        (page >= currentPage - 1 && page <= currentPage + 1)
                      ) {
                        return (
                          <button
                            key={page}
                            onClick={() => goToPage(page)}
                            className={`min-w-[40px] px-3 py-2 text-sm rounded-lg border transition-all duration-200 ${
                              currentPage === page
                                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                                : "text-slate-700 border-slate-300 hover:bg-white hover:shadow-sm"
                            }`}
                          >
                            {page}
                          </button>
                        );
                      } else if (
                        (page === currentPage - 2 && currentPage > 3) ||
                        (page === currentPage + 2 &&
                          currentPage < totalPages - 2)
                      ) {
                        return (
                          <span key={page} className="px-2 py-2 text-slate-500">
                            ...
                          </span>
                        );
                      }
                      return null;
                    }
                  )}
                </div>

                <button
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className={`p-2 rounded-lg border transition-all duration-200 ${
                    currentPage === totalPages
                      ? "text-slate-400 border-slate-200 cursor-not-allowed"
                      : "text-slate-700 border-slate-300 hover:bg-white hover:shadow-sm"
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Chat Modal */}

      {isModalOpen && selectedSession && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/50">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-sm">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {selectedSession.name}
                  </h2>
                  <p className="text-slate-600 text-sm">
                    {selectedSession.email}
                  </p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-3 hover:bg-slate-100 rounded-xl transition-all duration-200"
              >
                <X className="w-5 h-5 text-slate-600" />
              </button>
            </div>

            {/* Session Info */}
            <div className="bg-white p-6 border-b border-slate-200">
              <div className="flex flex-wrap gap-6 text-sm">
                <div className="flex items-center text-slate-600">
                  <Phone className="w-4 h-4 mr-2" />
                  <span className="font-mono">
                    {selectedSession.whatsapp || "No phone"}
                  </span>
                </div>
                <div className="flex items-center text-slate-600">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  {selectedSession.conversation_count}
                </div>
                <div className="flex items-center text-slate-600">
                  <Ticket className="w-4 h-4 mr-2" />
                  {selectedSession.tickets?.length || 0} tickets
                </div>
                <div className="flex items-center text-slate-600">
                  <Clock className="w-4 h-4 mr-2" />
                  {formatDate(selectedSession.created_at)}
                </div>
                <div className="flex items-center text-emerald-600 font-semibold">
                  <DollarSign className="w-4 h-4 mr-1" />
                  Total: ${getTotalCost(selectedSession).toFixed(6)}
                </div>
                {selectedSession.misuse_count > 0 && (
                  <div
                    className={`flex items-center px-3 py-1 rounded-full text-xs font-medium border ${
                      getMisuseSeverity(selectedSession.misuse_count).bgColor
                    } ${getMisuseSeverity(selectedSession.misuse_count).color}`}
                  >
                    <Shield className="w-3 h-3 mr-1" />
                    {selectedSession.misuse_count} misuse attempts
                  </div>
                )}

                <div className="text-sm text-slate-600">
                  Session ID:{" "}
                  <span className="font-mono">{selectedSession.id}</span>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-slate-200 bg-white">
              <div className="flex">
                <button
                  onClick={() => setActiveTab("conversation")}
                  className={`flex items-center px-8 py-4 text-sm font-semibold border-b-2 transition-all duration-200 ${
                    activeTab === "conversation"
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Conversation ({selectedSession.conversation_count})
                </button>
                <button
                  onClick={() => setActiveTab("tickets")}
                  className={`flex items-center px-8 py-4 text-sm font-semibold border-b-2 transition-all duration-200 ${
                    activeTab === "tickets"
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <Ticket className="w-4 h-4 mr-2" />
                  Tickets ({selectedSession.tickets?.length || 0})
                </button>
                {selectedSession.misuse_count > 0 && (
                  <button
                    onClick={() => setActiveTab("security")}
                    className={`flex items-center px-8 py-4 text-sm font-semibold border-b-2 transition-all duration-200 ${
                      activeTab === "security"
                        ? "border-blue-500 text-blue-600"
                        : "border-transparent text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    <Shield className="w-4 h-4 mr-2" />
                    Security ({selectedSession.misuse_count})
                  </button>
                )}
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-4 overflow-y-auto max-h-[50vh] bg-slate-50/30">
              {activeTab === "conversation" && (
                <div className="space-y-6">
                  {selectedSession.conversation.map(
                    (conv: Conversation, index: number) => (
                      <div key={index} className="space-y-4">
                        {/* User Message */}
                        <div className="flex justify-end">
                          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl rounded-br-none px-6 py-4 max-w-2xl shadow-sm">
                            <p className="text-sm font-medium">{conv.user}</p>
                            <p className="text-xs opacity-80 mt-2">
                              {formatDate(conv.userTimestamp)}
                            </p>
                          </div>
                        </div>

                        {/* Bot Response */}
                        <div className="flex justify-start">
                          <div className="bg-white text-slate-900 rounded-2xl rounded-bl-none px-6 py-4 max-w-2xl shadow-sm border border-slate-200">
                            <div
                              className="text-sm whitespace-pre-line"
                              dangerouslySetInnerHTML={{
                                __html: conv.bot.replace(
                                  /\*\*(.*?)\*\*/g,
                                  "<strong>$1</strong>"
                                ),
                              }}
                            />
                            <p className="text-xs text-slate-500 mt-2">
                              {formatDate(conv.botTimestamp)}
                            </p>

                            {/* Quick Replies */}
                            {conv.quick_replies &&
                              conv.quick_replies.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-slate-200">
                                  <div className="flex flex-wrap gap-2">
                                    {conv.quick_replies.map(
                                      (reply, replyIndex) => (
                                        <span
                                          key={replyIndex}
                                          className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-blue-50 text-blue-700 border border-blue-200 font-medium"
                                        >
                                          {reply}
                                        </span>
                                      )
                                    )}
                                  </div>
                                </div>
                              )}

                            {/* Usage Stats */}
                            {conv.usage && (
                              <div className="mt-4 pt-4 border-t border-slate-200">
                                <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                                  <span>Input: {conv.usage.input_tokens}</span>
                                  <span>
                                    Output: {conv.usage.output_tokens}
                                  </span>
                                  <span>Total: {conv.usage.total_tokens}</span>
                                  <span className="font-semibold text-emerald-600">
                                    Cost: $
                                    {conv.usage.estimated_cost_usd.toFixed(6)}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

              {activeTab === "tickets" && (
                <div className="space-y-4">
                  {selectedSession.tickets &&
                  selectedSession.tickets.length > 0 ? (
                    selectedSession.tickets.map((ticket: Ticket) => (
                      <div
                        key={ticket.id}
                        className="border border-slate-200 rounded-2xl p-6 hover:bg-white transition-all duration-200 bg-white shadow-sm"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h3 className="font-semibold text-slate-900 text-lg mb-2">
                              {ticket.subject}
                            </h3>
                            <p className="text-slate-600 leading-relaxed">
                              <div
                                className="prose prose-sm"
                                dangerouslySetInnerHTML={{
                                  __html: ticket.description,
                                }}
                              />
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                              ticket.status
                            )} ml-4`}
                          >
                            {ticket.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-slate-500">
                          <div>
                            <span className="font-medium">Ticket ID:</span>{" "}
                            <span className="font-mono">{ticket.id}</span>
                          </div>
                          <div>
                            <span className="font-medium">Created:</span>{" "}
                            {formatDate(ticket.created_at)}
                          </div>
                          <div>
                            <span className="font-medium">Updated:</span>{" "}
                            {formatDate(ticket.updated_at)}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12">
                      <Ticket className="w-16 h-16 text-slate-300  mb-4" />
                      <h3 className="text-lg font-semibold text-slate-900 mb-2">
                        No tickets found
                      </h3>
                      <p className="text-slate-600">
                        This session doesn't have any support tickets.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "security" && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">
                          Security Overview
                        </h3>
                        <p className="text-slate-600 mt-1">
                          {selectedSession.misuse_count} misuse attempt(s)
                          detected
                        </p>
                      </div>
                      <div
                        className={`flex items-center px-4 py-2 rounded-full text-sm font-semibold border ${
                          getMisuseSeverity(selectedSession.misuse_count)
                            .bgColor
                        } ${
                          getMisuseSeverity(selectedSession.misuse_count).color
                        }`}
                      >
                        <Shield className="w-4 h-4 mr-2" />
                        {getMisuseSeverity(selectedSession.misuse_count).label}
                      </div>
                    </div>

                    <div className="space-y-4">
                      {parseMisuseNotes(selectedSession?.misuse_notes).map(
                        (note, index) => (
                          <div
                            key={index}
                            className="flex items-start space-x-4 p-4 bg-rose-50/50 border border-rose-200 rounded-xl"
                          >
                            <AlertTriangle className="w-5 h-5 text-rose-500 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-rose-700">
                                  Blocked Attempt #{index + 1}
                                </span>
                                <span className="text-xs text-rose-600 font-mono">
                                  {formatDate(note.timestamp)}
                                </span>
                              </div>
                              <p className="text-sm text-rose-800 bg-white/50 p-3 rounded-lg border border-rose-100">
                                {note.message}
                              </p>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            {/* <div className="border-t border-slate-200 px-8 py-6 bg-white">
              <div className="flex justify-between items-center">
                <div className="text-sm text-slate-600">
                  Session ID:{" "}
                  <span className="font-mono">{selectedSession.id}</span>
                </div>
                <div className="flex space-x-3">
                  <button className="px-6 py-2.5 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 transition-all duration-200 font-medium">
                    Export Data
                  </button>
                  <button className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 font-medium shadow-sm">
                    Continue Conversation
                  </button>
                </div>
              </div>
            </div> */}
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatBotDashboard;
