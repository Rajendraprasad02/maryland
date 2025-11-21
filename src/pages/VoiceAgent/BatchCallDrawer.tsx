import React, { useMemo, useRef, useState, useEffect } from "react";
import {
  X,
  Clock,
  Users,
  Phone,
  AlertCircle,
  Upload,
  Contact,
  Search,
  Check,
  Filter,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import UploadRecipients, { RecipientRow } from "./UploadRecipients";
import RecipientsPreview from "./RecipientsPreview";
import SendOptions from "./SendOptions";
import { TimeWindowConfig, DEFAULT_TIME_WINDOW } from "./TimeWindowPicker";
import { useToast } from "@/hooks/use-toast";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

console.log(BASE_URL,'bad')

export type BatchSummary = {
  id: string;
  name: string;
  status: "Sending" | "Scheduled" | "Completed";
  recipients: number;
  sent: number;
  pickedUp: number;
  successful: number;
  createdAt: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (summary: BatchSummary) => void;
};

type WhenToSend = "now" | "schedule";

type ContactType = {
  id: number;
  businessname: string;
  firstname: string;
  lastname: string;
  username: string;
  title: string;
  email: string;
  countrycode: string;
  workphone: string;
  mobilecountrycode: string;
  mobile: string;
  vertical: string;
  company: string;
  endclient: string;
  reportingmanager: string;
  country: string;
  state: string;
  city: string;
  linkedin: string;
  source: string;
  address: string;
  notes: string;
  outreachdate: string | null;
  createdAt: string;
  updatedby: string | null;
  updatedAt: string;
  leadstatus: string;
  isactive: boolean;
};

type ApiResponse = {
  success: boolean;
  statusCode: number;
  message: string;
  data: ContactType[];
};

const uuid = () =>
  globalThis.crypto?.randomUUID?.() ??
  `b_${Date.now()}_${Math.random().toString(16).slice(2)}`;

const BatchCallDrawer: React.FC<Props> = ({ open, onClose, onCreated }) => {
  // ===== defaults / reset helper =====
  const defaults = useMemo(
    () => ({
      batchName: "",
      fromNumber: "+15512821255 (GroPlus)",
      timeWindowCfg: DEFAULT_TIME_WINDOW as TimeWindowConfig,
      whenToSend: "now" as WhenToSend,
      scheduledDateTime: "",
      timezone:
        (Intl.DateTimeFormat().resolvedOptions().timeZone as string) || "UTC",
      reservedOtherCalls: 1,
      batchConcurrency: 19,
      rows: [] as RecipientRow[],
    }),
    []
  );

  const { toast } = useToast();

  // ===== state =====
  const [batchName, setBatchName] = useState(defaults.batchName);
  const [fromNumber, setFromNumber] = useState(defaults.fromNumber);
  const fromNumberOptions = useMemo(
    () => [
      "+15512821255 (GroPlus)",
      "+12135551234 (Sales)",
      "+447700900123 (UK Line)",
    ],
    []
  );
  const [timeWindowCfg, setTimeWindowCfg] = useState<TimeWindowConfig>(
    defaults.timeWindowCfg
  );

  const [rows, setRows] = useState<RecipientRow[]>(defaults.rows);
  const recipientsCount = rows.length;
  const validRows = rows.filter((r) => r._valid);
  const invalidRows = rows.filter((r) => !r._valid);
  const allValid = recipientsCount > 0 && invalidRows.length === 0;

  const [whenToSend, setWhenToSend] = useState<WhenToSend>(defaults.whenToSend);
  const [scheduledDateTime, setScheduledDateTime] = useState<string>(
    defaults.scheduledDateTime
  );
  const tzOptions =
    (typeof Intl.supportedValuesOf === "function" &&
      Intl.supportedValuesOf("timeZone")) ||
    ([
      "UTC",
      "America/New_York",
      "Europe/London",
      "Asia/Kolkata",
      "Asia/Singapore",
      "Asia/Tokyo",
    ] as string[]);
  const [timezone, setTimezone] = useState<string>(defaults.timezone);

  const [reservedOtherCalls, setReservedOtherCalls] = useState<number>(
    defaults.reservedOtherCalls
  );
  const [batchConcurrency, setBatchConcurrency] = useState<number>(
    defaults.batchConcurrency
  );

  // Contacts state
  const [contacts, setContacts] = useState<ContactType[]>([]);
  const [selectedContacts, setSelectedContacts] = useState<ContactType[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"upload" | "contacts">("upload");

  // Derived
  const canSend =
    batchName.trim().length > 0 && recipientsCount > 0 && allValid;
  const estMinutes = Math.ceil(
    (recipientsCount * 5) / Math.max(1, batchConcurrency)
  );

  // Modals
  const [showError, setShowError] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    businessname: "",
    countrycode: "",
    mobilecountrycode: "",
    company: "",
    country: "",
    state: "",
    city: "",
    isactive: "",
  });

  // Add this function to get unique filter options
  const getFilterOptions = useMemo(() => {
    const businessnames = new Set<string>();
    const countrycodes = new Set<string>();
    const mobilecountrycodes = new Set<string>();
    const companies = new Set<string>();
    const countries = new Set<string>();
    const states = new Set<string>();
    const cities = new Set<string>();

    contacts.forEach((contact) => {
      if (contact.businessname) businessnames.add(contact.businessname);
      if (contact.countrycode) countrycodes.add(contact.countrycode);
      if (contact.mobilecountrycode)
        mobilecountrycodes.add(contact.mobilecountrycode);
      if (contact.company) companies.add(contact.company);
      if (contact.country && contact.country !== "TBC")
        countries.add(contact.country);
      if (contact.state && contact.state !== "TBC") states.add(contact.state);
      if (contact.city && contact.city !== "TBC") cities.add(contact.city);
    });

    return {
      businessnames: Array.from(businessnames).sort(),
      countrycodes: Array.from(countrycodes).sort(),
      mobilecountrycodes: Array.from(mobilecountrycodes).sort(),
      companies: Array.from(companies).sort(),
      countries: Array.from(countries).sort(),
      states: Array.from(states).sort(),
      cities: Array.from(cities).sort(),
    };
  }, [contacts]);

  // Load contacts from API
  useEffect(() => {
    const fetchContacts = async () => {
      setLoadingContacts(true);
      try {
        const response = await fetch("/api/campaign/user-emails");
        const data: ApiResponse = await response.json();

        if (data.success && data.data) {
          setContacts(data.data.filter((contact) => contact.isactive));
        } else {
          throw new Error(data.message || "Failed to fetch contacts");
        }
      } catch (error) {
        console.error("Error fetching contacts:", error);
        toast({
          title: "Failed to load contacts",
          description: "Please try again later",
          variant: "destructive",
        });
      } finally {
        setLoadingContacts(false);
      }
    };

    if (open && activeTab === "contacts") {
      fetchContacts();
    }
  }, [open, activeTab, toast]);

  // Filter contacts based on search
  // const filteredContacts = useMemo(() => {
  //   if (!searchTerm.trim()) return contacts;

  //   const term = searchTerm.toLowerCase();
  //   return contacts.filter((contact) => {
  //     const firstName = contact.firstname || "";
  //     const lastName = contact.lastname || "";
  //     const email = contact.email || "";
  //     const company = contact.company || "";
  //     const mobile = contact.mobile || "";
  //     const mobileCountryCode = contact.mobilecountrycode || "";

  //     return (
  //       firstName.toLowerCase().includes(term) ||
  //       lastName.toLowerCase().includes(term) ||
  //       email.toLowerCase().includes(term) ||
  //       company.toLowerCase().includes(term) ||
  //       (mobileCountryCode + mobile).includes(term)
  //     );
  //   });
  // }, [contacts, searchTerm]);

  // Update the filteredContacts function to include filters
  const filteredContacts = useMemo(() => {
    let filtered = contacts;

    // Apply search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((contact) => {
        const businessname = contact.businessname || "";
        const firstname = contact.firstname || "";
        const lastname = contact.lastname || "";
        const username = contact.username || "";
        const title = contact.title || "";
        const email = contact.email || "";
        const company = contact.company || "";
        const country = contact.country || "";
        const state = contact.state || "";
        const city = contact.city || "";
        const notes = contact.notes || "";
        const workphone = contact.workphone || "";
        const mobile = contact.mobile || "";
        const countrycode = contact.countrycode || "";
        const mobilecountrycode = contact.mobilecountrycode || "";

        return (
          businessname.toLowerCase().includes(term) ||
          firstname.toLowerCase().includes(term) ||
          lastname.toLowerCase().includes(term) ||
          username.toLowerCase().includes(term) ||
          title.toLowerCase().includes(term) ||
          email.toLowerCase().includes(term) ||
          company.toLowerCase().includes(term) ||
          country.toLowerCase().includes(term) ||
          state.toLowerCase().includes(term) ||
          city.toLowerCase().includes(term) ||
          notes.toLowerCase().includes(term) ||
          workphone.includes(term) ||
          mobile.includes(term) ||
          countrycode.includes(term) ||
          mobilecountrycode.includes(term) ||
          (countrycode + workphone).includes(term) ||
          (mobilecountrycode + mobile).includes(term)
        );
      });
    }

    // Apply additional filters
    if (filters.businessname) {
      filtered = filtered.filter(
        (contact) => contact.businessname === filters.businessname
      );
    }
    if (filters.countrycode) {
      filtered = filtered.filter(
        (contact) => contact.countrycode === filters.countrycode
      );
    }
    if (filters.mobilecountrycode) {
      filtered = filtered.filter(
        (contact) => contact.mobilecountrycode === filters.mobilecountrycode
      );
    }
    if (filters.company) {
      filtered = filtered.filter(
        (contact) => contact.company === filters.company
      );
    }
    if (filters.country) {
      filtered = filtered.filter(
        (contact) => contact.country === filters.country
      );
    }
    if (filters.state) {
      filtered = filtered.filter((contact) => contact.state === filters.state);
    }
    if (filters.city) {
      filtered = filtered.filter((contact) => contact.city === filters.city);
    }
    if (filters.isactive) {
      const isActiveFilter = filters.isactive === "true";
      filtered = filtered.filter(
        (contact) => contact.isactive === isActiveFilter
      );
    }

    return filtered;
  }, [contacts, searchTerm, filters]);

  // Add this function to clear all filters
  const clearFilters = () => {
    setFilters({
      businessname: "",
      countrycode: "",
      mobilecountrycode: "",
      company: "",
      country: "",
      state: "",
      city: "",
      isactive: "",
    });
  };

  // Add this function to check if any filter is active
  const hasActiveFilters = Object.values(filters).some((value) => value !== "");

  const formatPhoneNumber = (contact: ContactType) => {
    const countryCode =
      contact.mobilecountrycode || contact.countrycode || "+1";
    const mobile = contact.mobile || contact.workphone || "";
    return `${countryCode}${mobile}`;
  };

  // Handle contact selection
  const toggleContactSelection = (contact: ContactType) => {
    setSelectedContacts((prev) => {
      const isSelected = prev.some((c) => c.id === contact.id);
      if (isSelected) {
        return prev.filter((c) => c.id !== contact.id);
      } else {
        return [...prev, contact];
      }
    });
  };

  // Add selected contacts to recipients
  const addSelectedContactsToRecipients = () => {
    const newRecipients: RecipientRow[] = selectedContacts.map((contact) => ({
      id: `contact_${contact.id}`,
      phone_number: formatPhoneNumber(contact),
      // first_name: contact.firstname,
      // last_name: contact.lastname,
      username: contact.username,
      company: contact.company,
      email: contact.email,
      _valid: true,
    }));

    setRows((prev) => [...prev, ...newRecipients]);
    setSelectedContacts([]);
    setActiveTab("upload");

    toast({
      title: "Contacts added",
      description: `${newRecipients.length} contacts added to recipients`,
    });
  };

  // reset helper
  const resetForm = () => {
    setBatchName(defaults.batchName);
    setFromNumber(defaults.fromNumber);
    setTimeWindowCfg(DEFAULT_TIME_WINDOW);
    setRows(defaults.rows);
    setWhenToSend(defaults.whenToSend);
    setScheduledDateTime(defaults.scheduledDateTime);
    setTimezone(defaults.timezone);
    setReservedOtherCalls(defaults.reservedOtherCalls);
    setBatchConcurrency(defaults.batchConcurrency);
    setSelectedContacts([]);
    setSearchTerm("");
    setActiveTab("upload");
  };

  const handleSaveDraft = () => {
    if (batchName.trim().length === 0) {
      toast({
        title: "Batch name required",
        description: "Please enter a name for your batch call",
        variant: "destructive",
      });
      return;
    }
    setShowError(false);
    toast({
      title: "Draft saved",
      description: "Your batch call has been saved as draft",
    });
  };

  // Add this function near your other utility functions
  const toUnixTimestampMs = (dateStr: string, timeStr: string): number => {
    const dateTimeStr = `${dateStr}T${timeStr}`;
    const date = new Date(dateTimeStr);
    return date.getTime(); // milliseconds
  };

  const actuallySend = async () => {
    // Transform recipients → tasks
    const tasks = rows.map(({ _valid, id, phone_number, ...rest }) => ({
      to_number: phone_number,
      metadata: { ...rest },
    }));

    // Calculate trigger timestamp if scheduled
    let triggerTimestamp: number | null = null;
    if (whenToSend === "schedule" && scheduledDateTime) {
      // scheduledDateTime is in format "YYYY-MM-DDTHH:mm"
      const [datePart, timePart] = scheduledDateTime.split("T");
      triggerTimestamp = toUnixTimestampMs(datePart, timePart + ":00"); // Add seconds
    }

    const payload = {
      batchName,
      fromNumber,
      whenToSend,
      scheduledAt:
        whenToSend === "schedule"
          ? {
              datetimeLocal: scheduledDateTime,
              timezone,
              triggerTimestamp, // Add timestamp here
            }
          : null,
      timeWindow: timeWindowCfg,
      reservedOtherCalls,
      batchConcurrency,
      tasks,
      triggerTimestamp: whenToSend === "schedule" ? triggerTimestamp : null, // Also add at root level for easy access
    };

    try {
      const res = await fetch(`${BASE_URL}/retell/start-batch-call`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      console.log("✅ Batch call initiated:", data);
      if (!res.ok) {
        // ✅ throw a meaningful message if backend sent one
        throw new Error(data?.message || `HTTP error! status: ${res.status}`);
      }

      toast({
        title: "Batch call scheduled successfully!",
        description: `Batch "${batchName}" with ${rows.length} recipients has been scheduled.`,
      });

      // Create local summary for UI
      const summary: BatchSummary = {
        id: uuid(),
        name: batchName,
        status: whenToSend === "schedule" ? "Scheduled" : "Sending",
        recipients: rows.length,
        sent: 0,
        pickedUp: 0,
        successful: 0,
        createdAt: new Date().toISOString(),
      };
      onCreated(summary);

      resetForm();
      onClose();
    } catch (error) {
      console.error("❌ Error starting batch call:", error);
      toast({
        title: "Failed to schedule batch call",
        description:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        variant: "destructive",
      });
    }
  };

  const handleSend = () => {
    if (!batchName.trim()) {
      toast({
        title: "Batch name required",
        description: "Please enter a name for your batch call",
        variant: "destructive",
      });
      return;
    }
    if (recipientsCount === 0) {
      toast({
        title: "Recipients required",
        description: "Please add at least one recipient",
        variant: "destructive",
      });
      return;
    }
    if (!allValid) {
      toast({
        title: "Invalid recipients",
        description: "Please fix all invalid phone numbers before sending",
        variant: "destructive",
      });
      return;
    }
    setShowConfirm(true);
  };

  const ref = useRef<HTMLDivElement | null>(null);

  return (
    <aside
      ref={ref}
      className={[
        "fixed right-0 top-0 z-50 h-screen w-full max-w-[1400px] bg-white shadow-2xl border-l border-gray-200",
        "transition-transform duration-300 ease-in-out",
        open ? "translate-x-0" : "translate-x-full",
        "flex flex-col",
      ].join(" ")}
      role="dialog"
      aria-modal="true"
      aria-label="Create a batch call"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-8 h-20 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Phone className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-bold text-2xl text-gray-900">
                Create Batch Call
              </span>
              <div className="flex items-center gap-3 text-sm text-gray-600 mt-1">
                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs font-medium">
                  ${(recipientsCount * 0.005).toFixed(2)} estimated
                </span>
                <span>•</span>
                <span>$0.005 per dial</span>
              </div>
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-white/80 transition-all duration-200"
          onClick={() => {
            resetForm();
            onClose();
          }}
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </Button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-hidden bg-gray-50/30">
        <div className="h-full grid grid-cols-1 xl:grid-cols-2 gap-0">
          {/* Left column - Form */}
          <div className="overflow-y-auto px-8 py-8 space-y-8 border-r border-gray-200 bg-white">
            {/* Batch Information */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-xl text-gray-900">
                    Batch Information
                  </h3>
                  <p className="text-sm text-gray-500">
                    Basic details for your batch call
                  </p>
                </div>
              </div>

              {/* Batch Call Name */}
              <div className="space-y-3">
                <label className="text-sm font-medium flex items-center gap-2 text-gray-700">
                  Batch Call Name
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  className="w-full h-12 rounded-xl border border-gray-300 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white"
                  placeholder="Enter batch name..."
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                />
                {!batchName.trim() && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    Batch name is required
                  </p>
                )}
              </div>

              {/* From number */}
              <div className="space-y-3">
                <label className="text-sm font-medium flex items-center gap-2 text-gray-700">
                  From Number
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    className="w-full h-12 rounded-xl border border-gray-300 pr-12 pl-4 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white transition-all duration-200"
                    value={fromNumber}
                    onChange={(e) => setFromNumber(e.target.value)}
                  >
                    {fromNumberOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                    <ChevronDown className="w-4 h-4 text-gray-500" />
                  </div>
                </div>
              </div>
            </div>

            {/* Recipients Section */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Users className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-xl text-gray-900">
                      Recipients
                    </h3>
                    <p className="text-sm text-gray-500">
                      Add contacts to your batch call
                    </p>
                  </div>
                </div>
                {recipientsCount > 0 && (
                  <div className="flex items-center gap-3 text-sm">
                    <span
                      className={`px-3 py-1.5 rounded-full font-medium ${
                        allValid
                          ? "bg-green-100 text-green-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {validRows.length} valid
                    </span>
                    {invalidRows.length > 0 && (
                      <span className="px-3 py-1.5 rounded-full bg-red-100 text-red-700 font-medium">
                        {invalidRows.length} invalid
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Tabs for Upload vs Contacts */}
              <div className="bg-gray-100 rounded-2xl p-1.5">
                <div className="flex gap-1">
                  <button
                    onClick={() => setActiveTab("upload")}
                    className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 ${
                      activeTab === "upload"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <div className="flex items-center gap-2 justify-center">
                      <Upload className="w-4 h-4" />
                      Upload CSV
                    </div>
                  </button>
                  <button
                    onClick={() => setActiveTab("contacts")}
                    className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 ${
                      activeTab === "contacts"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <div className="flex items-center gap-2 justify-center">
                      <Contact className="w-4 h-4" />
                      Select Contacts ({contacts.length})
                    </div>
                  </button>
                </div>
              </div>

              {/* Tab Content */}
              {activeTab === "upload" ? (
                <UploadRecipients rows={rows} setRows={setRows} />
              ) : (
                <div className="space-y-4">
                  {/* Search and Filters Section */}
                  <div className="space-y-4">
                    <div className="flex gap-3">
                      <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Search contacts by business name, name, username, email, phone, company, location, or notes"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full h-11 pl-10 pr-4 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all duration-200"
                        />
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => setShowFilters(!showFilters)}
                        className="flex items-center gap-2 border-gray-300"
                      >
                        <Filter className="w-4 h-4" />
                        Filters
                        {hasActiveFilters && (
                          <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                        )}
                      </Button>
                      {selectedContacts.length > 0 && (
                        <Button
                          onClick={addSelectedContactsToRecipients}
                          className="bg-blue-600 hover:bg-blue-700 whitespace-nowrap"
                        >
                          Add {selectedContacts.length} Contacts
                        </Button>
                      )}
                    </div>

                    {/* Filters Dropdown */}
                    {showFilters && (
                      <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium text-gray-900">
                            Filter Contacts
                          </h4>
                          {hasActiveFilters && (
                            <Button
                              variant="ghost"
                              onClick={clearFilters}
                              className="text-sm text-blue-600 hover:text-blue-700"
                            >
                              Clear all
                            </Button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          {/* Business Name Filter */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Business Name
                            </label>
                            <div className="relative">
                              <select
                                value={filters.businessname}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    businessname: e.target.value,
                                  }))
                                }
                                className="w-full h-10 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                              >
                                <option value="">All business names</option>
                                {getFilterOptions.businessnames.map(
                                  (businessname) => (
                                    <option
                                      key={businessname}
                                      value={businessname}
                                    >
                                      {businessname}
                                    </option>
                                  )
                                )}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>

                          {/* Company Filter */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Company
                            </label>
                            <div className="relative">
                              <select
                                value={filters.company}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    company: e.target.value,
                                  }))
                                }
                                className="w-full h-10 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                              >
                                <option value="">All companies</option>
                                {getFilterOptions.companies.map((company) => (
                                  <option key={company} value={company}>
                                    {company}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>

                          {/* Country Filter */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Country
                            </label>
                            <div className="relative">
                              <select
                                value={filters.country}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    country: e.target.value,
                                  }))
                                }
                                className="w-full h-10 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                              >
                                <option value="">All countries</option>
                                {getFilterOptions.countries.map((country) => (
                                  <option key={country} value={country}>
                                    {country}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>

                          {/* State Filter */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              State
                            </label>
                            <div className="relative">
                              <select
                                value={filters.state}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    state: e.target.value,
                                  }))
                                }
                                className="w-full h-10 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                              >
                                <option value="">All states</option>
                                {getFilterOptions.states.map((state) => (
                                  <option key={state} value={state}>
                                    {state}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>

                          {/* City Filter */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              City
                            </label>
                            <div className="relative">
                              <select
                                value={filters.city}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    city: e.target.value,
                                  }))
                                }
                                className="w-full h-10 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                              >
                                <option value="">All cities</option>
                                {getFilterOptions.cities.map((city) => (
                                  <option key={city} value={city}>
                                    {city}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>

                          {/* Country Code Filter */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Country Code
                            </label>
                            <div className="relative">
                              <select
                                value={filters.countrycode}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    countrycode: e.target.value,
                                  }))
                                }
                                className="w-full h-10 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                              >
                                <option value="">All country codes</option>
                                {getFilterOptions.countrycodes.map((code) => (
                                  <option key={code} value={code}>
                                    {code}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>

                          {/* Active Status Filter */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Active Status
                            </label>
                            <div className="relative">
                              <select
                                value={filters.isactive}
                                onChange={(e) =>
                                  setFilters((prev) => ({
                                    ...prev,
                                    isactive: e.target.value,
                                  }))
                                }
                                className="w-full h-10 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                              >
                                <option value="">All status</option>
                                <option value="true">Active</option>
                                <option value="false">Inactive</option>
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>
                        </div>

                        {hasActiveFilters && (
                          <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
                            <span className="text-sm text-gray-600">
                              Active filters:
                            </span>
                            {filters.businessname && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                                Business: {filters.businessname}
                                <button
                                  onClick={() =>
                                    setFilters((prev) => ({
                                      ...prev,
                                      businessname: "",
                                    }))
                                  }
                                  className="ml-1 hover:text-blue-900"
                                >
                                  ×
                                </button>
                              </span>
                            )}
                            {filters.countrycode && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                                Country Code: {filters.countrycode}
                                <button
                                  onClick={() =>
                                    setFilters((prev) => ({
                                      ...prev,
                                      countrycode: "",
                                    }))
                                  }
                                  className="ml-1 hover:text-green-900"
                                >
                                  ×
                                </button>
                              </span>
                            )}
                            {filters.mobilecountrycode && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800">
                                Mobile Code: {filters.mobilecountrycode}
                                <button
                                  onClick={() =>
                                    setFilters((prev) => ({
                                      ...prev,
                                      mobilecountrycode: "",
                                    }))
                                  }
                                  className="ml-1 hover:text-purple-900"
                                >
                                  ×
                                </button>
                              </span>
                            )}
                            {filters.company && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-orange-100 text-orange-800">
                                Company: {filters.company}
                                <button
                                  onClick={() =>
                                    setFilters((prev) => ({
                                      ...prev,
                                      company: "",
                                    }))
                                  }
                                  className="ml-1 hover:text-orange-900"
                                >
                                  ×
                                </button>
                              </span>
                            )}
                            {filters.country && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 text-red-800">
                                Country: {filters.country}
                                <button
                                  onClick={() =>
                                    setFilters((prev) => ({
                                      ...prev,
                                      country: "",
                                    }))
                                  }
                                  className="ml-1 hover:text-red-900"
                                >
                                  ×
                                </button>
                              </span>
                            )}
                            {filters.state && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-indigo-100 text-indigo-800">
                                State: {filters.state}
                                <button
                                  onClick={() =>
                                    setFilters((prev) => ({
                                      ...prev,
                                      state: "",
                                    }))
                                  }
                                  className="ml-1 hover:text-indigo-900"
                                >
                                  ×
                                </button>
                              </span>
                            )}
                            {filters.city && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-pink-100 text-pink-800">
                                City: {filters.city}
                                <button
                                  onClick={() =>
                                    setFilters((prev) => ({
                                      ...prev,
                                      city: "",
                                    }))
                                  }
                                  className="ml-1 hover:text-pink-900"
                                >
                                  ×
                                </button>
                              </span>
                            )}
                            {filters.isactive && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-800">
                                Status:{" "}
                                {filters.isactive === "true"
                                  ? "Active"
                                  : "Inactive"}
                                <button
                                  onClick={() =>
                                    setFilters((prev) => ({
                                      ...prev,
                                      isactive: "",
                                    }))
                                  }
                                  className="ml-1 hover:text-gray-900"
                                >
                                  ×
                                </button>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Results Count */}
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-600">
                        Showing {filteredContacts.length} of {contacts.length}{" "}
                        contacts
                        {hasActiveFilters && " (filtered)"}
                      </p>
                      {hasActiveFilters && (
                        <Button
                          variant="ghost"
                          onClick={clearFilters}
                          className="text-sm text-blue-600 hover:text-blue-700"
                        >
                          Clear filters
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Contacts List */}
                  <div className="border border-gray-200 rounded-xl bg-white max-h-96 overflow-y-auto">
                    {loadingContacts ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      </div>
                    ) : filteredContacts.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <Contact className="w-12 h-12 mx-auto mb-3 opacity-50" />
                        <p>No contacts found</p>
                        {searchTerm && (
                          <p className="text-sm">Try adjusting your search</p>
                        )}
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {filteredContacts.map((contact) => {
                          const isSelected = selectedContacts.some(
                            (c) => c.id === contact.id
                          );
                          return (
                            <div
                              key={contact.id}
                              onClick={() => toggleContactSelection(contact)}
                              className={`p-4 cursor-pointer transition-all duration-200 ${
                                isSelected
                                  ? "bg-blue-50 border-l-4 border-l-blue-600"
                                  : "hover:bg-gray-50"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                                    isSelected
                                      ? "bg-blue-600 border-blue-600"
                                      : "border-gray-300"
                                  }`}
                                >
                                  {isSelected && (
                                    <Check className="w-3 h-3 text-white" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-gray-900 truncate">
                                      {contact.firstname} {contact.lastname}
                                    </span>
                                    {contact.title !== "TBC" && (
                                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                                        {contact.title}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-sm text-gray-600 mt-1">
                                    {formatPhoneNumber(contact)}
                                  </div>
                                  <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                                    <span>{contact.company}</span>
                                    <span>•</span>
                                    <span>{contact.email}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Send Options */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Clock className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-xl text-gray-900">
                    Send Options
                  </h3>
                  <p className="text-sm text-gray-500">
                    Configure when and how to send calls
                  </p>
                </div>
              </div>

              <SendOptions
                whenToSend={whenToSend}
                setWhenToSend={setWhenToSend}
                scheduledDateTime={scheduledDateTime}
                setScheduledDateTime={setScheduledDateTime}
                timezone={timezone}
                setTimezone={setTimezone}
                tzOptions={tzOptions as string[]}
                timeWindowCfg={timeWindowCfg}
                setTimeWindowCfg={setTimeWindowCfg}
                reservedOtherCalls={reservedOtherCalls}
                setReservedOtherCalls={(v) => {
                  setReservedOtherCalls(v);
                  setBatchConcurrency(Math.max(1, 20 - v));
                }}
                batchConcurrency={batchConcurrency}
                setBatchConcurrency={setBatchConcurrency}
                recipientsCount={recipientsCount}
                estMinutes={estMinutes}
              />
            </div>

            {/* Terms */}
            <div className="text-xs text-gray-600 p-4 bg-blue-50 rounded-xl border border-blue-100">
              By proceeding, you acknowledge that you have read and agree to our{" "}
              <a href="#" className="text-blue-600 hover:underline font-medium">
                Terms of Service
              </a>{" "}
              and{" "}
              <a href="#" className="text-blue-600 hover:underline font-medium">
                Privacy Policy
              </a>
              . All calls are charged at $0.005 per dial.
            </div>
          </div>

          {/* Right column - Preview */}
          <div className="overflow-hidden flex flex-col bg-white">
            <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
              <h3 className="font-semibold text-lg text-gray-900 flex items-center gap-2">
                Recipients Preview
                <span className="text-sm font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                  {recipientsCount} contacts
                </span>
              </h3>
            </div>
            <div className="flex-1 overflow-hidden">
              <RecipientsPreview rows={rows} />
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6 text-sm text-gray-600">
            <div className="flex items-center gap-2 bg-gray-100 px-3 py-2 rounded-lg">
              <Users className="w-4 h-4" />
              <span className="font-medium">{recipientsCount} recipients</span>
            </div>
            <div className="flex items-center gap-2 bg-gray-100 px-3 py-2 rounded-lg">
              <Clock className="w-4 h-4" />
              <span className="font-medium">~{estMinutes} min estimated</span>
            </div>
            {!allValid && invalidRows.length > 0 && (
              <div className="flex items-center gap-2 bg-amber-100 text-amber-700 px-3 py-2 rounded-lg">
                <AlertCircle className="w-4 h-4" />
                <span className="font-medium">
                  {invalidRows.length} invalid number(s)
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={handleSaveDraft}
              disabled={!batchName.trim()}
              className="min-w-28 h-11 rounded-xl border-gray-300 hover:bg-gray-50 transition-all duration-200"
            >
              Save Draft
            </Button>
            <Button
              onClick={handleSend}
              disabled={!canSend}
              className="min-w-28 h-11 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              {whenToSend === "schedule" ? "Schedule Batch" : "Send Now"}
            </Button>
          </div>
        </div>
      </div>

      {/* Confirm modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={() => setShowConfirm(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl border border-gray-200 w-[520px] p-6 transform transition-all">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="font-bold text-xl text-gray-900 mb-3">
                  {whenToSend === "schedule"
                    ? "Schedule Calls?"
                    : "Send Calls Now?"}
                </div>
                <div className="text-sm text-gray-600 space-y-3">
                  <p>
                    You are about to{" "}
                    {whenToSend === "schedule" ? "schedule" : "send"} calls to{" "}
                    <strong className="text-gray-900">
                      {recipientsCount} recipients
                    </strong>
                    .
                  </p>
                  <div className="bg-gray-50 p-4 rounded-xl space-y-2">
                    <div className="flex justify-between">
                      <span>Estimated cost:</span>
                      <strong className="text-gray-900">
                        ${(recipientsCount * 0.005).toFixed(2)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Estimated duration:</span>
                      <strong className="text-gray-900">
                        ~{estMinutes} minutes
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Concurrent calls:</span>
                      <strong className="text-gray-900">
                        {batchConcurrency}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setShowConfirm(false)}
                className="min-w-24 h-11 rounded-xl border-gray-300 hover:bg-gray-50"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setShowConfirm(false);
                  actuallySend();
                }}
                className="min-w-24 h-11 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold"
              >
                {whenToSend === "schedule" ? "Schedule" : "Send Now"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default BatchCallDrawer;
