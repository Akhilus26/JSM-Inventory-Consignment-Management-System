import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileEdit,
  FilePlus2,
  Search,
} from "lucide-react";
import { getDCHistory } from "@/api/dcms.api";
import { getAppRole, hasPermission, useAuthSession } from "@/infrastructure/auth/auth-store";
import { dcStatusBadge } from "@/shared/constants/dc-status";
import { useDCWorkflowStore } from "@/shared/store/dc-workflow-store";
import type { DCStatus, DeliveryChallanRecord } from "@/shared/types/dcms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DCHistoryPageProps {
  presetStatus?: DCStatus | "all";
  title?: string;
  subtitle?: string;
}

const allStatuses: Array<{ value: DCStatus | "all"; label: string }> = [
  { value: "all", label: "All Statuses" },
  { value: "draft", label: "Draft" },
  { value: "processing", label: "Processing" },
  { value: "generated", label: "Generated" },
  { value: "delivered", label: "Delivered" },
  { value: "completed", label: "Completed" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

export function DCHistoryPage({
  presetStatus = "all",
  title = "Delivery Challan History",
  subtitle = "Search, filter, and inspect all Delivery Challans from the backend",
}: DCHistoryPageProps) {
  const navigate = useNavigate();
  const session = useAuthSession();
  const appRole = getAppRole(session?.user ?? null);
  const loadFromDraft = useDCWorkflowStore((s) => s.loadFromDraft);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<DCStatus | "all">(presetStatus);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const effectiveStatus = presetStatus !== "all" ? presetStatus : status;
  const canCreate =
    hasPermission("hospital-transactions", "create") &&
    (appRole === "ADMIN" || appRole === "OPERATOR");

  const historyQuery = useQuery({
    queryKey: ["dc-history", search, effectiveStatus, dateFrom, dateTo, page, appRole],
    queryFn: ({ signal }) =>
      getDCHistory(
        {
          search,
          status: effectiveStatus,
          ...(dateFrom ? { dateFrom } : {}),
          ...(dateTo ? { dateTo } : {}),
          page,
          pageSize: 10,
        },
        signal,
      ),
  });

  const handleResumeDraft = (dc: DeliveryChallanRecord) => {
    loadFromDraft(dc);
    navigate("/challans/create");
  };

  const result = historyQuery.data;

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Delivery Challans
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        {canCreate && (
          <Button asChild className="h-11 gap-2">
            <Link to="/challans/create">
              <FilePlus2 className="size-4" aria-hidden /> Create DC
            </Link>
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card className="soft-shadow">
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search DC number, hospital, or delivery person…"
              className="h-11 pl-9"
            />
          </div>

          {presetStatus === "all" && (
            <Select
              value={status}
              onValueChange={(val) => {
                setStatus(val as DCStatus | "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {allStatuses.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="Date from"
            className="h-11"
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="Date to"
            className="h-11"
          />
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="soft-shadow">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>DC Number</TableHead>
                <TableHead>Hospital</TableHead>
                <TableHead>Delivery Person</TableHead>
                <TableHead>DC Date</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(result?.items ?? []).map((dc) => {
                const badge = dcStatusBadge[dc.status];
                return (
                  <TableRow key={dc.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {dc.dcNumber ?? (
                        <span className="italic text-muted-foreground">{dc.requestId}</span>
                      )}
                    </TableCell>
                    <TableCell className="font-medium text-foreground">{dc.hospitalName}</TableCell>
                    <TableCell className="text-muted-foreground">{dc.deliveryPersonName}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {dc.dcDate}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {dc.totalQuantity} ({dc.productCount})
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={badge.className}>
                        {badge.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {dc.status === "draft" && canCreate && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-9 gap-1"
                            onClick={() => handleResumeDraft(dc)}
                          >
                            <FileEdit className="size-3.5" /> Resume
                          </Button>
                        )}
                        <Button asChild size="sm" variant="outline" className="h-9 gap-1">
                          <Link to={`/challans/${dc.id}`}>
                            <Eye className="size-3.5" /> View
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}

              {!historyQuery.isPending && (result?.items.length ?? 0) === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                    No Delivery Challans match your current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          {result && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
              <span>
                Showing {result.items.length} of {result.total} records (Page {result.page} of{" "}
                {result.totalPages})
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-4" /> Prev
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page >= result.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
