import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Calendar,
  CirclePlus,
  Eye,
  FileText,
  Package,
  Plus,
  Search,
  ShieldAlert,
  Stethoscope,
  Trash2,
  Truck,
} from "lucide-react";
import {
  getRequisitions,
  createRequisition,
  updateRequisitionStatus,
} from "@/api/hospital-transactions.api";
import { getHospitals, getDoctors, getProducts } from "@/api/masters.api";
import { getCompanies } from "@/api/organisation.api";
import { hasPermission } from "@/lib/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { HospitalRequisition } from "@/types";

const reqItemSchema = z.object({
  productId: z.string().min(1, "Select product."),
  quantityRequested: z.coerce.number().min(1, "Qty must be >= 1."),
  assortedSizes: z.string().optional(),
});

const requisitionSchema = z.object({
  hospitalId: z.string().min(1, "Select hospital."),
  doctorId: z.string().min(1, "Select operating doctor."),
  surgeryDate: z.string().min(1, "Enter surgery date."),
  surgeryType: z.string().trim().min(2, "Enter surgery procedure name."),
  companyId: z.string().min(1, "Select company."),
  notes: z.string().optional(),
  items: z.array(reqItemSchema).min(1, "Add at least one requested product."),
});

type RequisitionFormValues = z.infer<typeof requisitionSchema>;

export function RequisitionsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsModal, setDetailsModal] = useState<HospitalRequisition | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("hospital-transactions", "create");
  const canEdit = hasPermission("hospital-transactions", "edit");

  const requisitionsQuery = useQuery({ queryKey: ["requisitions"], queryFn: getRequisitions });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const hospitalsQuery = useQuery({ queryKey: ["hospitals"], queryFn: () => getHospitals() });
  const doctorsQuery = useQuery({ queryKey: ["doctors"], queryFn: () => getDoctors() });
  const productsQuery = useQuery({ queryKey: ["products"], queryFn: () => getProducts() });

  const form = useForm<RequisitionFormValues>({
    resolver: zodResolver(requisitionSchema),
    defaultValues: {
      hospitalId: "",
      doctorId: "",
      surgeryDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
      surgeryType: "",
      companyId: "",
      notes: "",
      items: [{ productId: "", quantityRequested: 1, assortedSizes: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const saveMutation = useMutation({
    mutationFn: async (values: RequisitionFormValues) => {
      const hosp = hospitalsQuery.data?.find((h) => h.id === values.hospitalId);
      const doc = doctorsQuery.data?.find((d) => d.id === values.doctorId);
      const comp = companiesQuery.data?.find((c) => c.id === values.companyId);

      const items = values.items.map((i) => {
        const prod = productsQuery.data?.find((p) => p.id === i.productId);
        return {
          productId: i.productId,
          productName: prod?.name ?? "Product",
          productCode: prod?.code ?? "CODE",
          quantityRequested: i.quantityRequested,
          assortedSizes: i.assortedSizes,
        };
      });

      return createRequisition({
        hospitalId: values.hospitalId,
        hospitalName: hosp?.name ?? "Hospital",
        doctorId: values.doctorId,
        doctorName: doc?.name ?? "Doctor",
        surgeryDate: values.surgeryDate,
        surgeryType: values.surgeryType,
        companyId: values.companyId,
        companyName: comp?.name ?? "",
        status: "pending",
        notes: values.notes,
        items,
      });
    },
    onSuccess: (res) => {
      setModalOpen(false);
      setFeedback(`Requisition ${res.requisitionNumber} raised successfully.`);
      queryClient.invalidateQueries({ queryKey: ["requisitions"] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: HospitalRequisition["status"] }) => {
      return updateRequisitionStatus(id, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requisitions"] });
    },
  });

  const openCreate = () => {
    form.reset({
      hospitalId: hospitalsQuery.data?.[0]?.id ?? "",
      doctorId: doctorsQuery.data?.[0]?.id ?? "",
      surgeryDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
      surgeryType: "Total Knee Arthroplasty (TKA)",
      companyId: companiesQuery.data?.[0]?.id ?? "",
      notes: "",
      items: [
        {
          productId: productsQuery.data?.[0]?.id ?? "",
          quantityRequested: 1,
          assortedSizes: "Assorted sizes required for surgery",
        },
      ],
    });
    setModalOpen(true);
  };

  const getStatusBadge = (status: HospitalRequisition["status"]) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="border-warning/30 bg-warning/10 text-warning">
            Pending Prep
          </Badge>
        );
      case "packed":
        return (
          <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
            Packed / Ready
          </Badge>
        );
      case "dispatched":
        return (
          <Badge variant="outline" className="border-brand-cyan/40 bg-brand-cyan/15 text-primary">
            Dispatched
          </Badge>
        );
      case "completed":
        return (
          <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
            Completed
          </Badge>
        );
    }
  };

  if (!hasPermission("hospital-transactions", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view hospital requisitions.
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
          <h1 className="mt-1 text-2xl font-bold text-foreground">Surgery Requisitions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Hospital product requests, surgery dates, consultant surgeons and assorted sizes
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Raise Requisition
          </Button>
        )}
      </div>

      {feedback && (
        <p role="status" className="text-sm font-medium text-success">
          {feedback}
        </p>
      )}

      {/* Directory Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="text-base font-semibold text-foreground">Active Requisitions</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search requisition # or hospital…"
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {requisitionsQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading requisitions…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Requisition #</TableHead>
                  <TableHead>Hospital</TableHead>
                  <TableHead>Surgeon</TableHead>
                  <TableHead>Surgery Date &amp; Procedure</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(requisitionsQuery.data ?? [])
                  .filter(
                    (r) =>
                      !search ||
                      r.requisitionNumber.toLowerCase().includes(search.toLowerCase()) ||
                      r.hospitalName.toLowerCase().includes(search.toLowerCase()) ||
                      r.doctorName.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((req) => (
                    <TableRow key={req.id}>
                      <TableCell className="font-mono font-bold text-primary">
                        {req.requisitionNumber}
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-foreground">{req.hospitalName}</span>
                        <span className="block text-xs text-muted-foreground">
                          {req.companyName}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-foreground">{req.doctorName}</TableCell>
                      <TableCell>
                        <span className="font-semibold text-xs text-foreground block">
                          {req.surgeryType}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                          <Calendar className="size-3" /> Surgery: {req.surgeryDate}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium text-xs">
                        {req.items.length} item line(s) (
                        {req.items.reduce((acc, i) => acc + i.quantityRequested, 0)} units)
                      </TableCell>
                      <TableCell>{getStatusBadge(req.status)}</TableCell>
                      <TableCell className="text-right space-x-1">
                        {canEdit && req.status === "pending" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7"
                            onClick={() => statusMutation.mutate({ id: req.id, status: "packed" })}
                          >
                            Mark Packed
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDetailsModal(req)}
                          title="View Requisition"
                        >
                          <Eye className="size-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Create Requisition Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Raise Hospital Surgery Requisition</DialogTitle>
            <DialogDescription>
              Record surgeon request, hospital details, surgery schedule and assorted implant
              requirements.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values: RequisitionFormValues) =>
              saveMutation.mutate(values),
            )}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="req-hosp">Hospital</Label>
                <Select
                  value={form.watch("hospitalId")}
                  onValueChange={(val) =>
                    form.setValue("hospitalId", val, { shouldValidate: true })
                  }
                >
                  <SelectTrigger id="req-hosp">
                    <SelectValue placeholder="Select Hospital" />
                  </SelectTrigger>
                  <SelectContent>
                    {(hospitalsQuery.data ?? []).map((h) => (
                      <SelectItem key={h.id} value={h.id}>
                        {h.name} ({h.city})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="req-doc">Surgeon / Doctor</Label>
                <Select
                  value={form.watch("doctorId")}
                  onValueChange={(val) => form.setValue("doctorId", val, { shouldValidate: true })}
                >
                  <SelectTrigger id="req-doc">
                    <SelectValue placeholder="Select Doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    {(doctorsQuery.data ?? []).map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="req-proc">Surgery Procedure</Label>
                <Input
                  id="req-proc"
                  placeholder="e.g. Total Hip Arthroplasty (THA)"
                  {...form.register("surgeryType")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="req-surg-date">Scheduled Surgery Date</Label>
                <Input type="date" id="req-surg-date" {...form.register("surgeryDate")} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-comp">Servicing Company</Label>
              <Select
                value={form.watch("companyId")}
                onValueChange={(val) => form.setValue("companyId", val)}
              >
                <SelectTrigger id="req-comp">
                  <SelectValue placeholder="Select Company" />
                </SelectTrigger>
                <SelectContent>
                  {(companiesQuery.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Line Items */}
            <div className="space-y-3 rounded-xl border border-border p-3.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Requested Implants &amp; Assorted Sizes
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    append({
                      productId: productsQuery.data?.[0]?.id ?? "",
                      quantityRequested: 1,
                      assortedSizes: "",
                    })
                  }
                >
                  <Plus className="mr-1 size-3" /> Add Product
                </Button>
              </div>

              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-2 sm:grid-cols-12 items-end rounded-lg border border-border/70 p-2.5 bg-muted/20"
                >
                  <div className="sm:col-span-5 space-y-1">
                    <Label className="text-[11px]">Product</Label>
                    <Select
                      value={form.watch(`items.${index}.productId`)}
                      onValueChange={(val) => form.setValue(`items.${index}.productId`, val)}
                    >
                      <SelectTrigger className="text-xs h-8">
                        <SelectValue placeholder="Select Product" />
                      </SelectTrigger>
                      <SelectContent>
                        {(productsQuery.data ?? []).map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <Label className="text-[11px]">Quantity</Label>
                    <Input
                      type="number"
                      min="1"
                      className="text-xs h-8"
                      {...form.register(`items.${index}.quantityRequested`)}
                    />
                  </div>

                  <div className="sm:col-span-4 space-y-1">
                    <Label className="text-[11px]">Assorted Sizes Note</Label>
                    <Input
                      placeholder="e.g. Sizes 3, 4, 5"
                      className="text-xs h-8"
                      {...form.register(`items.${index}.assortedSizes`)}
                    />
                  </div>

                  <div className="sm:col-span-1 flex justify-center">
                    {fields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-notes">Special Instructions</Label>
              <Input
                id="req-notes"
                placeholder="OT timing, sterilization instructions, or trial set requirements"
                {...form.register("notes")}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Submitting…" : "Submit Surgery Requisition"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Details Modal */}
      {detailsModal && (
        <Dialog open={!!detailsModal} onOpenChange={() => setDetailsModal(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Requisition · {detailsModal.requisitionNumber}</DialogTitle>
              <DialogDescription>
                {detailsModal.surgeryType} for {detailsModal.hospitalName}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Surgeon:</span>
                  <p className="font-semibold text-foreground">{detailsModal.doctorName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Surgery Date:</span>
                  <p className="font-semibold text-foreground">{detailsModal.surgeryDate}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Created At:</span>
                  <p className="font-mono text-foreground">{detailsModal.createdAt}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Status:</span>
                  <div>{getStatusBadge(detailsModal.status)}</div>
                </div>
              </div>
              <div className="border-t border-border pt-2 space-y-1.5">
                <p className="font-semibold text-xs text-foreground">
                  Requested Implants &amp; Sizes:
                </p>
                {detailsModal.items.map((i, idx) => (
                  <div key={idx} className="rounded border border-border/60 p-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-foreground">{i.productName}</span>
                      <span className="font-bold">{i.quantityRequested} pcs</span>
                    </div>
                    {i.assortedSizes && (
                      <span className="text-[11px] text-muted-foreground block mt-0.5">
                        Assortment: {i.assortedSizes}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setDetailsModal(null)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
