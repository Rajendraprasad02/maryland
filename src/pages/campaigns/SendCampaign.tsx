import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Send, Users, X, ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { API_ENDPOINTS } from "@/config/api";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";

interface Template {
  id: number;
  name: string;
  subject: string;
  html: string;
  campaignId?: number;
  campaign?: { id: number; CampaignName?: string };
}

interface Campaign {
  id: number;
  CampaignName: string;
  Desc?: string;
}

interface User {
  id: number;
  username: string;
  email: string;
  businessname?: string;
  company?: string;
  title?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  leadstatus?: string;
}

const SendCampaign = ({ onCreate }: { onCreate?: () => void }) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string>("");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [recipients, setRecipients] = useState<User[]>([]);
  const [customSubject, setCustomSubject] = useState("");
  const [customText, setCustomText] = useState("");
  const [isSending, setIsSending] = useState(false);

  // ✅ Filters (now dropdown-based)
  const [businessNameFilter, setBusinessNameFilter] = useState("all");
  const [emailFilter, setEmailFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
const [searchText, setSearchText] = useState("");
const [suggestions, setSuggestions] = useState([]);
const [usernameFilter, setUsernameFilter] = useState("all");
const [cityFilter, setCityFilter] = useState("all");
const [stateFilter, setStateFilter] = useState("all");
const [countryFilter, setCountryFilter] = useState("all");
const [leadStatusFilter, setLeadStatusFilter] = useState("all");


const [campaignId, setCampaignId] = useState<number | null>(null);
const [logs, setLogs] = useState<any[]>([]);
const [completed, setCompleted] = useState(false);
const [error, setError] = useState<string | null>(null);
 const {id} = useSelector((state: RootState) => state.mail);
 console.log(id,'hihihiihihi')

console.log(users)

  const { toast } = useToast();

  /* --------------------------- Fetch all initial data --------------------------- */
  useEffect(() => {
    fetchCampaigns();
    fetchUsers();
  }, []);

  // ✅ Improved search function (supports country, city, state, address)
const handleSearch = (value: string) => {
  const query = value.trim().toLowerCase();
  setSearchText(value);

  if (!query) {
    setSuggestions([]);
    return;
  }

  const matched = users
    .filter((u) =>
      [
        u.username,
        u.email,
        u.businessname,
        u.title,
        u.company,
        u.address,
        u.city,
        u.state,
        u.country,
        u.leadstatus
      ]
        .filter(Boolean) // only check non-empty fields
        .some((field) => field.toLowerCase().includes(query))
    )
    .slice(0, 8); // show up to 8 matches

  setSuggestions(matched);
};



const FilterSelect = ({
  label,
  value,
  onChange,
  options,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: string[];
  disabled?: boolean;
}) => (
  <div>
    <Label className="text-sm font-medium">{label}</Label>
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger>
        <SelectValue placeholder={`Filter by ${label.toLowerCase()}`} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All</SelectItem>
        {options.map((opt) => (
          <SelectItem key={opt} value={opt}>
            {opt}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);


  // ✅ Fetch all campaigns
  const fetchCampaigns = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.getAll);
      const data = await response.json();
      setCampaigns(data.data || []);
    } catch {
      toast({
        title: "Error",
        description: "Failed to fetch campaigns",
        variant: "destructive",
      });
    }
  };

  // ✅ Fetch templates dynamically by selected campaign
  const fetchTemplatesByCampaign = async (campaignId: number) => {
    try {
      const response = await fetch(
        `${API_ENDPOINTS.listTemplates}?campaignId=${campaignId}`
      );
      const data = await response.json();

      const templatesArray = Array.isArray(data.data?.data)
        ? data.data.data
        : Array.isArray(data.data)
        ? data.data
        : [];

      setTemplates(templatesArray);

      if (templatesArray.length > 0) {
        toast({
          title: "Templates Loaded",
          description: `${templatesArray.length} template(s) found for this campaign.`,
        });
      } else {
        toast({
          title: "No Templates Found",
          description: "No templates are linked to this campaign.",
        });
      }
    } catch (err) {
      console.error("❌ Error fetching templates:", err);
      toast({
        title: "Error",
        description: "Failed to fetch templates for this campaign.",
        variant: "destructive",
      });
    }
  };

  // ✅ Fetch users
  const fetchUsers = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.userDetails);
      const data = await response.json();
      setUsers(data.data || []);
    } catch {
      toast({
        title: "Error",
        description: "Failed to fetch user emails",
        variant: "destructive",
      });
    }
  };

//   useEffect(() => {
//   if (!campaignId) return;

//   const url = `localhost:8081/api/campaign/send-progress/${campaignId}`;
//   console.log("📡 Connecting to SSE:", url);

//   // Toast: Start
//   toast({
//     title: "📤 Campaign Started",
//     description: `Tracking live progress for Campaign #${campaignId}...`,
//   });

//   const eventSource = new EventSource(url, { withCredentials: false });

//   eventSource.onmessage = (event) => {
//     try {
//       const data = JSON.parse(event.data);

//       if (data.completed) {
//         // ✅ Completed Event
//         setCompleted(true);
//         eventSource.close();

//         toast({
//           title: "✅ Campaign Completed",
//           description: `All emails processed successfully.`,
//         });
//       } else if (data.error) {
//         // ❌ Error Event
//         setError(data.error);
//         toast({
//           title: "❌ Campaign Error",
//           description: data.error,
//           variant: "destructive",
//         });
//       } else {
//         // 🧾 Regular Progress
//         setLogs((prev) => [...prev, data]);
//         console.log("📨 Progress:", data);

//         toast({
//           title: "📈 Sending Progress",
//           description: `Emails sent: ${data.sentCount || 0}/${data.total || "?"}`,
//           duration: 2000,
//         });
//       }
//     } catch (err) {
//       console.error("Error parsing SSE data:", err);
//       toast({
//         title: "⚠️ Data Error",
//         description: "Failed to parse server event data.",
//         variant: "destructive",
//       });
//     }
//   };

//   eventSource.onerror = (err) => {
//     console.error("SSE connection error:", err);
//     setError("Connection lost or server error.");

//     toast({
//       title: "🚨 Connection Lost",
//       description: "Server connection interrupted. Please try again later.",
//       variant: "destructive",
//     });

//     eventSource.close();
//   };

//   // Cleanup
//   return () => {
//     console.log("🧹 Closing SSE connection...");
//     eventSource.close();
//   };
// }, [campaignId]);


  // ✅ Trigger template fetch when campaign changes
  useEffect(() => {
    if (selectedCampaign) {
      const campaignId = Number(selectedCampaign);
      fetchTemplatesByCampaign(campaignId);
      setSelectedTemplate("");
    } else {
      setTemplates([]);
      setSelectedTemplate("");
    }
  }, [selectedCampaign]);

  /* ----------------------------- Send campaign mail ----------------------------- */
  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCampaign) {
      toast({
        title: "No campaign selected",
        description: "Please select a campaign.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedTemplate) {
      toast({
        title: "No template selected",
        description: "Please select a template.",
        variant: "destructive",
      });
      return;
    }

    if (recipients.length === 0) {
      toast({
        title: "No recipients",
        description: "Please select at least one recipient.",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);
    try {
      const payload = {
        campaignId: Number(selectedCampaign),
        recipients: recipients.map((r) => ({
          email: r.email,
          name: r.username,
        })),
        templateName: selectedTemplate,
        ...(customSubject && { subject: customSubject }),
        ...(customText && { text: customText }),
        id:id
      };

      const response = await fetch(API_ENDPOINTS.sendCampaign, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        toast({
          title: "Campaign sent!",
          description: `Sent to ${recipients.length} recipient(s).`,
        });
        setRecipients([]);
        setSelectedTemplate("");
        setSelectedCampaign("");
        setCustomSubject("");
        setCustomText("");
        if (onCreate) onCreate();
      } else {
        const err = await response.json();
        console.error("Send campaign error:", err);
        throw new Error(err.message || "Failed to send campaign");
      }
    } catch {
      toast({
        title: "Error",
        description: "Something went wrong while sending.",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  /* --------------------------- Recipient selection logic --------------------------- */
  const toggleSelectAll = (checked: boolean) =>
  setRecipients(checked ? filteredUsers : []);


  const toggleUserSelection = (user: User, checked: boolean) =>
    setRecipients((prev) =>
      checked ? [...prev, user] : prev.filter((r) => r.email !== user.email)
    );

  const handleRemoveRecipient = (email: string) =>
    setRecipients((prev) => prev.filter((r) => r.email !== email));

  // Step 1: Filter users by business name first
// 1️⃣ Business Filter
const businessFilteredUsers =
  businessNameFilter === "all"
    ? users
    : users.filter((u) => u.businessname === businessNameFilter);

// 2️⃣ Title Filter (depends on Business)
const titleFilteredUsers =
  emailFilter === "all"
    ? businessFilteredUsers
    : businessFilteredUsers.filter((u) => u.title === emailFilter);

// 3️⃣ Company Filter (depends on Business + Title)
const companyFilteredUsers =
  companyFilter === "all"
    ? titleFilteredUsers
    : titleFilteredUsers.filter((u) => u.company === companyFilter);

// 4️⃣ Country Filter (depends on Company)
const countryFilteredUsers =
  countryFilter === "all"
    ? companyFilteredUsers
    : companyFilteredUsers.filter((u) => u.country === countryFilter);

// 5️⃣ State Filter (depends on Country)
const stateFilteredUsers =
  stateFilter === "all"
    ? countryFilteredUsers
    : countryFilteredUsers.filter((u) => u.state === stateFilter);

// 6️⃣ City Filter (depends on State)
const cityFilteredUsers =
  cityFilter === "all"
    ? stateFilteredUsers
    : stateFilteredUsers.filter((u) => u.city === cityFilter);

// 7️⃣ Lead Status Filter
const leadFilteredUsers =
  leadStatusFilter === "all"
    ? cityFilteredUsers
    : cityFilteredUsers.filter((u) => u.leadstatus === leadStatusFilter);

// 8️⃣ Username Filter (final)
const usernameFilteredUsers =
  usernameFilter === "all"
    ? leadFilteredUsers
    : leadFilteredUsers.filter((u) => u.username === usernameFilter);

// ✅ Final Search Filter (applied after dropdown filters)
const filteredUsers = usernameFilteredUsers.filter((u) => {
  const q = searchText.toLowerCase();
  return (
    u.username?.toLowerCase().includes(q) ||
    u.email?.toLowerCase().includes(q) ||
    u.businessname?.toLowerCase().includes(q) ||
    u.title?.toLowerCase().includes(q) ||
    u.company?.toLowerCase().includes(q) ||
    u.city?.toLowerCase().includes(q) ||
    u.state?.toLowerCase().includes(q) ||
    u.country?.toLowerCase().includes(q) ||
    u.leadstatus?.toLowerCase().includes(q)
  );
});

// ✅ Dynamic option sets for dependent dropdowns
const availableTitles = [
  ...new Set(
    businessFilteredUsers.map((u) => u.title).filter(Boolean)
  ),
];
const availableCompanies = [
  ...new Set(titleFilteredUsers.map((u) => u.company).filter(Boolean)),
];
const availableCountries = [
  ...new Set(companyFilteredUsers.map((u) => u.country).filter(Boolean)),
];
const availableStates = [
  ...new Set(countryFilteredUsers.map((u) => u.state).filter(Boolean)),
];
const availableCities = [
  ...new Set(stateFilteredUsers.map((u) => u.city).filter(Boolean)),
];
const availableLeads = [
  ...new Set(cityFilteredUsers.map((u) => u.leadstatus).filter(Boolean)),
];
const availableUsernames = [
  ...new Set(leadFilteredUsers.map((u) => u.username).filter(Boolean)),
];


const isAllSelected =
  filteredUsers.length > 0 &&
  filteredUsers.every((u) => recipients.some((r) => r.email === u.email));
  const isButtonDisabled =
    isSending || !selectedTemplate || recipients.length === 0;

  /* --------------------------- UI Rendering --------------------------- */
  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        {onCreate && (
          <Button variant="ghost" onClick={onCreate} className="mb-4 gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Campaigns
          </Button>
        )}
        <h1 className="text-3xl font-bold">Send Campaign</h1>
        <p className="text-muted-foreground">
          Select campaign, template, and recipients
        </p>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="w-5 h-5" />
            Compose Campaign
          </CardTitle>
          <CardDescription>
            Choose campaign and template, then send to recipients
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSendCampaign} className="space-y-6">
            {/* Campaign + Template Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Campaign Dropdown */}
              <div className="space-y-2">
                <Label>Select Campaign</Label>

                 <Select
  value={selectedCampaign}
  onValueChange={(value) => {
    setSelectedCampaign(value);
    setCampaignId(Number(value)); // ✅ set campaignId for SSE tracking
  }}
                  required
                >
                  <SelectTrigger id="campaign">
                    <SelectValue placeholder="Choose a campaign" />
                  </SelectTrigger>
                  <SelectContent>
                    {campaigns.map((campaign) => (
                      <SelectItem
                        key={campaign.id}
                        value={campaign.id.toString()}
                      >
                        {campaign.CampaignName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Template Dropdown */}
              <div className="space-y-2">
                <Label>Select Template</Label>
                <Select
                  value={selectedTemplate}
                  onValueChange={setSelectedTemplate}
                  required
                  disabled={!selectedCampaign}
                >
                  <SelectTrigger id="template">
                    <SelectValue
                      placeholder={
                        selectedCampaign
                          ? "Choose a template"
                          : "Select a campaign first"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.length > 0 ? (
                      templates.map((template) => (
                        <SelectItem key={template.id} value={template.name}>
                          {template.name}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-sm text-gray-500">
                        No templates available for this campaign
                      </div>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Recipients Section */}
            <div className="space-y-2">
              <Label>
                <Users className="w-4 h-4 inline mr-2" />
                Recipients
              </Label>

{/* Search Bar */}
<div className="mt-2 mb-3 relative">
  <Input
    placeholder="Search name, email, business, title, company, username, businessname, address, city, state, country, leadstatus..."
    value={searchText}
    onChange={(e) => handleSearch(e.target.value)}
    className="w-full"
  />

 {suggestions.length > 0 && (
  <div className="absolute z-50 w-full bg-white border rounded-md shadow-md max-h-48 overflow-auto">
    {suggestions.map((s, index) => {
      // Function to highlight matching text
      const highlight = (text: string | undefined) => {
        if (!text) return null;
        const regex = new RegExp(`(${searchText})`, "gi");
        return text.split(regex).map((part, i) =>
          regex.test(part) ? (
            <span key={i} className="bg-yellow-200 font-semibold">
              {part}
            </span>
          ) : (
            part
          )
        );
      };

      return (
        <div
          key={index}
          className="p-2 cursor-pointer hover:bg-gray-100 border-b last:border-none"
          onClick={() => {
            // Combine all available details into one string
            const value = [
              // s.username,
              s.email,
              // s.businessname,
              // s.title,
              // s.company,
              // s.address,
              // s.city,
              // s.state,
              // s.country,
              // s.leadstatus
            ]
              .filter(Boolean)
              .join(" — ");

            setSearchText(value);
            setSuggestions([]);

            if (s.businessname) setBusinessNameFilter(s.businessname);
            if (s.title) setEmailFilter(s.title);
            if (s.company) setCompanyFilter(s.company);
          }}
        >
          <div className="font-medium text-sm">{highlight(s.username) || "Unknown"}</div>
          <div className="text-xs text-gray-600">
            {highlight(
              [s.email, s.businessname, s.title, s.company, s.city, s.state, s.country]
                .filter(Boolean)
                .join(" · ")
            )}
          </div>
        </div>
      );
    })}
  </div>
)}

</div>



              {/* ✅ Dropdown Filters */}
              {/* <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3"> */}
           <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
  {/* Business Name */}
  <FilterSelect
    label="Business Name"
    value={businessNameFilter}
    onChange={(val) => {
      setBusinessNameFilter(val);
      setEmailFilter("all");
      setCompanyFilter("all");
      setCountryFilter("all");
      setStateFilter("all");
      setCityFilter("all");
      setLeadStatusFilter("all");
      setUsernameFilter("all");
    }}
    options={[...new Set(users.map((u) => u.businessname).filter(Boolean))]}
  />

  {/* Title */}
  <FilterSelect
    label="Title"
    value={emailFilter}
    disabled={businessNameFilter === "all"}
    onChange={(val) => {
      setEmailFilter(val);
      setCompanyFilter("all");
      setCountryFilter("all");
      setStateFilter("all");
      setCityFilter("all");
      setLeadStatusFilter("all");
      setUsernameFilter("all");
    }}
    options={availableTitles}
  />

  {/* Company */}
  <FilterSelect
    label="Company"
    value={companyFilter}
    disabled={emailFilter === "all" && businessNameFilter === "all"}
    onChange={(val) => {
      setCompanyFilter(val);
      setCountryFilter("all");
      setStateFilter("all");
      setCityFilter("all");
      setLeadStatusFilter("all");
      setUsernameFilter("all");
    }}
    options={availableCompanies}
  />

  {/* Country */}
  <FilterSelect
    label="Country"
    value={countryFilter}
    disabled={companyFilter === "all"}
    onChange={(val) => {
      setCountryFilter(val);
      setStateFilter("all");
      setCityFilter("all");
    }}
    options={availableCountries}
  />

  {/* State */}
  <FilterSelect
    label="State"
    value={stateFilter}
    disabled={countryFilter === "all"}
    onChange={(val) => {
      setStateFilter(val);
      setCityFilter("all");
    }}
    options={availableStates}
  />

  {/* City */}
  <FilterSelect
    label="City"
    value={cityFilter}
    disabled={stateFilter === "all"}
    onChange={setCityFilter}
    options={availableCities}
  />

  {/* Lead Status */}
  <FilterSelect
    label="Lead Status"
    value={leadStatusFilter}
    onChange={(val) => {
      setLeadStatusFilter(val);
      setUsernameFilter("all");
    }}
    options={availableLeads}
  />

  {/* Username */}
  <FilterSelect
    label="Username"
    value={usernameFilter}
    onChange={setUsernameFilter}
    options={availableUsernames}
  />
</div>

</div>
              {/* Clear Filters Button */}
<Button
  type="button"
  variant="outline"
  size="sm"
  onClick={() => {
    setUsernameFilter("all");
    setBusinessNameFilter("all");
    setEmailFilter("all");
    setCompanyFilter("all");
    setCityFilter("all");
    setStateFilter("all");
    setCountryFilter("all");
    setLeadStatusFilter("all");
    setSearchText("");
  }}
>
  Clear Filters
</Button>



              {/* User List */}
              <div className="border rounded-md p-3 max-h-60 overflow-y-auto bg-muted/30 mt-3">
                <div className="flex items-center space-x-2 mb-2 border-b pb-2">
                  <input
                    type="checkbox"
                    id="selectAll"
                    checked={isAllSelected}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                  />
                  <Label htmlFor="selectAll" className="font-semibold text-sm">
                   Select All ({filteredUsers.length})
                  </Label>
                </div>

                {filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => {
                    const isChecked = recipients.some(
                      (r) => r.email === user.email
                    );
                    return (
                      <div
                        key={user.id}
                        className="flex items-center space-x-2 py-1 px-2 hover:bg-muted rounded-md"
                      >
                        <input
                          type="checkbox"
                          id={`user-${user.id}`}
                          checked={isChecked}
                          onChange={(e) =>
                            toggleUserSelection(user, e.target.checked)
                          }
                        />
                        <Label
                          htmlFor={`user-${user.id}`}
                          className="cursor-pointer text-sm"
                        >
                          {user.username} — {user.email} —{" "}
                          {user.businessname || "N/A"}
                        </Label>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No users found.
                  </p>
                )}
              </div>

              {/* {recipients.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {recipients.map((r) => (
                    <Badge key={r.email} variant="secondary" className="gap-1">
                      <span>{r.username}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveRecipient(r.email)}
                        className="ml-2 hover:text-destructive"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )} */}
            {/* </div> */}

            {/* Custom Subject & Message */}
            {/* <div className="space-y-4 pt-4 border-t">
              <Label>Custom Subject (optional)</Label>
              <Input
                placeholder="Override template subject"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
              />

              <Label>Custom Text (optional)</Label>
              <Textarea
                placeholder="Add custom message"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                className="min-h-[100px]"
              />
            </div> */}

            {/* Send Button */}
            <Button type="submit" disabled={isButtonDisabled} className="w-full">
              {isSending
                ? "Sending..."
                : `Send Campaign to ${recipients.length} Recipient${
                    recipients.length !== 1 ? "s" : ""
                  }`}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* <div className="mt-4 bg-gray-100 rounded p-3 max-h-64 overflow-y-auto text-sm">
  {logs.map((log, i) => (
    <div key={i}>
      {log.timestamp
        ? `[${new Date(log.timestamp).toLocaleTimeString()}] `
        : ""}
      {log.message || JSON.stringify(log)}
    </div>
  ))}
</div> */}
    </div>
  );
};

export default SendCampaign;