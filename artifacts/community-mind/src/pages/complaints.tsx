import { useState, useRef } from "react";
import { 
  useListComplaints, 
  useGetComplaintStats, 
  useCreateComplaint, 
  useAnalyzeImageWithGemini,
  getListComplaintsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Filter, Plus, Search, Image as ImageIcon, CheckCircle2, AlertTriangle, UploadCloud, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function Complaints() {
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const { data: complaints, isLoading } = useListComplaints(
    filterStatus !== "all" ? { status: filterStatus } : undefined,
    { query: { queryKey: getListComplaintsQueryKey(filterStatus !== "all" ? { status: filterStatus } : undefined) } }
  );
  const { data: stats } = useGetComplaintStats();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Complaint Ledger</h1>
          <p className="text-muted-foreground font-medium mt-1">Track, analyze, and resolve community reports.</p>
        </div>
        <CreateComplaintDialog />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Total Reports</p>
              <p className="text-2xl font-mono font-bold mt-1">{stats?.total || 0}</p>
            </div>
            <FileTextIcon className="w-8 h-8 text-muted-foreground/30" />
          </CardContent>
        </Card>
        <Card className="bg-card border-chart-2/30 shadow-sm relative overflow-hidden">
          <div className="absolute inset-0 bg-chart-2/5 pointer-events-none" />
          <CardContent className="p-4 flex items-center justify-between relative">
            <div>
              <p className="text-xs text-chart-2 uppercase font-bold tracking-wider">High Urgency</p>
              <p className="text-2xl font-mono font-bold mt-1 text-foreground">
                {stats?.byUrgency.find(s => s.name === 'critical' || s.name === 'high')?.count || 0}
              </p>
            </div>
            <AlertTriangle className="w-8 h-8 text-chart-2/40" />
          </CardContent>
        </Card>
        <Card className="bg-card border-chart-1/30 shadow-sm relative overflow-hidden">
          <div className="absolute inset-0 bg-chart-1/5 pointer-events-none" />
          <CardContent className="p-4 flex items-center justify-between relative">
            <div>
              <p className="text-xs text-chart-1 uppercase font-bold tracking-wider">Resolution Rate</p>
              <p className="text-2xl font-mono font-bold mt-1 text-foreground">{stats?.resolutionRate || 0}%</p>
            </div>
            <CheckCircle2 className="w-8 h-8 text-chart-1/40" />
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border shadow-sm">
        <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-secondary/30">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search ticket ID or description..." 
              className="pl-9 bg-background border-border focus-visible:ring-chart-3"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[180px] bg-background border-border">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-secondary/50 text-muted-foreground uppercase text-[10px] tracking-widest font-bold border-b border-border">
                <tr>
                  <th className="px-6 py-3 font-medium">Ticket ID</th>
                  <th className="px-6 py-3 font-medium">Details</th>
                  <th className="px-6 py-3 font-medium">Category</th>
                  <th className="px-6 py-3 font-medium">Status / Urgency</th>
                  <th className="px-6 py-3 font-medium">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i}>
                      <td className="px-6 py-4"><div className="h-4 w-20 bg-muted animate-pulse rounded" /></td>
                      <td className="px-6 py-4"><div className="h-4 w-48 bg-muted animate-pulse rounded" /></td>
                      <td className="px-6 py-4"><div className="h-4 w-24 bg-muted animate-pulse rounded" /></td>
                      <td className="px-6 py-4"><div className="h-4 w-32 bg-muted animate-pulse rounded" /></td>
                      <td className="px-6 py-4"><div className="h-4 w-24 bg-muted animate-pulse rounded" /></td>
                    </tr>
                  ))
                ) : complaints?.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      No complaints found matching current filters.
                    </td>
                  </tr>
                ) : (
                  complaints?.map((complaint) => (
                    <tr key={complaint.id} className="hover:bg-muted/30 transition-colors group">
                      <td className="px-6 py-4 font-mono font-medium text-foreground">
                        {complaint.ticketId}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-foreground truncate max-w-[250px]">{complaint.title}</p>
                        <p className="text-muted-foreground truncate max-w-[250px] text-xs mt-0.5">{complaint.description}</p>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="outline" className="bg-secondary text-secondary-foreground font-mono text-[10px] uppercase">
                          {complaint.category.replace('_', ' ')}
                        </Badge>
                        <p className="text-[10px] text-muted-foreground mt-1">{complaint.department}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1.5 items-start">
                          <StatusBadge status={complaint.status} />
                          <UrgencyBadge urgency={complaint.urgency} />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-muted-foreground">
                        {format(new Date(complaint.createdAt), 'MMM dd, yyyy')}
                        <br/>
                        {format(new Date(complaint.createdAt), 'HH:mm')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { color: string, label: string }> = {
    pending: { color: "bg-chart-4/20 text-chart-4 border-chart-4/30", label: "Pending" },
    in_progress: { color: "bg-chart-3/20 text-chart-3 border-chart-3/30", label: "In Progress" },
    resolved: { color: "bg-chart-1/20 text-chart-1 border-chart-1/30", label: "Resolved" },
    closed: { color: "bg-muted text-muted-foreground border-border", label: "Closed" },
  };
  const c = config[status] || config.pending;
  
  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${c.color}`}>
      {c.label}
    </span>
  );
}

function UrgencyBadge({ urgency }: { urgency: string }) {
  const config: Record<string, { color: string, label: string }> = {
    critical: { color: "text-destructive", label: "Critical" },
    high: { color: "text-chart-2", label: "High" },
    medium: { color: "text-chart-3", label: "Medium" },
    low: { color: "text-muted-foreground", label: "Low" },
  };
  const c = config[urgency] || config.low;
  
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${c.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.color.replace('text-', 'bg-')}`} />
      {c.label}
    </span>
  );
}

function FileTextIcon(props: any) {
  return <FileText {...props} />;
}
import { FileText } from "lucide-react";

function CreateComplaintDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [location, setLocation] = useState("");
  const [image, setImage] = useState<{base64: string, mime: string} | null>(null);
  
  const queryClient = useQueryClient();
  const createMutation = useCreateComplaint();
  const analyzeMutation = useAnalyzeImageWithGemini();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      const base64 = result.split(',')[1];
      setImage({ base64, mime: file.type });
      
      // Auto analyze
      analyzeMutation.mutate({
        data: { imageBase64: base64, mimeType: file.type, context: desc || title }
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      data: {
        title,
        description: desc,
        location,
        submittedBy: "Officer User",
        imageBase64: image?.base64,
        mimeType: image?.mime
      }
    }, {
      onSuccess: () => {
        setOpen(false);
        setTitle("");
        setDesc("");
        setLocation("");
        setImage(null);
        analyzeMutation.reset();
        queryClient.invalidateQueries({ queryKey: getListComplaintsQueryKey() });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-chart-3 hover:bg-chart-3/90 text-primary-foreground font-bold shadow-md">
          <Plus className="w-4 h-4 mr-2" /> Log Complaint
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">New Incident Report</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Title</Label>
            <Input required value={title} onChange={e=>setTitle(e.target.value)} className="bg-secondary border-border" placeholder="E.g. Flooded intersection at 5th St" />
          </div>
          
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Description</Label>
            <Textarea required value={desc} onChange={e=>setDesc(e.target.value)} className="bg-secondary border-border min-h-[80px]" placeholder="Provide details..." />
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Location (Optional)</Label>
            <Input value={location} onChange={e=>setLocation(e.target.value)} className="bg-secondary border-border" placeholder="E.g. Downtown sector" />
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Evidence Photo</Label>
            <div 
              className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${image ? 'border-chart-3 bg-chart-3/5' : 'border-border bg-secondary hover:border-chart-3/50'}`}
              onClick={() => fileInputRef.current?.click()}
            >
              <input type="file" ref={fileInputRef} className="hidden" accept="image/jpeg,image/png,image/webp" onChange={handleFile} />
              
              {image ? (
                <div className="flex items-center justify-center gap-2 text-chart-3 font-medium text-sm">
                  <CheckCircle2 className="w-4 h-4" /> Image attached
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1 text-muted-foreground text-sm">
                  <UploadCloud className="w-6 h-6 mb-1 opacity-50" />
                  <span>Click to upload evidence</span>
                  <span className="text-xs opacity-70">JPEG, PNG up to 5MB</span>
                </div>
              )}
            </div>
          </div>

          {analyzeMutation.isPending && (
            <div className="p-3 bg-chart-3/10 border border-chart-3/20 rounded-md flex items-center gap-3">
              <div className="w-4 h-4 rounded-full border-2 border-chart-3 border-t-transparent animate-spin" />
              <span className="text-sm font-medium text-chart-3">AI Vision Analysis in progress...</span>
            </div>
          )}

          {analyzeMutation.data && (
            <div className="p-3 bg-card border border-border shadow-sm rounded-md space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-chart-3 flex items-center gap-1">
                <ShieldAlert className="w-3 h-3" /> AI Assessment
              </p>
              <p className="text-sm text-foreground">{analyzeMutation.data.description}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                <Badge variant="outline" className="text-[10px] bg-secondary">Dep: {analyzeMutation.data.department}</Badge>
                <Badge variant="outline" className="text-[10px] bg-secondary">Urgency: {analyzeMutation.data.severity}</Badge>
              </div>
            </div>
          )}

          <div className="pt-4 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMutation.isPending || analyzeMutation.isPending} className="bg-primary text-primary-foreground">
              {createMutation.isPending ? "Submitting..." : "Submit Report"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}