import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  Eye,
  FileCheck,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { getBillingRecords } from "@/api/hospital-transactions.api";
import { hasPermission } from "@/lib/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BillingRecord } from "@/api/mock/hospital-transactions";

export function BillingPage() {
  const [search, setSearch] = useState("");
  const [selectedBill, setSelectedBill] = useState<BillingRecord | null>(null);
  const billingQuery = useQuery({ queryKey: ["billing-records"], queryFn: getBillingRecords });

  if (!hasPermission("hospital-transactions", "view") && !hasPermission("tally", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view billing records.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Hospital Transactions</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Billing Records</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Invoicing records for confirmed surgery implant consumption ready for TallyPrime sales
            voucher sync
          </p>
        </div>
      </div>

      {/* Directory Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Hospital Invoices</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice # or hospital…"
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {billingQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Loading billing records…
          </p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Usage Ref</TableHead>
                  <TableHead>Challan Ref</TableHead>
                  <TableHead>Hospital</TableHead>
                  <TableHead>Tally Company</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Billed Items</TableHead>
                  <TableHead className="text-right">Estimate</TableHead>
                  <TableHead>Tally Voucher</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(billingQuery.data ?? [])
                  .filter(
                    (b) =>
                      !search ||
                      b.billNumber.toLowerCase().includes(search.toLowerCase()) ||
                      b.hospitalName.toLowerCase().includes(search.toLowerCase()) ||
                      b.challanNumber.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((bill) => (
                    <TableRow key={bill.id}>
                      <TableCell className="font-mono font-bold text-primary">
                        {bill.billNumber}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {bill.usageConfirmationNumber}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{bill.challanNumber}</TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {bill.hospitalName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {bill.companyName}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{bill.date}</TableCell>
                      <TableCell className="text-right font-medium">{bill.itemCount} pcs</TableCell>
                      <TableCell className="text-right font-mono font-bold text-foreground">
                        ₹{bill.totalAmountEstimate.toLocaleString("en-IN")}
                      </TableCell>
                      <TableCell>
                        {bill.tallyVoucherReference ? (
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-primary">
                            <CheckCircle2 className="size-3 text-success" />
                            {bill.tallyVoucherReference}
                          </span>
                        ) : (
                          <span className="font-mono text-xs text-muted-foreground italic">
                            Queued
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            bill.status === "synced-to-tally"
                              ? "border-success/30 bg-success/10 text-success"
                              : "border-warning/30 bg-warning/10 text-warning"
                          }
                        >
                          {bill.status === "synced-to-tally" ? "Synced in Tally" : "Queued Sync"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => setSelectedBill(bill)}
                        >
                          <Eye className="size-3.5 mr-1" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                {(billingQuery.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={10} className="h-28 text-center text-muted-foreground">
                      No billing records generated yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Bill View / Print Modal */}
      {selectedBill && (
        <Dialog open={!!selectedBill} onOpenChange={() => setSelectedBill(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Receipt className="size-5 text-primary" />
                Surgical Invoice · {selectedBill.billNumber}
              </DialogTitle>
              <DialogDescription>
                Billed against consumption confirmation {selectedBill.usageConfirmationNumber}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2 text-sm">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-3 space-y-2 border">
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground">Hospital:</span>
                  <span className="font-semibold text-foreground">{selectedBill.hospitalName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground">Tally Company:</span>
                  <span className="font-medium text-foreground">{selectedBill.companyName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground">Challan Ref:</span>
                  <span className="font-mono text-foreground">{selectedBill.challanNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground">Invoice Date:</span>
                  <span className="font-mono text-foreground">{selectedBill.date}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-xs text-muted-foreground">Total Billed Estimate:</span>
                  <span className="font-mono font-bold text-base text-foreground">
                    ₹{selectedBill.totalAmountEstimate.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {selectedBill.tallyVoucherReference && (
                <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/40 p-2.5 border border-emerald-200 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
                  <span>Tally Daybook Voucher:</span>
                  <span className="font-mono font-bold">{selectedBill.tallyVoucherReference}</span>
                </div>
              )}
            </div>

            <DialogFooter className="flex items-center justify-between sm:justify-between w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="gap-1.5"
              >
                <Printer className="size-4" />
                Print Invoice
              </Button>
              <Button onClick={() => setSelectedBill(null)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
