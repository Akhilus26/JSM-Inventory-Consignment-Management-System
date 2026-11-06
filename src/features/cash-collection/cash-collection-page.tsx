import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FileSpreadsheet,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import { cashCollectionApi } from "@/api/cash-collection.api";
import { mockCompanies } from "@/api/mock/organisation";
import { mockHospitals } from "@/api/mock/masters";
import type { CashCollectionRecord } from "@/api/mock/approvals";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

export function CashCollectionPage() {
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCompany, setSelectedCompany] = React.useState("all");
  const [selectedMode, setSelectedMode] = React.useState("all");
  const [selectedStatus, setSelectedStatus] = React.useState("all");

  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);

  // New Record Form State
  const [formCompanyId, setFormCompanyId] = React.useState(mockCompanies[0]?.id || "");
  const [formHospitalId, setFormHospitalId] = React.useState(mockHospitals[0]?.id || "");
  const [formAmount, setFormAmount] = React.useState("");
  const [formPaymentMode, setFormPaymentMode] = React.useState<"cash" | "cheque" | "neft-rtgs">(
    "cash",
  );
  const [formReference, setFormReference] = React.useState("");
  const [formCollectedBy, setFormCollectedBy] = React.useState("");
  const [formNotes, setFormNotes] = React.useState("");

  const { data: collections = [], isLoading } = useQuery({
    queryKey: ["cash-collections"],
    queryFn: () => cashCollectionApi.getCashCollections(),
  });

  const createMutation = useMutation({
    mutationFn: (data: Omit<CashCollectionRecord, "id" | "collectionNumber" | "approvalStatus">) =>
      cashCollectionApi.createCashCollection(data),
    onSuccess: (newRec) => {
      queryClient.invalidateQueries({ queryKey: ["cash-collections"] });
      setCreateDialogOpen(false);
      resetForm();
      toast.success(
        `Receipt ${newRec.collectionNumber} for ₹${newRec.amount.toLocaleString("en-IN")} submitted for approval.`,
      );
    },
    onError: (err: Error) => {
      toast.error(`Submission Error: ${err.message}`);
    },
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => cashCollectionApi.approveCashCollection(id),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["cash-collections"] });
      toast.success(
        `${updated.collectionNumber} reconciled and assigned Tally ref: ${updated.tallyReference}`,
      );
    },
  });

  const resetForm = () => {
    setFormAmount("");
    setFormReference("");
    setFormCollectedBy("");
    setFormNotes("");
    setFormPaymentMode("cash");
  };

  const filteredCollections = React.useMemo(() => {
    return collections.filter((c) => {
      if (selectedCompany !== "all" && c.companyId !== selectedCompany) return false;
      if (selectedMode !== "all" && c.paymentMode !== selectedMode) return false;
      if (selectedStatus !== "all" && c.approvalStatus !== selectedStatus) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mNum = c.collectionNumber.toLowerCase().includes(q);
        const mHosp = c.hospitalName.toLowerCase().includes(q);
        const mBy = c.collectedBy.toLowerCase().includes(q);
        const mRef = c.reference.toLowerCase().includes(q);
        const mTally = c.tallyReference?.toLowerCase().includes(q) ?? false;
        if (!mNum && !mHosp && !mBy && !mRef && !mTally) return false;
      }
      return true;
    });
  }, [collections, selectedCompany, selectedMode, selectedStatus, searchQuery]);

  // Metric Computations
  const totalAmount = React.useMemo(
    () => collections.reduce((acc, curr) => acc + curr.amount, 0),
    [collections],
  );
  const cashAmount = React.useMemo(
    () =>
      collections
        .filter((c) => c.paymentMode === "cash")
        .reduce((acc, curr) => acc + curr.amount, 0),
    [collections],
  );
  const bankAmount = React.useMemo(
    () =>
      collections
        .filter((c) => c.paymentMode !== "cash")
        .reduce((acc, curr) => acc + curr.amount, 0),
    [collections],
  );
  const pendingApprovalsCount = React.useMemo(
    () => collections.filter((c) => c.approvalStatus === "pending").length,
    [collections],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(formAmount);
    if (!parsedAmount || parsedAmount <= 0) {
      toast.error("Please enter a valid amount greater than zero.");
      return;
    }
    if (!formCollectedBy.trim() || !formReference.trim()) {
      toast.error("Please provide collector name and payment reference number.");
      return;
    }

    const company = mockCompanies.find((c) => c.id === formCompanyId);
    const hospital = mockHospitals.find((h) => h.id === formHospitalId);

    createMutation.mutate({
      companyId: formCompanyId,
      companyName: company?.name || "Jai Sai Maruthi Surgicals",
      hospitalId: formHospitalId,
      hospitalName: hospital?.name || "Hospital",
      amount: parsedAmount,
      collectionDate: new Date().toISOString().slice(0, 10),
      collectedBy: formCollectedBy.trim(),
      paymentMode: formPaymentMode,
      reference: formReference.trim(),
      notes: formNotes.trim() || undefined,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Cash & Cheque Collection
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              Handover & Reconciliation
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Field collection records, cash-in-hand handovers, and TallyPrime receipt
            reconciliations.
          </p>
        </div>

        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Record Collection
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary" />
                Record Hospital Payment Collection
              </DialogTitle>
              <DialogDescription>
                Log physical cash or cheque received from hospital accounts or surgical units.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-3.5 py-2">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tally Accounting Company
                </label>
                <select
                  aria-label="Tally Accounting Company"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={formCompanyId}
                  onChange={(e) => setFormCompanyId(e.target.value)}
                >
                  {mockCompanies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Hospital / Client
                </label>
                <select
                  aria-label="Hospital / Client"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={formHospitalId}
                  onChange={(e) => setFormHospitalId(e.target.value)}
                >
                  {mockHospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.city})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="number"
                    min="1"
                    step="any"
                    placeholder="e.g. 50000"
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    className="mt-1 h-9 text-sm font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Payment Mode
                  </label>
                  <select
                    aria-label="Payment Mode"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={formPaymentMode}
                    onChange={(e) =>
                      setFormPaymentMode(e.target.value as "cash" | "cheque" | "neft-rtgs")
                    }
                  >
                    <option value="cash">Cash in Hand</option>
                    <option value="cheque">Bank Cheque</option>
                    <option value="neft-rtgs">NEFT / RTGS</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Reference / Receipt / Cheque # <span className="text-rose-500">*</span>
                </label>
                <Input
                  placeholder="e.g. CHQ-991204 (SBI) or RCP-9821"
                  value={formReference}
                  onChange={(e) => setFormReference(e.target.value)}
                  className="mt-1 h-9 text-sm"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Collected By (Field Rep) <span className="text-rose-500">*</span>
                </label>
                <Input
                  placeholder="e.g. Ramesh K. (Logistics Executive)"
                  value={formCollectedBy}
                  onChange={(e) => setFormCollectedBy(e.target.value)}
                  className="mt-1 h-9 text-sm"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Remarks / Procedure Note
                </label>
                <Textarea
                  placeholder="Optional billing reference or surgery details..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="mt-1 text-sm"
                  rows={2}
                />
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Recording..." : "Save Record"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Total Collections
              </p>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                ₹{totalAmount.toLocaleString("en-IN")}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{collections.length} total receipts</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Banknote className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Physical Cash
              </p>
              <h3 className="text-xl font-bold text-emerald-600 mt-1">
                ₹{cashAmount.toLocaleString("en-IN")}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Direct handover</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center text-emerald-600">
              <DollarSign className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Cheque / Bank Transfer
              </p>
              <h3 className="text-xl font-bold text-blue-600 mt-1">
                ₹{bankAmount.toLocaleString("en-IN")}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Bank instruments</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600">
              <Receipt className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Pending Reconciliation
              </p>
              <h3 className="text-xl font-bold text-amber-600 mt-1">{pendingApprovalsCount}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Awaiting supervisor sign</p>
            </div>
            <div className="h-10 w-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search receipt, hospital, collector..."
            className="pl-8 text-sm h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by payment mode"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
          >
            <option value="all">All Modes</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
            <option value="neft-rtgs">NEFT / RTGS</option>
          </select>

          <select
            aria-label="Filter by status"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Approval</option>
            <option value="approved">Approved & Synced</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            aria-label="Filter by company"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
          >
            <option value="all">All Companies</option>
            {mockCompanies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Register Table */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading collections register...
            </div>
          ) : filteredCollections.length === 0 ? (
            <div className="py-16 text-center">
              <Receipt className="mx-auto h-10 w-10 text-slate-300 mb-3" />
              <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No collection records found
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Use the &quot;Record Collection&quot; button to log receipts received by sales/field
                executives.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                  <TableHead className="font-semibold text-xs">Receipt #</TableHead>
                  <TableHead className="font-semibold text-xs">Hospital / Client</TableHead>
                  <TableHead className="font-semibold text-xs">Amount</TableHead>
                  <TableHead className="font-semibold text-xs">Mode & Ref</TableHead>
                  <TableHead className="font-semibold text-xs">Collector & Date</TableHead>
                  <TableHead className="font-semibold text-xs">Company</TableHead>
                  <TableHead className="font-semibold text-xs">Tally Ledger Ref</TableHead>
                  <TableHead className="font-semibold text-xs">Status</TableHead>
                  <TableHead className="font-semibold text-xs text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCollections.map((rec) => (
                  <TableRow
                    key={rec.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                  >
                    <TableCell className="font-mono text-xs font-semibold text-primary">
                      {rec.collectionNumber}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {rec.hospitalName}
                      </div>
                      {rec.notes && (
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">
                          {rec.notes}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                        ₹{rec.amount.toLocaleString("en-IN")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[11px] uppercase tracking-wider">
                        {rec.paymentMode}
                      </Badge>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {rec.reference}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {rec.collectedBy}
                      </div>
                      <div className="text-[11px] text-slate-500">{rec.collectionDate}</div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                      {rec.companyName}
                    </TableCell>
                    <TableCell>
                      {rec.tallyReference ? (
                        <span className="font-mono text-[11px] text-emerald-600 font-medium">
                          {rec.tallyReference}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Pending Sync</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {rec.approvalStatus === "pending" && (
                        <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300">
                          Pending
                        </Badge>
                      )}
                      {rec.approvalStatus === "approved" && (
                        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300">
                          Reconciled
                        </Badge>
                      )}
                      {rec.approvalStatus === "rejected" && (
                        <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300">
                          Rejected
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {rec.approvalStatus === "pending" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                          onClick={() => approveMutation.mutate(rec.id)}
                          disabled={approveMutation.isPending}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                          Approve
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
