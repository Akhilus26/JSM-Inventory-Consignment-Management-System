import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  FileCheck,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function BillingPage() {
  const [search, setSearch] = useState("");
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
    </div>
  );
}
