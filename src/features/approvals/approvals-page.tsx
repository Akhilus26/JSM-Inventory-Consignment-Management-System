import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Filter,
  Search,
  AlertTriangle,
  FileCheck2,
  Eye,
  Building2,
  DollarSign,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { approvalsApi } from "@/api/approvals.api";
import { getCompanies } from "@/api/organisation.api";
import type { ApprovalCategory, ApprovalRequest } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

const categoryLabels: Record<ApprovalCategory, string> = {
  order: "Hospital Order",
  return: "Return Credit",
  "damaged-stock": "Damaged Stock Write-off",
  "stock-adjustment": "Stock Adjustment",
  "stock-transfer": "Stock Movement Transfer",
};

export function ApprovalsPage() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = React.useState<"pending" | "history">("pending");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [selectedCompany, setSelectedCompany] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  // Dialog states
  const [viewRequest, setViewRequest] = React.useState<ApprovalRequest | null>(null);
  const [approveDialog, setApproveDialog] = React.useState<ApprovalRequest | null>(null);
  const [rejectDialog, setRejectDialog] = React.useState<ApprovalRequest | null>(null);
  const [remarks, setRemarks] = React.useState<string>("");
  const [rejectionReason, setRejectionReason] = React.useState<string>("");

  const { data: allApprovals = [], isLoading } = useQuery({
    queryKey: ["approvals"],
    queryFn: () => approvalsApi.getApprovals(),
  });
  const companiesQuery = useQuery({
    queryKey: ["companies"],
    queryFn: getCompanies,
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, comments }: { id: string; comments?: string | undefined }) =>
      approvalsApi.approveRequest(id, comments),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["approvals"] });
      setApproveDialog(null);
      setRemarks("");
      toast.success(`Approval ${updated.approvalNumber} has been verified and processed.`);
    },
    onError: (err: Error) => {
      toast.error(`Approval Failed: ${err.message}`);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      approvalsApi.rejectRequest(id, reason),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["approvals"] });
      setRejectDialog(null);
      setRejectionReason("");
      toast.success(`Approval ${updated.approvalNumber} has been marked as rejected.`);
    },
    onError: (err: Error) => {
      toast.error(`Rejection Failed: ${err.message}`);
    },
  });

  const filteredApprovals = React.useMemo(() => {
    return allApprovals.filter((req) => {
      const tabMatch =
        activeTab === "pending" ? req.status === "pending" : req.status !== "pending";
      if (!tabMatch) return false;

      if (selectedCategory !== "all" && req.category !== selectedCategory) return false;
      if (selectedCompany !== "all" && req.companyId !== selectedCompany) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesRef = req.approvalNumber.toLowerCase().includes(q);
        const matchesTarget = req.referenceNumber.toLowerCase().includes(q);
        const matchesTitle = req.title.toLowerCase().includes(q);
        const matchesHospital = req.hospitalName?.toLowerCase().includes(q) ?? false;
        const matchesBy = req.requestedBy.toLowerCase().includes(q);
        if (!matchesRef && !matchesTarget && !matchesTitle && !matchesHospital && !matchesBy) {
          return false;
        }
      }
      return true;
    });
  }, [allApprovals, activeTab, selectedCategory, selectedCompany, searchQuery]);

  const pendingCount = React.useMemo(
    () => allApprovals.filter((a) => a.status === "pending").length,
    [allApprovals],
  );
  const approvedCount = React.useMemo(
    () => allApprovals.filter((a) => a.status === "approved").length,
    [allApprovals],
  );
  const rejectedCount = React.useMemo(
    () => allApprovals.filter((a) => a.status === "rejected").length,
    [allApprovals],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Approvals Management
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              Multi-Level Controls
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Authorize high-value orders, stock adjustments, damaged write-offs, return credits and
            collections.
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Pending Actions
              </p>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">{pendingCount}</h3>
              <p className="text-xs text-slate-500 mt-1">Awaiting managerial sign-off</p>
            </div>
            <div className="h-11 w-11 rounded-lg bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Approved (All Time)
              </p>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">{approvedCount}</h3>
              <p className="text-xs text-slate-500 mt-1">Verified & posted to ledger</p>
            </div>
            <div className="h-11 w-11 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Rejected / Flagged
              </p>
              <h3 className="text-2xl font-bold text-rose-600 mt-1">{rejectedCount}</h3>
              <p className="text-xs text-slate-500 mt-1">Returned with mandatory reason</p>
            </div>
            <div className="h-11 w-11 rounded-lg bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center text-rose-600">
              <XCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs & Filters */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as "pending" | "history")}
        className="w-full space-y-4"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b pb-4">
          <TabsList className="bg-slate-100 dark:bg-slate-800">
            <TabsTrigger value="pending" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Pending Approvals
              {pendingCount > 0 && (
                <span className="ml-1 rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] font-semibold text-white">
                  {pendingCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4" />
              Approval History
            </TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search reference, hospital..."
                className="pl-8 text-sm h-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              aria-label="Filter by category"
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              <option value="order">Hospital Orders</option>
              <option value="return">Return Credits</option>
              <option value="damaged-stock">Damaged Stock</option>
              <option value="stock-adjustment">Stock Adjustments</option>
              <option value="stock-transfer">Stock Movement Transfers</option>
            </select>

            <select
              aria-label="Filter by company"
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
            >
              <option value="all">All Companies</option>
              {(companiesQuery.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Content Table */}
        <Card className="border-border/60">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Loading approvals data...
              </div>
            ) : filteredApprovals.length === 0 ? (
              <div className="py-16 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500/50 mb-3" />
                <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {activeTab === "pending" ? "No pending approvals" : "No approval history found"}
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  {activeTab === "pending"
                    ? "All operational requests and high-value workflows have been processed."
                    : "Try broadening your category or company filter criteria."}
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                    <TableHead className="font-semibold text-xs">Request #</TableHead>
                    <TableHead className="font-semibold text-xs">Category</TableHead>
                    <TableHead className="font-semibold text-xs">Title & Reference</TableHead>
                    <TableHead className="font-semibold text-xs">Entity / Hospital</TableHead>
                    <TableHead className="font-semibold text-xs">Requested By</TableHead>
                    <TableHead className="font-semibold text-xs">Amount</TableHead>
                    <TableHead className="font-semibold text-xs">Status</TableHead>
                    <TableHead className="font-semibold text-xs text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredApprovals.map((req) => (
                    <TableRow
                      key={req.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                    >
                      <TableCell className="font-mono text-xs font-semibold text-primary">
                        {req.approvalNumber}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[11px] font-normal">
                          {categoryLabels[req.category] || req.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-xs text-slate-900 dark:text-slate-100">
                          {req.title}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          Ref: {req.referenceNumber}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          {req.hospitalName || req.companyName}
                        </div>
                        <div className="text-[11px] text-slate-500">{req.companyName}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          {req.requestedBy}
                        </div>
                        <div className="text-[11px] text-slate-500">{req.requestedDate}</div>
                      </TableCell>
                      <TableCell>
                        {req.amount !== undefined ? (
                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                            ₹{req.amount.toLocaleString("en-IN")}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {req.status === "pending" && (
                          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300">
                            Pending
                          </Badge>
                        )}
                        {req.status === "approved" && (
                          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300">
                            Approved
                          </Badge>
                        )}
                        {req.status === "rejected" && (
                          <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300">
                            Rejected
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => setViewRequest(req)}
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            View
                          </Button>
                          {req.status === "pending" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                                onClick={() => setApproveDialog(req)}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                Approve
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs border-rose-300 text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950"
                                onClick={() => setRejectDialog(req)}
                              >
                                <XCircle className="h-3.5 w-3.5 mr-1" />
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </Tabs>

      {/* View Detail Dialog */}
      <Dialog open={!!viewRequest} onOpenChange={(open) => !open && setViewRequest(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Approval Details · {viewRequest?.approvalNumber}
            </DialogTitle>
            <DialogDescription>
              Inspection of request parameters and authorization status.
            </DialogDescription>
          </DialogHeader>

          {viewRequest && (
            <div className="space-y-4 py-2 text-sm">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-3 space-y-2 border">
                <div className="flex justify-between">
                  <span className="text-xs text-slate-500">Category:</span>
                  <Badge variant="outline">{categoryLabels[viewRequest.category]}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-slate-500">Target Reference:</span>
                  <span className="font-mono font-medium">{viewRequest.referenceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-slate-500">Company:</span>
                  <span className="font-medium">{viewRequest.companyName}</span>
                </div>
                {viewRequest.hospitalName && (
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-500">Hospital:</span>
                    <span className="font-medium">{viewRequest.hospitalName}</span>
                  </div>
                )}
                {viewRequest.amount !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-xs text-slate-500">Amount:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                      ₹{viewRequest.amount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-500">
                  Request Summary
                </label>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {viewRequest.title}
                </p>
                {viewRequest.comments && (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {viewRequest.comments}
                  </p>
                )}
              </div>

              <div className="border-t pt-3 space-y-1.5 text-xs text-slate-500">
                <div className="flex justify-between">
                  <span>Requested By:</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {viewRequest.requestedBy} ({viewRequest.requestedDate})
                  </span>
                </div>
                {viewRequest.approverName && (
                  <div className="flex justify-between">
                    <span>Authorized By:</span>
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      {viewRequest.approverName} ({viewRequest.actionDate})
                    </span>
                  </div>
                )}
                {viewRequest.rejectionReason && (
                  <div className="rounded-md bg-rose-50 dark:bg-rose-950/40 p-2 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300">
                    <span className="font-semibold">Rejection Reason:</span>{" "}
                    {viewRequest.rejectionReason}
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewRequest(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve Dialog */}
      <Dialog open={!!approveDialog} onOpenChange={(open) => !open && setApproveDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
              Confirm Approval
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to approve {approveDialog?.approvalNumber} (
              {approveDialog?.referenceNumber})? This will update inventory and Tally staging.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Remarks (Optional)
            </label>
            <Textarea
              placeholder="Add optional authorization note or reference..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="text-sm"
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setApproveDialog(null)}
              disabled={approveMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => {
                if (approveDialog) {
                  approveMutation.mutate({
                    id: approveDialog.id,
                    comments: remarks.trim() || undefined,
                  });
                }
              }}
              disabled={approveMutation.isPending}
            >
              {approveMutation.isPending ? "Approving..." : "Confirm & Approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog (Mandatory Reason) */}
      <Dialog open={!!rejectDialog} onOpenChange={(open) => !open && setRejectDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
              Reject Request
            </DialogTitle>
            <DialogDescription>
              Rejecting {rejectDialog?.approvalNumber} requires a mandatory reason for audit
              compliance.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mandatory Rejection Reason <span className="text-rose-500">*</span>
            </label>
            <Textarea
              placeholder="Detail why this request cannot be approved (e.g., missing seal inspection, price mismatch)..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="text-sm border-rose-200 focus-visible:ring-rose-500"
              rows={4}
            />
            {rejectionReason.trim().length === 0 && (
              <p className="text-xs text-rose-500">Reason is required to proceed with rejection.</p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRejectDialog(null)}
              disabled={rejectMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (rejectDialog && rejectionReason.trim()) {
                  rejectMutation.mutate({
                    id: rejectDialog.id,
                    reason: rejectionReason.trim(),
                  });
                }
              }}
              disabled={!rejectionReason.trim() || rejectMutation.isPending}
            >
              {rejectMutation.isPending ? "Rejecting..." : "Confirm Rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
