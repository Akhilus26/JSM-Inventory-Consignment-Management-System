import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Barcode,
  Calendar,
  CheckCircle2,
  CirclePlus,
  Eye,
  FileCheck,
  Plus,
  Printer,
  Search,
  ShieldAlert,
  Trash2,
  Truck,
  UserCheck,
} from "lucide-react";
import {
  getDeliveries,
  createDelivery,
  acknowledgeDelivery,
  getRequisitions,
} from "@/api/hospital-transactions.api";
import { getHospitals, getDoctors, getProducts, getBatches } from "@/api/masters.api";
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
import type { HospitalDeliveryChallan } from "@/types";

const deliveryItemSchema = z.object({
  productId: z.string().min(1, "Select product."),
  batchNumber: z.string().trim().min(2, "Select allocated batch #."),
  quantity: z.coerce.number().min(1, "Qty must be >= 1."),
});

const deliverySchema = z.object({
  requisitionNumber: z.string().optional(),
  hospitalId: z.string().min(1, "Select hospital."),
  doctorId: z.string().min(1, "Select operating doctor."),
  patientName: z.string().trim().min(2, "Enter patient name."),
  hospitalReferenceNumber: z.string().trim().min(2, "Enter hospital reference / MRN / GRN."),
  surgeryDate: z.string().min(1, "Enter surgery date."),
  dispatchDate: z.string().min(1, "Enter dispatch date."),
  deliveryPerson: z.string().trim().min(2, "Enter delivery person name."),
  companyId: z.string().min(1, "Select company."),
  notes: z.string().optional(),
  items: z.array(deliveryItemSchema).min(1, "Add at least one delivery item."),
});

type DeliveryFormValues = z.infer<typeof deliverySchema>;

export function DeliveriesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [ackModal, setAckModal] = useState<HospitalDeliveryChallan | null>(null);
  const [receiverName, setReceiverName] = useState("");
  const [detailsModal, setDetailsModal] = useState<HospitalDeliveryChallan | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("hospital-transactions", "create");
  const canEdit = hasPermission("hospital-transactions", "edit");

  const deliveriesQuery = useQuery({ queryKey: ["deliveries"], queryFn: getDeliveries });
  const companiesQuery = useQuery({ queryKey: ["companies"], queryFn: getCompanies });
  const requisitionsQuery = useQuery({ queryKey: ["requisitions"], queryFn: getRequisitions });
  const hospitalsQuery = useQuery({ queryKey: ["hospitals"], queryFn: () => getHospitals() });
  const doctorsQuery = useQuery({ queryKey: ["doctors"], queryFn: () => getDoctors() });
  const productsQuery = useQuery({ queryKey: ["products"], queryFn: () => getProducts() });
  const batchesQuery = useQuery({ queryKey: ["batches"], queryFn: () => getBatches() });

  const form = useForm<DeliveryFormValues>({
    resolver: zodResolver(deliverySchema),
    defaultValues: {
      requisitionNumber: "",
      hospitalId: "",
      doctorId: "",
      patientName: "",
      hospitalReferenceNumber: "",
      surgeryDate: new Date().toISOString().slice(0, 10),
      dispatchDate: new Date().toISOString().slice(0, 10),
      deliveryPerson: "",
      companyId: "",
      notes: "",
      items: [{ productId: "", batchNumber: "", quantity: 1 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const saveMutation = useMutation({
    mutationFn: async (values: DeliveryFormValues) => {
      const hosp = hospitalsQuery.data?.find((h) => h.id === values.hospitalId);
      const doc = doctorsQuery.data?.find((d) => d.id === values.doctorId);
      const comp = companiesQuery.data?.find((c) => c.id === values.companyId);

      const items = values.items.map((i) => {
        const prod = productsQuery.data?.find((p) => p.id === i.productId);
        return {
          productId: i.productId,
          productName: prod?.name ?? "Product",
          productCode: prod?.code ?? "CODE",
          batchNumber: i.batchNumber,
          quantity: i.quantity,
          unit: prod?.unit ?? "PCS",
        };
      });

      return createDelivery({
        requisitionNumber: values.requisitionNumber,
        hospitalId: values.hospitalId,
        hospitalName: hosp?.name ?? "Hospital",
        doctorId: values.doctorId,
        doctorName: doc?.name ?? "Doctor",
        patientName: values.patientName,
        hospitalReferenceNumber: values.hospitalReferenceNumber,
        surgeryDate: values.surgeryDate,
        dispatchDate: values.dispatchDate,
        deliveryPerson: values.deliveryPerson,
        companyId: values.companyId,
        companyName: comp?.name ?? "",
        status: "in-transit",
        notes: values.notes,
        items,
      });
    },
    onSuccess: (res) => {
      setModalOpen(false);
      setFeedback(`Delivery Challan ${res.challanNumber} issued successfully.`);
      queryClient.invalidateQueries({ queryKey: ["deliveries"] });
    },
  });

  const ackMutation = useMutation({
    mutationFn: async ({ id, receiver }: { id: string; receiver: string }) => {
      return acknowledgeDelivery(id, receiver);
    },
    onSuccess: (res) => {
      setAckModal(null);
      setFeedback(`Challan ${res.challanNumber} acknowledged by hospital.`);
      queryClient.invalidateQueries({ queryKey: ["deliveries"] });
    },
  });

  const openCreate = () => {
    form.reset({
      requisitionNumber: requisitionsQuery.data?.[0]?.requisitionNumber ?? "",
      hospitalId: hospitalsQuery.data?.[0]?.id ?? "",
      doctorId: doctorsQuery.data?.[0]?.id ?? "",
      patientName: "",
      hospitalReferenceNumber: "",
      surgeryDate: new Date().toISOString().slice(0, 10),
      dispatchDate: new Date().toISOString().slice(0, 10),
      deliveryPerson: "",
      companyId: companiesQuery.data?.[0]?.id ?? "",
      notes: "",
      items: [
        {
          productId: productsQuery.data?.[0]?.id ?? "",
          batchNumber: batchesQuery.data?.[0]?.batchNumber ?? "LOT-2025-1049",
          quantity: 2,
        },
      ],
    });
    setModalOpen(true);
  };

  const getStatusBadge = (status: HospitalDeliveryChallan["status"]) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="border-warning/30 bg-warning/10 text-warning">
            Pending Dispatch
          </Badge>
        );
      case "in-transit":
        return (
          <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
            <Truck className="mr-1 size-3" /> In Transit
          </Badge>
        );
      case "delivered":
        return (
          <Badge variant="outline" className="border-brand-cyan/40 bg-brand-cyan/15 text-primary">
            Delivered
          </Badge>
        );
      case "acknowledged":
        return (
          <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
            <CheckCircle2 className="mr-1 size-3" /> Acknowledged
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
          Your role does not include permission to view delivery challans.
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
          <h1 className="mt-1 text-2xl font-bold text-foreground">Deliveries &amp; Challans</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Hospital deliveries, delivery challans (DC), scan-out batches and OT counter
            acknowledgement
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Issue Delivery Challan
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
          <h2 className="text-base font-semibold text-foreground">Delivery Challans</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search challan # or hospital…"
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {deliveriesQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading deliveries…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Challan #</TableHead>
                  <TableHead>Hospital</TableHead>
                  <TableHead>Patient &amp; MRN/GRN</TableHead>
                  <TableHead>Operating Surgeon</TableHead>
                  <TableHead>Surgery Date</TableHead>
                  <TableHead>Items / Batches</TableHead>
                  <TableHead>Delivery Staff</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(deliveriesQuery.data ?? [])
                  .filter(
                    (d) =>
                      !search ||
                      d.challanNumber.toLowerCase().includes(search.toLowerCase()) ||
                      d.hospitalName.toLowerCase().includes(search.toLowerCase()) ||
                      d.patientName?.toLowerCase().includes(search.toLowerCase()) ||
                      d.hospitalReferenceNumber?.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((del) => (
                    <TableRow key={del.id}>
                      <TableCell className="font-mono font-bold text-primary">
                        {del.challanNumber}
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-foreground">{del.hospitalName}</span>
                        <span className="block text-xs text-muted-foreground">
                          {del.companyName}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-foreground">{del.patientName || "—"}</span>
                        <span className="block font-mono text-xs text-muted-foreground">
                          {del.hospitalReferenceNumber || "Ref: —"}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-foreground">{del.doctorName}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {del.surgeryDate}
                      </TableCell>
                      <TableCell className="font-medium text-xs">
                        {del.items.length} item(s) (
                        {del.items.reduce((acc, i) => acc + i.quantity, 0)} units)
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {del.deliveryPerson}
                      </TableCell>
                      <TableCell>{getStatusBadge(del.status)}</TableCell>
                      <TableCell className="text-right space-x-1">
                        {canEdit && del.status === "in-transit" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7"
                            onClick={() => {
                              setReceiverName("Sister In-Charge (OT)");
                              setAckModal(del);
                            }}
                          >
                            <UserCheck className="mr-1 size-3" /> Acknowledge
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDetailsModal(del)}
                          title="View Challan Details"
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

      {/* Create Delivery Challan Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Issue Delivery Challan (DC)</DialogTitle>
            <DialogDescription>
              Assign batches and generate outward delivery challan for surgery consignment.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values: DeliveryFormValues) =>
              saveMutation.mutate(values),
            )}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="del-hosp">Hospital</Label>
                <Select
                  value={form.watch("hospitalId")}
                  onValueChange={(val) =>
                    form.setValue("hospitalId", val, { shouldValidate: true })
                  }
                >
                  <SelectTrigger id="del-hosp">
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
                <Label htmlFor="del-doc">Surgeon / Doctor</Label>
                <Select
                  value={form.watch("doctorId")}
                  onValueChange={(val) => form.setValue("doctorId", val, { shouldValidate: true })}
                >
                  <SelectTrigger id="del-doc">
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

            {/* Patient & Hospital Record Reference */}
            <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-primary/20 bg-primary/5 p-3">
              <div className="space-y-1.5">
                <Label htmlFor="del-patient" className="text-xs font-semibold text-primary">
                  Patient Name *
                </Label>
                <Input
                  id="del-patient"
                  placeholder="e.g. Smt. Lakshmi Devi"
                  {...form.register("patientName")}
                />
                {form.formState.errors.patientName && (
                  <p className="text-xs text-destructive">{form.formState.errors.patientName.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="del-ref" className="text-xs font-semibold text-primary">
                  Hospital Reference / MRN / GRN # *
                </Label>
                <Input
                  id="del-ref"
                  placeholder="e.g. MRN-2026-9912 or IP-4401"
                  {...form.register("hospitalReferenceNumber")}
                />
                {form.formState.errors.hospitalReferenceNumber && (
                  <p className="text-xs text-destructive">{form.formState.errors.hospitalReferenceNumber.message}</p>
                )}
              </div>
              <p className="col-span-full text-[11px] text-muted-foreground">
                Mandatory non-clinical reference for hospital surgery traceability. Diagnostic or medical records are not stored.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="del-date">Surgery Date</Label>
                <Input type="date" id="del-date" {...form.register("surgeryDate")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="del-disp-date">Dispatch Date</Label>
                <Input type="date" id="del-disp-date" {...form.register("dispatchDate")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="del-person">Delivery Person</Label>
                <Input id="del-person" {...form.register("deliveryPerson")} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="del-comp">Billing Company</Label>
              <Select
                value={form.watch("companyId")}
                onValueChange={(val) => form.setValue("companyId", val)}
              >
                <SelectTrigger id="del-comp">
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

            {/* Line items with batch allocation */}
            <div className="space-y-3 rounded-xl border border-border p-3.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Challan Batches Allocated
                </Label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1 border-primary/30 text-primary"
                    onClick={() => {
                      const avail = (batchesQuery.data ?? []).filter((b) => b.quantity > 0);
                      if (avail.length > 0) {
                        const randomBatch = avail[Math.floor(Math.random() * avail.length)];
                        if (randomBatch) {
                          append({
                            productId: randomBatch.productId,
                            batchNumber: randomBatch.batchNumber,
                            quantity: 1,
                          });
                          setFeedback(`Scanned barcode: Added batch ${randomBatch.batchNumber} (${randomBatch.productName}).`);
                        }
                      }
                    }}
                  >
                    <Barcode className="size-3.5" /> Scan Barcode
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      append({
                        productId: productsQuery.data?.[0]?.id ?? "",
                        batchNumber: batchesQuery.data?.[0]?.batchNumber ?? "",
                        quantity: 1,
                      })
                    }
                  >
                    <Plus className="mr-1 size-3" /> Add Item
                  </Button>
                </div>
              </div>

              {fields.map((field, index) => {
                const currentProdId = form.watch(`items.${index}.productId`);
                const availableBatches = (batchesQuery.data ?? []).filter(
                  (b) => b.productId === currentProdId && b.status !== "expired",
                );

                return (
                  <div
                    key={field.id}
                    className="grid gap-2 sm:grid-cols-12 items-end rounded-lg border border-border/70 p-2.5 bg-muted/20"
                  >
                    <div className="sm:col-span-5 space-y-1">
                      <Label className="text-[11px]">Product</Label>
                      <Select
                        value={currentProdId}
                        onValueChange={(val) => {
                          form.setValue(`items.${index}.productId`, val);
                          const b = batchesQuery.data?.find((x) => x.productId === val);
                          if (b) form.setValue(`items.${index}.batchNumber`, b.batchNumber);
                        }}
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

                    <div className="sm:col-span-5 space-y-1">
                      <Label className="text-[11px]">Allocated Batch #</Label>
                      <Select
                        value={form.watch(`items.${index}.batchNumber`)}
                        onValueChange={(val) => form.setValue(`items.${index}.batchNumber`, val)}
                      >
                        <SelectTrigger className="text-xs h-8 font-mono">
                          <SelectValue placeholder="Select Batch" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableBatches.map((b) => (
                            <SelectItem key={b.id} value={b.batchNumber}>
                              {b.batchNumber} (Exp: {b.expiryDate} · {b.quantity} pcs)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="sm:col-span-1 space-y-1">
                      <Label className="text-[11px]">Qty</Label>
                      <Input
                        type="number"
                        min="1"
                        className="text-xs h-8"
                        {...form.register(`items.${index}.quantity`)}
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
                );
              })}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Generating DC…" : "Generate Challan & Dispatch"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Acknowledge Modal */}
      {ackModal && (
        <Dialog open={!!ackModal} onOpenChange={() => setAckModal(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Hospital Delivery Acknowledgement</DialogTitle>
              <DialogDescription>
                Confirm receipt of challan {ackModal.challanNumber} at {ackModal.hospitalName}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-2">
                <Label htmlFor="ack-person">
                  Acknowledged By (Staff / Nurse / Store In-charge)
                </Label>
                <Input
                  id="ack-person"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  placeholder="e.g. Sister Mini (OT In-charge)"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAckModal(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => ackMutation.mutate({ id: ackModal.id, receiver: receiverName })}
                disabled={ackMutation.isPending || !receiverName.trim()}
              >
                {ackMutation.isPending ? "Confirming…" : "Confirm Acknowledgement"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Details View Modal */}
      {detailsModal && (
        <Dialog open={!!detailsModal} onOpenChange={() => setDetailsModal(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Challan Summary · {detailsModal.challanNumber}</DialogTitle>
              <DialogDescription>
                Issued to {detailsModal.hospitalName} for {detailsModal.doctorName}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Patient Name:</span>
                  <p className="font-semibold text-foreground">{detailsModal.patientName || "—"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Hospital Record (MRN/GRN):</span>
                  <p className="font-mono font-semibold text-foreground">
                    {detailsModal.hospitalReferenceNumber || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Dispatched Date:</span>
                  <p className="font-semibold text-foreground">{detailsModal.dispatchDate}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Delivery Person:</span>
                  <p className="font-semibold text-foreground">{detailsModal.deliveryPerson}</p>
                </div>
                {detailsModal.acknowledgedBy && (
                  <div className="col-span-2 rounded bg-success/10 p-2 text-success">
                    Acknowledged by {detailsModal.acknowledgedBy} at {detailsModal.acknowledgedAt}
                  </div>
                )}
              </div>
              <div className="border-t border-border pt-2 space-y-1.5">
                <p className="font-semibold text-xs text-foreground">Dispatched Items:</p>
                {detailsModal.items.map((i, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded border border-border/60 p-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-foreground">{i.productName}</span>
                      <span className="block font-mono text-[11px] text-muted-foreground">
                        Batch: {i.batchNumber}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-foreground">
                      {i.quantity} {i.unit}
                    </span>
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
