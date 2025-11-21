import { useState, useEffect, useRef } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { API_ENDPOINTS } from "@/config/api";
import { Plus, Edit, Eye, Trash2, Upload, FileDown } from "lucide-react"; // Added Upload and FileDown icons
import * as XLSX from "xlsx"; // Import for Excel/Template handling
import { count } from "console";
import { endOfDay } from "date-fns";
import { report } from "process";
import { stat } from "fs";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store"; // adjust path if needed


interface Contact {
  id: string;
  businessname: string;
  firstname: string;
  lastname: string;
  username: string;
  title?: string;
  email: string;
  countrycode?: string;
  workphone?: string;
  mobilecountrycode?: string;
  mobile?: string;
  vertical?: string;
  company?: string;
  endclient?: string;
  reportingmanager?: string;
  country?: string;
  state?: string;
  city?: string;
  linkedin?: string;
  source?: string;
  address: string;
  notes?: string;
  outreachdate?: string;
  updatedby?: string;
  leadstatus?: string;
  isactive?: boolean;
}
// Note: When using multi-word keys like "Updated By", you must use quotes.

// Define the structure for saved records in bulk upload (optional, based on your API response)
interface SavedRecord {
  email: string;
  // Add other fields your API returns for successfully saved records
}

const COUNTRY_CODES = [
  { code: "+1", country: "US/Canada" },
  { code: "+7", country: "Russia/Kazakhstan" },
  { code: "+20", country: "Egypt" },
  { code: "+27", country: "South Africa" },
  { code: "+30", country: "Greece" },
  { code: "+31", country: "Netherlands" },
  { code: "+32", country: "Belgium" },
  { code: "+33", country: "France" },
  { code: "+34", country: "Spain" },
  { code: "+36", country: "Hungary" },
  { code: "+39", country: "Italy" },
  { code: "+40", country: "Romania" },
  { code: "+41", country: "Switzerland" },
  { code: "+43", country: "Austria" },
  { code: "+44", country: "UK" },
  { code: "+45", country: "Denmark" },
  { code: "+46", country: "Sweden" },
  { code: "+47", country: "Norway" },
  { code: "+48", country: "Poland" },
  { code: "+49", country: "Germany" },
  { code: "+51", country: "Peru" },
  { code: "+52", country: "Mexico" },
  { code: "+53", country: "Cuba" },
  { code: "+54", country: "Argentina" },
  { code: "+55", country: "Brazil" },
  { code: "+56", country: "Chile" },
  { code: "+57", country: "Colombia" },
  { code: "+58", country: "Venezuela" },
  { code: "+60", country: "Malaysia" },
  { code: "+61", country: "Australia" },
  { code: "+62", country: "Indonesia" },
  { code: "+63", country: "Philippines" },
  { code: "+64", country: "New Zealand" },
  { code: "+65", country: "Singapore" },
  { code: "+66", country: "Thailand" },
  { code: "+81", country: "Japan" },
  { code: "+82", country: "South Korea" },
  { code: "+84", country: "Vietnam" },
  { code: "+86", country: "China" },
  { code: "+90", country: "Turkey" },
  { code: "+91", country: "India" },
  { code: "+92", country: "Pakistan" },
  { code: "+93", country: "Afghanistan" },
  { code: "+94", country: "Sri Lanka" },
  { code: "+95", country: "Myanmar" },
  { code: "+98", country: "Iran" },
  { code: "+211", country: "South Sudan" },
  { code: "+212", country: "Morocco" },
  { code: "+213", country: "Algeria" },
  { code: "+216", country: "Tunisia" },
  { code: "+218", country: "Libya" },
  { code: "+220", country: "Gambia" },
  { code: "+221", country: "Senegal" },
  { code: "+222", country: "Mauritania" },
  { code: "+223", country: "Mali" },
  { code: "+224", country: "Guinea" },
  { code: "+225", country: "Ivory Coast" },
  { code: "+226", country: "Burkina Faso" },
  { code: "+227", country: "Niger" },
  { code: "+228", country: "Togo" },
  { code: "+229", country: "Benin" },
  { code: "+230", country: "Mauritius" },
  { code: "+231", country: "Liberia" },
  { code: "+232", country: "Sierra Leone" },
  { code: "+233", country: "Ghana" },
  { code: "+234", country: "Nigeria" },
  { code: "+235", country: "Chad" },
  { code: "+236", country: "Central African Republic" },
  { code: "+237", country: "Cameroon" },
  { code: "+238", country: "Cape Verde" },
  { code: "+239", country: "Sao Tome and Principe" },
  { code: "+240", country: "Equatorial Guinea" },
  { code: "+241", country: "Gabon" },
  { code: "+242", country: "Congo" },
  { code: "+243", country: "DR Congo" },
  { code: "+244", country: "Angola" },
  { code: "+245", country: "Guinea-Bissau" },
  { code: "+246", country: "Diego Garcia" },
  { code: "+248", country: "Seychelles" },
  { code: "+249", country: "Sudan" },
  { code: "+250", country: "Rwanda" },
  { code: "+251", country: "Ethiopia" },
  { code: "+252", country: "Somalia" },
  { code: "+253", country: "Djibouti" },
  { code: "+254", country: "Kenya" },
  { code: "+255", country: "Tanzania" },
  { code: "+256", country: "Uganda" },
  { code: "+257", country: "Burundi" },
  { code: "+258", country: "Mozambique" },
  { code: "+260", country: "Zambia" },
  { code: "+261", country: "Madagascar" },
  { code: "+262", country: "Reunion" },
  { code: "+263", country: "Zimbabwe" },
  { code: "+264", country: "Namibia" },
  { code: "+265", country: "Malawi" },
  { code: "+266", country: "Lesotho" },
  { code: "+267", country: "Botswana" },
  { code: "+268", country: "Swaziland" },
  { code: "+269", country: "Comoros" },
  { code: "+290", country: "Saint Helena" },
  { code: "+291", country: "Eritrea" },
  { code: "+297", country: "Aruba" },
  { code: "+298", country: "Faroe Islands" },
  { code: "+299", country: "Greenland" },
];

const Contacts = () => {
  const { toast } = useToast();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isBulkUploadDialogOpen, setIsBulkUploadDialogOpen] = useState(false); // ✅ New state for bulk upload dialog

  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [contactToDelete, setContactToDelete] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("all");
  const [selectedDomain, setSelectedDomain] = useState("all");

  const [selectedBusiness, setSelectedBusiness] = useState("all");
  const [selectedSource, setSelectedSource] = useState("all");
  const [selectedCity, setSelectedCity] = useState("all");
const [selectedState, setSelectedState] = useState("all");
const [selectedCountry, setSelectedCountry] = useState("all");


  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // State for Bulk Upload
  const [uploadedFile, setUploadedFile] = useState<File | null>(null); // ✅ New state for file
  const [isUploading, setIsUploading] = useState(false); // ✅ New state for upload status
  const fileInputRef = useRef<HTMLInputElement>(null); // ✅ Ref for hidden file input

  const [selectedContacts, setSelectedContacts] = useState<number[]>([]);

  const [formData, setFormData] = useState({
    businessname: "",
    firstname: "",
    lastname: "",
    username: "",
    title: "",
    email: "",
    countrycode: "+1",
    workphone: "",
    mobilecountrycode: "+1",
    mobile: "",
    vertical: "",
    company: "",
    endclient: "",
    reportingmanager: "",
    country: "",
    state: "",
    city: "",
    linkedin: "",
    source: "",
    address: "",
    notes: "",
    outreachdate: "",
    updatedby: "",
    leadstatus: "",
    isactive: true,
  });

  const clearFilters = () => {
    setSelectedBusiness("all");
    setSelectedDomain("all");
    setSelectedCompany("all");
    setSelectedSource("all");
    setSearchTerm("");
  };

  // Add these after your existing state declarations
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number | string>(10);

  const [sortOption, setSortOption] = useState("businessname_asc");
  const username = useSelector((state: RootState) => state.mail.username);
console.log(username,'username')

  console.log(contacts,"contacts")

  // Sort options configuration
  const SORT_OPTIONS = [
    { value: "businessname_asc", label: "Business Name (A-Z)" },
    { value: "businessname_desc", label: "Business Name (Z-A)" },
    { value: "username_asc", label: "Username (A-Z)" },
    { value: "username_desc", label: "Username (Z-A)" },
    { value: "email_asc", label: "Email (A-Z)" },
    { value: "email_desc", label: "Email (Z-A)" },
    { value: "company_asc", label: "Company (A-Z)" },
    { value: "company_desc", label: "Company (Z-A)" },
    { value: "title_asc", label: "Title (A-Z)" },
    { value: "title_desc", label: "Title (Z-A)" },
    { value: "source_asc", label: "Source (A-Z)" },
    { value: "source_desc", label: "Source (Z-A)" },
    { value: "leadstatus_asc", label: "Lead Status (A-Z)" },
    { value: "leadstatus_desc", label: "Lead Status (Z-A)" },
    { value: "createdAt_desc", label: "Date Created (Newest)" },
    { value: "createdAt_asc", label: "Date Created (Oldest)" },
  ];

  const filteredContacts = contacts
  .filter((contact) => {
    const lowerSearch = searchTerm.toLowerCase();

    const matchesSearch =
      contact.username?.toLowerCase().includes(lowerSearch) ||
      contact.email?.toLowerCase().includes(lowerSearch) ||
      contact.mobile?.toLowerCase().includes(lowerSearch) ||
      contact.workphone?.toLowerCase().includes(lowerSearch) ||
      contact.company?.toLowerCase().includes(lowerSearch) ||
      contact.title?.toLowerCase().includes(lowerSearch) ||
      contact.source?.toLowerCase().includes(lowerSearch) ||
      contact.city?.toLowerCase().includes(lowerSearch) ||
      contact.state?.toLowerCase().includes(lowerSearch) ||
      contact.country?.toLowerCase().includes(lowerSearch);

    const matchesCompany =
      selectedCompany === "all" || contact.company === selectedCompany;
    const matchesDomain =
      selectedDomain === "all" || contact.title === selectedDomain;
    const matchesBusiness =
      selectedBusiness === "all" || contact.businessname === selectedBusiness;
    const matchesSource =
      selectedSource === "all" || contact.source === selectedSource;
    const matchesCity =
      selectedCity === "all" || contact.city === selectedCity;
    const matchesState =
      selectedState === "all" || contact.state === selectedState;
    const matchesCountry =
      selectedCountry === "all" || contact.country === selectedCountry;

    return (
      matchesSearch &&
      matchesCompany &&
      matchesDomain &&
      matchesBusiness &&
      matchesSource &&
      matchesCity &&
      matchesState &&
      matchesCountry
    );
  })
    .sort((a, b) => {
      const [field, direction] = sortOption.split("_");
      const modifier = direction === "desc" ? -1 : 1;

      switch (field) {
        case "businessname":
          return (
            modifier *
            (a.businessname?.localeCompare(b.businessname || "") || 0)
          );
        case "username":
          return modifier * (a.username?.localeCompare(b.username || "") || 0);
        case "email":
          return modifier * (a.email?.localeCompare(b.email || "") || 0);
        case "company":
          return modifier * (a.company?.localeCompare(b.company || "") || 0);
        case "title":
          return modifier * (a.title?.localeCompare(b.title || "") || 0);
        case "source":
          return modifier * (a.source?.localeCompare(b.source || "") || 0);
        case "leadstatus":
          return (
            modifier * (a.leadstatus || "").localeCompare(b.leadstatus || "")
          );
        case "createdAt":
          // If you have a createdAt field, use it. Otherwise, use id as fallback
          return modifier * (a.id || "").localeCompare(b.id || "");
        default:
          return 0;
      }
    });

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.listContacts);
      if (!response.ok) throw new Error("Failed to fetch contacts");
      const data = await response.json();
      setContacts(data.data || data);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch contacts",
      });
    }
  };

  // Handle checkbox toggle
  const handleCheckboxChange = (id: number | string) => {
    const numericId = Number(id); // convert string to number
    setSelectedContacts((prev) =>
      prev.includes(numericId)
        ? prev.filter((c) => c !== numericId)
        : [...prev, numericId]
    );
  };

  // Handle "Select All"
  const handleSelectAll = () => {
    if (selectedContacts.length === contacts.length) {
      setSelectedContacts([]);
    } else {
      setSelectedContacts(contacts.map((c) => Number(c.id)));
    }
  };

  // ✅ Cascading Filter Lists
  const businessFilteredTitles =
    selectedBusiness !== "all"
      ? Array.from(
          new Set(
            contacts
              .filter((c) => c.businessname === selectedBusiness)
              .map((c) => c.title)
          )
        )
      : Array.from(new Set(contacts.map((c) => c.title)));

  const titleFilteredCompanies =
    selectedDomain !== "all"
      ? Array.from(
          new Set(
            contacts
              .filter(
                (c) =>
                  (selectedBusiness === "all" ||
                    c.businessname === selectedBusiness) &&
                  c.title === selectedDomain
              )
              .map((c) => c.company)
          )
        )
      : Array.from(
          new Set(
            contacts
              .filter(
                (c) =>
                  selectedBusiness === "all" ||
                  c.businessname === selectedBusiness
              )
              .map((c) => c.company)
          )
        );

  const companyFilteredSources =
    selectedCompany !== "all"
      ? Array.from(
          new Set(
            contacts
              .filter(
                (c) =>
                  (selectedBusiness === "all" ||
                    c.businessname === selectedBusiness) &&
                  (selectedDomain === "all" || c.title === selectedDomain) &&
                  c.company === selectedCompany
              )
              .map((c) => c.source)
          )
        )
      : Array.from(
          new Set(
            contacts
              .filter(
                (c) =>
                  (selectedBusiness === "all" ||
                    c.businessname === selectedBusiness) &&
                  (selectedDomain === "all" || c.title === selectedDomain)
              )
              .map((c) => c.source)
          )
        );

  const REQUIRED_FIELDS = [
    "businessname",
    "firstname",
    "title",
    "email",
    // "workphone",
    // "mobile",
    "vertical",
    "company",
    // "country",
    "source",
  ];

  const handleAddContact = async () => {
    // ✅ Validate required fields
    const missingFields = REQUIRED_FIELDS.filter(
      (field) => !formData[field as keyof typeof formData]?.toString().trim()
    );

    if (missingFields.length > 0) {
      toast({
        variant: "destructive",
        title: "Missing Required Fields",
        description: `Please fill in all required fields: ${missingFields
          .map((f) => f.charAt(0).toUpperCase() + f.slice(1))
          .join(", ")}`,
      });
      return;
    }

    // ✅ Remove empty fields before sending
   const currentDate = formData.businessname

const cleanedData = Object.fromEntries(
  Object.entries({
    ...formData,
   updatedby: username || "Unknown User", // ✅ Add current date here
  }).filter(([_, value]) => {
    if (typeof value === "string") return value.trim() !== "";
    return value !== null && value !== undefined;
  })
);


    try {
      const response = await fetch(API_ENDPOINTS.createContact, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cleanedData),
      });

      if (!response.ok) {
        const responseData = await response.json(); // Parse the JSON response
        toast({
          variant: "destructive",
          title: "Error",
          description: responseData.message || "An unexpected error occurred", // Fallback message
        });
      } else {
        toast({
          title: "Success",
          description: "Contact created successfully",
        });
      }

      setIsAddDialogOpen(false);
      resetForm();
      fetchContacts();
    } catch (error) {
      console.log(error, "hihihihicre");
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create contact",
      });
    }
  };

  const handleEditClick = (contact: Contact) => {
    setSelectedContact(contact);
    setFormData({
      businessname: contact.businessname,
      firstname: contact.firstname,
      lastname: contact.lastname,
      username: contact.username,
      title: contact.title || "",
      email: contact.email,
      countrycode: contact.countrycode || "+1",
      workphone: contact.workphone || "",
      mobilecountrycode: contact.mobilecountrycode || "+1",
      mobile: contact.mobile || "",
      vertical: contact.vertical || "",
      company: contact.company || "",
      endclient: contact.endclient || "",
      reportingmanager: contact.reportingmanager || "",
      country: contact.country || "",
      state: contact.state || "",
      city: contact.city || "",
      linkedin: contact.linkedin || "",
      source: contact.source || "",
      address: contact.address,
      notes: contact.notes || "",
      outreachdate: contact.outreachdate || "",
      updatedby: contact.updatedby || "",
      leadstatus: contact.leadstatus || "",
      isactive: contact.isactive ?? true,
    });
    setIsEditDialogOpen(true);
  };

  const validateForm = () => {
    for (const field of REQUIRED_FIELDS) {
      const value = formData[field as keyof typeof formData];
      if (!value || value.toString().trim() === "") {
        toast({
          variant: "destructive",
          title: "Missing Required Field",
          description: `Please fill out the ${field} field.`,
        });
        return false;
      }
    }
    return true;
  };

const handleUpdateContact = async () => {
  if (!selectedContact || !validateForm()) return;

  try {
    // ✅ Automatically set `updatedby` to the existing business name
    const updatedData = {
      ...formData,
    updatedby: username || "Unknown User",

    };

    const response = await fetch(
      API_ENDPOINTS.updateContact(selectedContact.id),
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData),
      }
    );

    if (!response.ok) {
      const responseData = await response.json();
      toast({
        variant: "destructive",
        title: "Error",
        description:
          responseData.message || "An unexpected error occurred",
      });
    } else {
      toast({
        title: "Success",
        description: "Contact updated successfully",
      });
    }

    setIsEditDialogOpen(false);
    setIsViewDialogOpen(false);
    setSelectedContact(null);
    resetForm();
    fetchContacts();
  } catch (error) {
    console.error("Update Error:", error);
    toast({
      variant: "destructive",
      title: "Error",
      description: "Failed to update contact",
    });
  }
};



  const handleViewClick = (contact: Contact) => {
    setSelectedContact(contact);
    setFormData({
      businessname: contact.businessname,
      firstname: contact.firstname,
      lastname: contact.lastname,
      username: contact.username,
      title: contact.title || "",
      email: contact.email,
      countrycode: contact.countrycode || "+1",
      workphone: contact.workphone || "",
      mobilecountrycode: contact.mobilecountrycode || "+1",
      mobile: contact.mobile || "",
      vertical: contact.vertical || "",
      company: contact.company || "",
      endclient: contact.endclient || "",
      reportingmanager: contact.reportingmanager || "",
      country: contact.country || "",
      state: contact.state || "",
      city: contact.city || "",
      linkedin: contact.linkedin || "",
      source: contact.source || "",
      address: contact.address,
      notes: contact.notes || "",
      outreachdate: contact.outreachdate || "",
      updatedby: contact.updatedby || "",
      leadstatus: contact.leadstatus || "",
      isactive: contact.isactive ?? true,
    });
    setIsViewDialogOpen(true);
  };

  const handleDeleteClick = (contactId: string) => {
    setContactToDelete(contactId);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteContact = async () => {
    if (!contactToDelete) return;

    try {
      const response = await fetch(
        API_ENDPOINTS.deleteContact(contactToDelete),
        {
          method: "DELETE",
        }
      );

      if (!response.ok) throw new Error("Failed to delete contact");

      toast({
        title: "Success",
        description: "Contact deleted successfully",
      });

      setIsDeleteDialogOpen(false);
      setContactToDelete(null);
      fetchContacts();
      setIsViewDialogOpen(false);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete contact",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      businessname: "",
      firstname: "",
      lastname: "",
      username: "",
      title: "",
      email: "",
      countrycode: "+1",
      workphone: "",
      mobilecountrycode: "+1",
      mobile: "",
      vertical: "",
      company: "",
      endclient: "",
      reportingmanager: "",
      country: "",
      state: "",
      city: "",
      linkedin: "",
      source: "",
      address: "",
      notes: "",
      outreachdate: "",
      updatedby: "",
      leadstatus: "",
      isactive: true,
    });
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  // 1. Download Template
  const handleDownloadTemplate = () => {
    const headers = [
      [
        "businessname",
        "firstname",
        "lastname",
        "username",
        "title",
        "email",
        "countrycode",
        "workphone",
        "mobilecountrycode",
        "mobile",
        "vertical",
        "company",
        "endclient",
        "reportingmanager",
        "country",
        "state",
        "city",
        "linkedin",
        "source",
        "address",
        "notes",
        "leadstatus",
        "isactive",
      ],
    ];
    // Create worksheet and workbook (using XLSX from the reference code)
    const worksheet = XLSX.utils.aoa_to_sheet(headers);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "ContactsTemplate");
    XLSX.writeFile(workbook, "EmailContactsTemplate.xlsx");
    toast({
      title: "Template Downloaded",
      description:
        "Please fill the template and upload to add contacts in bulk.",
    });
  };

  // 2. Choose File Handler
  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      // Optional: Show a toast notification that a file has been selected
      toast({
        title: "File Selected",
        description: `Selected file: ${file.name}`,
      });
    }
    // Clear the input value so the same file can be selected again
    if (e.target.value) e.target.value = "";
  };

  // 3. Upload File Handler
  const handleBulkUpload = async () => {
    if (!uploadedFile) {
      toast({
        title: "No file selected",
        description: "Please choose a file before uploading.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append("file", uploadedFile);

    console.log("📦 Uploading file:", uploadedFile.name);

    try {
      setIsUploading(true);

  formData.append("updatedby", username ? username : "bulk-upload");
console.log("📤 Sending updatedby:", username ? username : "bulk-upload");



    const response = await fetch(API_ENDPOINTS.bulkupload, {
      method: "POST",
      body: formData,
    });

      const result = await response.json();
      console.log("📥 Bulk Upload Response:", result);

      if (!response.ok) {
        throw new Error(result.message || "Bulk upload failed on the server.");
      }

      // ✅ Helper function to export failed rows
      const exportFailedRows = () => {
        const headers = Object.keys(result.failedRows[0].data);
        const csvRows = [
          ["Row Number", "Reason", ...headers].join(","),
          ...result.failedRows.map((row: any) =>
            [
              row.rowNumber,
              `"${row.reason}"`,
              ...headers.map((h) => `"${row.data[h] ?? ""}"`),
            ].join(",")
          ),
        ];

        const csvContent = csvRows.join("\n");
        const blob = new Blob([csvContent], {
          type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", "failed_rows.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      };

      // ✅ Backend new structure: failedCount, failedRows, totalProcessed
      if (result.failedCount > 0) {
        toast({
          title: `⚠️ ${result.failedCount} Rows Failed`,
          description: (
            <div style={{ maxHeight: "200px", overflowY: "auto" }}>
              <p>Total Rows Processed: {result.totalProcessed}</p>
              <pre
                style={{
                  background: "#f1f1f1",
                  padding: "8px",
                  borderRadius: "6px",
                  marginTop: "4px",
                  whiteSpace: "pre-wrap",
                  fontSize: "13px",
                  color: "#333",
                }}
              >
                {result.failedRows
                  .map((row: any) => `Row ${row.rowNumber}: ${row.reason}`)
                  .join("\n")}
              </pre>

              {/* Export Button */}
              <button
                onClick={exportFailedRows}
                style={{
                  marginTop: "10px",
                  background: "#2563eb",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  padding: "6px 12px",
                  cursor: "pointer",
                }}
              >
                ⬇️ Export Failed Rows (CSV)
              </button>
            </div>
          ),
          duration: 15000,
        });
      } else {
        toast({
          title: "✅ Upload Successful",
          description: `All ${result.totalProcessed} contact(s) uploaded successfully.`,
        });
      }

      // Reset state
      setUploadedFile(null);
      setIsBulkUploadDialogOpen(false);
      fetchContacts();
    } catch (error) {
      console.error("Bulk Upload Error:", error);
      toast({
        title: "❌ Upload Failed",
        description:
          error instanceof Error
            ? error.message
            : "Something went wrong while uploading.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Handle bulk delete
  const deleteSelectedContacts = async () => {
    if (selectedContacts.length === 0) return;

    try {
      await fetch(API_ENDPOINTS.deleteContacts, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ids: selectedContacts }), // send IDs as body
      });

      // Refresh contacts after deletion
      fetchContacts();

      // Clear selected contacts
      setSelectedContacts([]);

      // Show toast
    toast({
        title: "Success",
        description: "Contact deleted successfully",
      });
    setShowToast(true);
    } catch (err) {
      console.error("Error deleting contacts:", err);
    }
  };

  // --- 💻 Render Section ---

  // Add this after your filteredContacts calculation
  // Pagination logic
  const totalContacts = filteredContacts.length;
  const totalPages =
    itemsPerPage === "All"
      ? 1
      : Math.ceil(totalContacts / Number(itemsPerPage));
  const startIndex =
    itemsPerPage === "All" ? 0 : (currentPage - 1) * Number(itemsPerPage);
  const endIndex =
    itemsPerPage === "All" ? totalContacts : startIndex + Number(itemsPerPage);

  const currentContacts =
    itemsPerPage === "All"
      ? filteredContacts
      : filteredContacts.slice(startIndex, endIndex);

  const handleItemsPerPageChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const value = e.target.value === "All" ? "All" : Number(e.target.value);
    setItemsPerPage(value);
    setCurrentPage(1); // reset to first page when changed
  };

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    selectedBusiness,
    selectedDomain,
    selectedCompany,
    selectedSource,
  ]);

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-black">Contacts</h1>
          <p className="text-3xl font-bold text-black px-2 ">
            {/* Showing {startIndex + 1}-{Math.min(endIndex, filteredContacts.length)} of{" "} */}
            ({filteredContacts.length}){/* contacts */}
          </p>
        </div>

        <div className="flex gap-3">
          {/* ✅ Bulk Upload Button */}
          <Button
            onClick={() => {
              setIsBulkUploadDialogOpen(true);
              setUploadedFile(null); // Reset file state when opening the dialog
            }}
            variant="outline"
          >
            <Upload className="mr-2 h-4 w-4" />
            Bulk Upload
          </Button>
          {/* Add Contact Button */}
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Contact
          </Button>
        </div>
      </div>

      {/* 🔍 Search and Filters (existing code) */}
    {/* 🔍 Search and Filters Section */}
<div className="flex flex-wrap gap-3 mb-4 items-center">
  {/* Search Bar */}
  <div className="relative w-64">
    <Input
      type="text"
      placeholder="Search contacts..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
      className="pl-8"
    />
    <span className="absolute left-2 top-2.5 text-gray-400">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={1.5}
        stroke="currentColor"
        className="w-4 h-4"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z"
        />
      </svg>
    </span>
  </div>

  {/* Business Filter */}
  <Select
    value={selectedBusiness}
    onValueChange={(v) => {
      setSelectedBusiness(v);
      setSelectedDomain("all");
      setSelectedCompany("all");
      setSelectedSource("all");
    }}
  >
    <SelectTrigger className="w-48">
      <SelectValue placeholder="All Business Names" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">All Business Names</SelectItem>
      {Array.from(new Set(contacts.map((c) => c.businessname))).map(
        (b) =>
          b && (
            <SelectItem key={b} value={b}>
              {b}
            </SelectItem>
          )
      )}
    </SelectContent>
  </Select>

  {/* Title Filter */}
  <Select
    value={selectedDomain}
    onValueChange={(v) => {
      setSelectedDomain(v);
      setSelectedCompany("all");
      setSelectedSource("all");
    }}
  >
    <SelectTrigger className="w-48">
      <SelectValue placeholder="All Titles" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">All Titles</SelectItem>
      {businessFilteredTitles.map(
        (t) =>
          t && (
            <SelectItem key={t} value={t}>
              {t}
            </SelectItem>
          )
      )}
    </SelectContent>
  </Select>

  {/* Company Filter */}
  <Select
    value={selectedCompany}
    onValueChange={(v) => {
      setSelectedCompany(v);
      setSelectedSource("all");
    }}
  >
    <SelectTrigger className="w-48">
      <SelectValue placeholder="All Companies" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">All Companies</SelectItem>
      {titleFilteredCompanies.map(
        (c) =>
          c && (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          )
      )}
    </SelectContent>
  </Select>

  {/* Source Filter */}
  <Select value={selectedSource} onValueChange={setSelectedSource}>
    <SelectTrigger className="w-48">
      <SelectValue placeholder="All Sources" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">All Sources</SelectItem>
      {companyFilteredSources.map(
        (s) =>
          s && (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          )
      )}
    </SelectContent>
  </Select>

  {/* ✅ NEW: City Filter */}
  <Select
    value={selectedCity}
    onValueChange={(v) => setSelectedCity(v)}
  >
    <SelectTrigger className="w-40">
      <SelectValue placeholder="All Cities" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">All Cities</SelectItem>
      {Array.from(new Set(contacts.map((c) => c.city))).map(
        (city) =>
          city && (
            <SelectItem key={city} value={city}>
              {city}
            </SelectItem>
          )
      )}
    </SelectContent>
  </Select>

  {/* ✅ NEW: State Filter */}
  <Select
    value={selectedState}
    onValueChange={(v) => setSelectedState(v)}
  >
    <SelectTrigger className="w-40">
      <SelectValue placeholder="All States" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">All States</SelectItem>
      {Array.from(new Set(contacts.map((c) => c.state))).map(
        (state) =>
          state && (
            <SelectItem key={state} value={state}>
              {state}
            </SelectItem>
          )
      )}
    </SelectContent>
  </Select>

  {/* ✅ NEW: Country Filter */}
  <Select
    value={selectedCountry}
    onValueChange={(v) => setSelectedCountry(v)}
  >
    <SelectTrigger className="w-40">
      <SelectValue placeholder="All Countries" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">All Countries</SelectItem>
      {Array.from(new Set(contacts.map((c) => c.country))).map(
        (country) =>
          country && (
            <SelectItem key={country} value={country}>
              {country}
            </SelectItem>
          )
      )}
    </SelectContent>
  </Select>

  {/* Sort Filter */}
  <Select value={sortOption} onValueChange={setSortOption}>
    <SelectTrigger className="w-48">
      <SelectValue placeholder="Sort by" />
    </SelectTrigger>
    <SelectContent>
      {SORT_OPTIONS.map((option) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>

  {/* Buttons */}
  <Button variant="outline" onClick={clearFilters}>
    Clear Filters
  </Button>

  <Button
    onClick={deleteSelectedContacts}
    disabled={selectedContacts.length === 0}
  >
    Delete Selected
  </Button>

  <Button onClick={handleSelectAll}>
    {selectedContacts.length === contacts.length
      ? "Deselect All"
      : "Select All"}
  </Button>
</div>


      <div className="border rounded-lg">
        {/* ... (existing table code) ... */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>.</TableHead>
              <TableHead>Business</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Tittle</TableHead>
              {/* <TableHead>Address</TableHead> */}
              <TableHead>linkedin</TableHead>
              <TableHead>Source</TableHead>
               <TableHead>City</TableHead>
              <TableHead>State</TableHead>
              <TableHead>Country</TableHead>
              {/* <TableHead>Active</TableHead>
              <TableHead>Lead Status</TableHead> */}
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentContacts.map((contact) => (
              <TableRow key={contact.id}>
                <TableCell>
                  <input
                    type="checkbox"
                    checked={selectedContacts.includes(Number(contact.id))}
                    onChange={() => handleCheckboxChange(contact.id)}
                  />
                </TableCell>
                <TableCell>{contact.businessname}</TableCell>
                <TableCell>{contact.username}</TableCell>
                <TableCell>{contact.email}</TableCell>
               <TableCell>
  {contact.countrycode && contact.mobile
    ? `${contact.countrycode} ${contact.mobile}`
    : contact.countrycode || contact.mobile || ""}
</TableCell>
                <TableCell>{contact.company}</TableCell>
                <TableCell>{contact.title}</TableCell>
                {/* <TableCell>{contact.address}</TableCell> */}
                <TableCell>
                  {contact.linkedin && (
                    <a
                      href={contact.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      View Profile
                    </a>
                  )}
                </TableCell>
                <TableCell>{contact.source || "-"}</TableCell>

                  <TableCell>{contact.city}</TableCell>
                <TableCell>{contact.state}</TableCell>
                <TableCell>{contact.country}</TableCell>

                {/* ✅ Active Column */}
                {/* <TableCell className="text-center">
                  {contact.isactive ? (
                    <span className="text-green-600 font-bold">✔</span>
                  ) : (
                    <span className="text-red-500 font-bold">✖</span>
                  )}
                </TableCell> */}

                {/* <TableCell>{contact.leadstatus ?? "-"}</TableCell> */}
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleViewClick(contact)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between mt-4">
        {/* Rows per page selector */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Rows per page:</span>
          <select
            className="border rounded px-2 py-1 text-sm"
            value={itemsPerPage}
            onChange={handleItemsPerPageChange}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={125}>125</option>
            <option value="All">All</option>
          </select>
        </div>

        {/* Page summary */}
        <div className="text-sm text-muted-foreground">
          Showing {startIndex + 1}-{Math.min(endIndex, totalContacts)} of{" "}
          {totalContacts} contacts
        </div>

        {/* Pagination controls */}
        {itemsPerPage !== "All" && (
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>

            <span className="text-sm">
              Page {currentPage} of {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {/* --- ⬆️ Bulk Upload Dialog (New Component) --- */}
      <Dialog
        open={isBulkUploadDialogOpen}
        onOpenChange={setIsBulkUploadDialogOpen}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Bulk Upload Contacts</DialogTitle>
            <DialogDescription>
              Upload a spreadsheet (CSV/XLSX) to add multiple contacts at once.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Template</Label>
              <Button
                onClick={handleDownloadTemplate}
                variant="outline"
                className="w-full"
              >
                <FileDown className="mr-2 h-4 w-4" />
                Download Template
              </Button>
              <p className="text-sm text-muted-foreground">
                Download the template to ensure correct column headers.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="file-upload">Choose File</Label>
              <Button
                onClick={handleFileClick}
                variant="outline"
                className="w-full"
              >
                <Upload className="mr-2 h-4 w-4" />
                {uploadedFile
                  ? `Change File: ${uploadedFile.name}`
                  : "Select File (CSV or XLSX)"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsBulkUploadDialogOpen(false);
                setUploadedFile(null);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleBulkUpload}
              disabled={!uploadedFile || isUploading}
            >
              {isUploading ? "Uploading..." : "Upload Contacts"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* --- End Bulk Upload Dialog --- */}

      {/* ... (existing Add, Edit, View, Delete Dialogs) ... */}
      {/* ✅ Add Contact Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Contact</DialogTitle>
            <DialogDescription>
              Enter the contact details below
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 py-4">
            {/* Business & Name */}
            <div className="space-y-2">
              <Label htmlFor="businessname">
                Business Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="businessname"
                name="businessname"
                value={formData.businessname}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="firstname">
                First Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="firstname"
                name="firstname"
                value={formData.firstname}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastname">Last Name</Label>
              <Input
                id="lastname"
                name="lastname"
                value={formData.lastname}
                onChange={handleInputChange}
              />
            </div>

            {/* Username & Email */}
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">
                Email <span className="text-red-500">*</span>
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
              />
            </div>

            {/* ✅ Country Code + Work Phone */}
            <div className="space-y-2">
              <Label htmlFor="countrycode">
                Country Code
                {/* <span className="text-red-500">*</span> */}
              </Label>
              <select
                id="countrycode"
                name="countrycode"
                value={formData.countrycode}
                onChange={handleInputChange}
                className="border rounded-md p-2 w-full"
              >
                {COUNTRY_CODES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code} ({item.country})
                  </option>
                ))}
              </select>
            </div>

            {/* Contact Numbers */}
            <div className="space-y-2">
              <Label htmlFor="workphone">
                Work Phone
                {/* <span className="text-red-500">*</span> */}
              </Label>
              <Input
                id="workphone"
                name="workphone"
                value={formData.workphone}
                onChange={handleInputChange}
              />
            </div>

            {/* Mobile Country Code ✅ FIXED FIELD NAME */}
            <div className="space-y-2">
              <Label htmlFor="mobilecountrycode">Mobile Country Code</Label>
              <select
                id="mobilecountrycode"
                name="mobilecountrycode" // ✅ Corrected name
                value={formData.mobilecountrycode}
                onChange={handleInputChange}
                className="border rounded-md p-2 w-full"
              >
                {COUNTRY_CODES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code} ({item.country})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="mobile">
                Mobile
                {/* <span className="text-red-500">*</span> */}
              </Label>
              <Input
                id="mobile"
                name="mobile"
                value={formData.mobile}
                onChange={handleInputChange}
              />
            </div>

            {/* Job Info */}
            <div className="space-y-2">
              <Label htmlFor="title">
                Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="vertical">
                Vertical <span className="text-red-500">*</span>
              </Label>
              <Input
                id="vertical"
                name="vertical"
                value={formData.vertical}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="company">
                Company <span className="text-red-500">*</span>
              </Label>
              <Input
                id="company"
                name="company"
                value={formData.company}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="endclient">End Client</Label>
              <Input
                id="endclient"
                name="endclient"
                value={formData.endclient}
                onChange={handleInputChange}
              />
            </div>

            {/* Management Info */}
            <div className="space-y-2">
              <Label htmlFor="reportingmanager">Reporting Manager</Label>
              <Input
                id="reportingmanager"
                name="reportingmanager"
                value={formData.reportingmanager}
                onChange={handleInputChange}
              />
            </div>

            {/* Location Info */}
            <div className="space-y-2">
              <Label htmlFor="country">
                Country <span className="text-red-500">*</span>
              </Label>
              <Input
                id="country"
                name="country"
                value={formData.country}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                name="state"
                value={formData.state}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
              />
            </div>

            {/* Links & Source */}
            <div className="space-y-2 col-span-3">
              <Label htmlFor="linkedin">linkedin</Label>
              <Input
                id="linkedin"
                name="linkedin"
                value={formData.linkedin}
                onChange={handleInputChange}
                placeholder="https://linkedin.com/in/..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="source">
                Source <span className="text-red-500">*</span>
              </Label>
              <Input
                id="source"
                name="source"
                value={formData.source}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
              />
            </div>

            {/* Notes */}
            <div className="space-y-2 col-span-3">
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
              />
            </div>

            {/* Outreach & Status */}
            {/* <div className="space-y-2">
              <Label htmlFor="outreachdate">Outreach Date</Label>
              <Input
                id="outreachdate"
                name="outreachdate"
                type="date"
                value={formData.outreachdate}
                onChange={handleInputChange}
              />
            </div> */}

            <div className="space-y-2">
              <Label htmlFor="updatedby">Last Updated</Label>
<Input
  id="updatedby"
  name="updatedby"
 value={formData.updatedby || username || "Not updated yet"}

  readOnly
  className="bg-gray-100 cursor-not-allowed"
/>

            </div>

            <div className="space-y-2">
              <Label htmlFor="leadstatus">Lead Status</Label>
              <Input
                id="leadstatus"
                name="leadstatus"
                value={formData.leadstatus}
                onChange={handleInputChange}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsAddDialogOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleAddContact}>Add Contact</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ✅ Edit Contact Dialog */}

      {/* ✅ Edit Contact Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Contact</DialogTitle>
            <DialogDescription>
              Update the contact details below
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 py-4">
            {/* Business & Name */}
            <div className="space-y-2">
              <Label htmlFor="businessname">
                Business Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="businessname"
                name="businessname"
                value={formData.businessname}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="firstname">
                First Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="firstname"
                name="firstname"
                value={formData.firstname}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastname">Last Name</Label>
              <Input
                id="lastname"
                name="lastname"
                value={formData.lastname}
                onChange={handleInputChange}
              />
            </div>

            {/* Username & Email */}
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">
                Email <span className="text-red-500">*</span>
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="countrycode">
                Country Code <span className="text-red-500">*</span>
              </Label>
              <select
                id="countrycode"
                name="countrycode"
                value={formData.countrycode}
                onChange={handleInputChange}
                className="border rounded-md p-2 w-full"
              >
                {COUNTRY_CODES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code} ({item.country})
                  </option>
                ))}
              </select>
            </div>

            {/* Contact Numbers */}
            <div className="space-y-2">
              <Label htmlFor="workphone">
                Work Phone <span className="text-red-500">*</span>
              </Label>
              <Input
                id="workphone"
                name="workphone"
                value={formData.workphone}
                onChange={handleInputChange}
              />
            </div>

            {/* Mobile Country Code ✅ FIXED FIELD NAME */}
            <div className="space-y-2">
              <Label htmlFor="mobilecountrycode">
                Mobile Country Code <span className="text-red-500">*</span>
              </Label>
              <select
                id="mobilecountrycode"
                name="mobilecountrycode" // ✅ Corrected name
                value={formData.mobilecountrycode}
                onChange={handleInputChange}
                className="border rounded-md p-2 w-full"
              >
                {COUNTRY_CODES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code} ({item.country})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="mobile">
                Mobile <span className="text-red-500">*</span>
              </Label>
              <Input
                id="mobile"
                name="mobile"
                value={formData.mobile}
                onChange={handleInputChange}
              />
            </div>

            {/* Job Info */}
            <div className="space-y-2">
              <Label htmlFor="title">
                Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="vertical">
                Vertical <span className="text-red-500">*</span>
              </Label>
              <Input
                id="vertical"
                name="vertical"
                value={formData.vertical}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="company">
                Company <span className="text-red-500">*</span>
              </Label>
              <Input
                id="company"
                name="company"
                value={formData.company}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="endclient">End Client</Label>
              <Input
                id="endclient"
                name="endclient"
                value={formData.endclient}
                onChange={handleInputChange}
              />
            </div>

            {/* Management Info */}
            <div className="space-y-2">
              <Label htmlFor="reportingmanager">Reporting Manager</Label>
              <Input
                id="reportingmanager"
                name="reportingmanager"
                value={formData.reportingmanager}
                onChange={handleInputChange}
              />
            </div>

            {/* Location Info */}
            <div className="space-y-2">
              <Label htmlFor="country">
                Country <span className="text-red-500">*</span>
              </Label>
              <Input
                id="country"
                name="country"
                value={formData.country}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                name="state"
                value={formData.state}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
              />
            </div>

            {/* Links & Source */}
            <div className="space-y-2 col-span-3">
              <Label htmlFor="linkedin">linkedin</Label>
              <Input
                id="linkedin"
                name="linkedin"
                value={formData.linkedin}
                onChange={handleInputChange}
                placeholder="https://linkedin.com/in/..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="source">
                Source <span className="text-red-500">*</span>
              </Label>
              <Input
                id="source"
                name="source"
                value={formData.source}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
              />
            </div>

            {/* Notes */}
            <div className="space-y-2 col-span-3">
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
              />
            </div>

            {/* Outreach & Status */}
            <div className="space-y-2">
              <Label htmlFor="outreachdate">Outreach Date</Label>
              <Input
                id="outreachdate"
                name="outreachdate"
                type="date"
                value={formData.outreachdate}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="updatedby">Updated By</Label>
              <Input
                id="updatedby"
                name="updatedby"
                value={formData.businessname}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="leadstatus">Lead Status</Label>
              <Input
                id="leadstatus"
                name="leadstatus"
                value={formData.leadstatus}
                onChange={handleInputChange}
              />
            </div>

            {/* ✅ Active Status Toggle */}
            <div className="space-y-2 flex flex-col">
              <Label
                htmlFor="isactive"
                className="flex items-center justify-between"
              >
                Active Status
              </Label>

              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, isactive: !prev.isactive }))
                }
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                  formData.isactive ? "bg-green-500" : "bg-gray-400"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                    formData.isactive ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsEditDialogOpen(false);
                setSelectedContact(null);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleUpdateContact}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ... (rest of the code) ... */}
      {/* ✅ View Contact Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Contact Details</DialogTitle>
            <DialogDescription>
              View or edit contact information
            </DialogDescription>
          </DialogHeader>

          {selectedContact && (
            <div className="space-y-8 py-2">
              {/* CONTACT INFORMATION */}
              <div>
                <h3 className="font-semibold text-lg mb-3 border-b pb-1">
                  Contact Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Business Name", key: "businessname" },
                    { label: "First Name", key: "firstname" },
                    { label: "Last Name", key: "lastname" },
                    { label: "Username", key: "username" },
                    { label: "Email", key: "email" },
                    {
                      label: "Work Phone (with Country Code)",
                      key: "fullWorkPhone",
                    },
                    { label: "Mobile (with Country Code)", key: "fullMobile" },
                  ].map(({ label, key }) => (
                    <div key={key}>
                      <Label htmlFor={key}>{label}</Label>
                      <Input
                        id={key}
                        name={key}
                        value={
                          key === "fullWorkPhone"
                            ? `${formData.countrycode || ""} ${
                                formData.workphone || ""
                              }`.trim()
                            : key === "fullMobile"
                            ? `${formData.mobilecountrycode || ""} ${
                                formData.mobile || ""
                              }`.trim()
                            : formData[key] || ""
                        }
                        onChange={(e) => {
                          if (key === "fullWorkPhone") {
                            const [country, ...phoneParts] =
                              e.target.value.split(" ");
                            const phone = phoneParts.join(" ");
                            setFormData((prev) => ({
                              ...prev,
                              countrycode: country || "",
                              workphone: phone || "",
                            }));
                          } else if (key === "fullMobile") {
                            const [country, ...mobileParts] =
                              e.target.value.split(" ");
                            const mobile = mobileParts.join(" ");
                            setFormData((prev) => ({
                              ...prev,
                              mobilecountrycode: country || "",
                              mobile: mobile || "",
                            }));
                          } else {
                            setFormData((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }));
                          }
                        }}
                        disabled={!isEditDialogOpen}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* COMPANY DETAILS */}
              <div>
                <h3 className="font-semibold text-lg mb-3 border-b pb-1">
                  Company Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Title", key: "title" },
                    { label: "Vertical", key: "vertical" },
                    { label: "Company", key: "company" },
                    { label: "End Client", key: "endclient" },
                    { label: "Reporting Manager", key: "reportingmanager" },
                  ].map(({ label, key }) => (
                    <div key={key}>
                      <Label htmlFor={key}>{label}</Label>
                      <Input
                        id={key}
                        name={key}
                        value={formData[key] || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        disabled={!isEditDialogOpen}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* LOCATION DETAILS */}
              <div>
                <h3 className="font-semibold text-lg mb-3 border-b pb-1">
                  Location Details
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Address", key: "address" },
                    { label: "City", key: "city" },
                    { label: "State", key: "state" },
                    { label: "Country", key: "country" },
                  ].map(({ label, key }) => (
                    <div key={key}>
                      <Label htmlFor={key}>{label}</Label>
                      <Input
                        id={key}
                        name={key}
                        value={formData[key] || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        disabled={!isEditDialogOpen}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* ADDITIONAL INFORMATION */}
              <div>
                <h3 className="font-semibold text-lg mb-3 border-b pb-1">
                  Additional Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "LinkedIn", key: "linkedin" },
                    { label: "Source", key: "source" },
                    { label: "Lead Status", key: "leadstatus" },
                    {
                      label: "Outreach Date",
                      key: "outreachdate",
                      type: "date",
                    },
                    { label: "Notes", key: "notes" },
                    { label: "Updated By", key: "updatedby" },
                  ].map(({ label, key, type }) => (
                    <div key={key}>
                      <Label htmlFor={key}>{label}</Label>
                      <Input
                        id={key}
                        name={key}
                        type={type || "text"}
                        value={formData[key] || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        disabled={!isEditDialogOpen}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* STATUS */}
              <div>
                <h3 className="font-semibold text-lg mb-3 border-b pb-1">
                  Status
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="isactive">Active</Label>
                    <Input
                      id="isactive"
                      name="isactive"
                      value={formData.isactive ? "True" : "False"}
                      readOnly
                      className="border rounded-md px-2 py-1 w-full bg-gray-100 cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <DialogFooter className="flex justify-between items-center mt-4">
            {/* Left Buttons */}
            <div className="flex gap-2">
              {!isEditDialogOpen ? (
                <Button
                  onClick={() => {
                    setIsEditDialogOpen(true);
                    setFormData({
                      businessname: selectedContact?.businessname || "",
                      firstname: selectedContact?.firstname || "",
                      lastname: selectedContact?.lastname || "",
                      username: selectedContact?.username || "",
                      title: selectedContact?.title || "",
                      email: selectedContact?.email || "",
                      countrycode: selectedContact?.countrycode || "+1",
                      workphone: selectedContact?.workphone || "",
                      mobilecountrycode:
                        selectedContact?.mobilecountrycode || "+1",
                      mobile: selectedContact?.mobile || "",
                      vertical: selectedContact?.vertical || "",
                      company: selectedContact?.company || "",
                      endclient: selectedContact?.endclient || "",
                      reportingmanager: selectedContact?.reportingmanager || "",
                      country: selectedContact?.country || "",
                      state: selectedContact?.state || "",
                      city: selectedContact?.city || "",
                      linkedin: selectedContact?.linkedin || "",
                      source: selectedContact?.source || "",
                      address: selectedContact?.address || "",
                      notes: selectedContact?.notes || "",
                      outreachdate: selectedContact?.outreachdate || "",
                      updatedby: selectedContact?.updatedby || "",
                      leadstatus: selectedContact?.leadstatus || "",
                      isactive: selectedContact?.isactive ?? true,
                    });
                  }}
                >
                  Edit
                </Button>
              ) : (
                <Button onClick={handleUpdateContact}>Save Changes</Button>
              )}
              <Button
                variant="destructive"
                onClick={() => handleDeleteClick(selectedContact!.id)}
              >
                Delete
              </Button>
            </div>

            {/* Right Button */}
            <Button
              variant="outline"
              onClick={() => {
                setIsViewDialogOpen(false);
                setIsEditDialogOpen(false);
                setSelectedContact(null);
              }}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ✅ Delete Confirmation Dialog */}
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        {/* ... (Delete Confirmation Dialog Content) ... */}
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Contact</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this contact? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteContact}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Contacts;
