import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import { Campaign } from "@/types/campaign";

interface ViewCampaignsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaigns: Campaign[];
  onEdit: (id: string, data: Omit<Campaign, "id" | "createdAt">) => void;
  onDelete: (id: string) => void;
}

export function ViewCampaignsModal({
  open,
  onOpenChange,
  campaigns,
  onEdit,
  onDelete,
}: ViewCampaignsModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editIsActive, setEditIsActive] = useState<boolean>(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // start editing a campaign
  const startEdit = (campaign: Campaign) => {
    console.log("campaign",campaign);
    
    setEditingId(campaign.id);
    setEditName(campaign.name);
    setEditDescription(campaign.description);
    setEditIsActive(campaign.isActive);
  };

  // save edited campaign details
  const saveEdit = () => {
    console.log("in save edit ",editIsActive);
    
    if (editingId && editName.trim() && editDescription.trim()) {
      console.log("into the if cauls");
      
      onEdit(editingId, {
        name: editName,
        description: editDescription,
        isActive: editIsActive,
      });
      setEditingId(null);
    }
  };

  // cancel editing
  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
    setEditDescription("");
  };

  // confirm delete
  const confirmDelete = () => {
    if (deleteId) {
      onDelete(deleteId);
      setDeleteId(null);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Campaigns List</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 overflow-y-auto">
            {Array.isArray(campaigns) && campaigns.length > 0 ? (
              campaigns.map((campaign) => (
                <div
                  key={campaign.id}
                  className="border rounded-lg p-4 space-y-3 bg-card"
                >
                  {editingId === campaign.id ? (
                    <div className="space-y-3">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Campaign name"
                      />
                      <Textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="Campaign description"
                        rows={3}
                      />
                      <div className="flex gap-2 items-center">
                        <Button size="sm" onClick={saveEdit}>
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={cancelEdit}
                        >
                          Cancel
                        </Button>

                        {/* Status toggle */}
                        {/* <div className="flex items-center ml-4 space-x-2">
                          <label
                            htmlFor={`status-${campaign.id}`}
                            className="text-sm font-medium"
                          >
                            {editIsActive ? "Active" : "Inactive"}
                          </label>
                          <input
                            id={`status-${campaign.id}`}
                            type="checkbox"
                            checked={editIsActive}
                            onChange={(e) =>
                              setEditIsActive(e.target.checked)
                            }
                            className="w-5 h-5 cursor-pointer accent-blue-600"
                          />
                        </div> */}
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">
                          {campaign.name}
                        </h3>
                        <p className="text-muted-foreground mt-1">
                          {campaign.description}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          Created:{" "}
                          {campaign.createdAt
                            ? new Date(
                                campaign.createdAt
                              ).toLocaleDateString()
                            : "N/A"}
                        </p>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => startEdit(campaign)}>
                            <Pencil className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeleteId(campaign.id)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No campaigns yet
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this campaign? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
