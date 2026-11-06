import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CirclePlus, Edit2, Phone, Mail, Search, ShieldAlert, Stethoscope } from "lucide-react";
import { getDoctors, getHospitals, createDoctor, updateDoctor } from "@/api/masters.api";
import type { Doctor } from "@/types";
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

const doctorSchema = z.object({
  name: z.string().trim().min(2, "Enter doctor name."),
  specialty: z.string().trim().min(2, "Enter specialty (e.g. Joint Replacement)."),
  hospitalId: z.string().min(1, "Select hospital association."),
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
});

type DoctorFormValues = z.infer<typeof doctorSchema>;

export function DoctorsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [hospitalFilter, setHospitalFilter] = useState("all");
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canCreate = hasPermission("doctors", "create") || hasPermission("hospitals", "create");
  const canEdit = hasPermission("doctors", "edit") || hasPermission("hospitals", "edit");

  const doctorsQuery = useQuery({ queryKey: ["doctors"], queryFn: () => getDoctors() });
  const hospitalsQuery = useQuery({ queryKey: ["hospitals"], queryFn: () => getHospitals() });

  const form = useForm<DoctorFormValues>({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      name: "",
      specialty: "Joint Replacement & Arthroplasty",
      hospitalId: "",
      phone: "",
      email: "",
    },
  });

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (doctorsQuery.data ?? []).filter((d) => {
      const matchSearch =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        (d.hospitalName && d.hospitalName.toLowerCase().includes(q));
      const matchHosp = hospitalFilter === "all" || d.hospitalId === hospitalFilter;
      return matchSearch && matchHosp;
    });
  }, [search, hospitalFilter, doctorsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async (values: DoctorFormValues) => {
      const hosp = hospitalsQuery.data?.find((h) => h.id === values.hospitalId);
      if (editing) {
        return updateDoctor(editing.id, {
          ...values,
          hospitalName: hosp?.name ?? editing.hospitalName,
        });
      }
      return createDoctor({
        ...values,
        hospitalName: hosp?.name ?? "Hospital Association",
        active: true,
      });
    },
    onSuccess: () => {
      setFormOpen(false);
      setEditing(null);
      setFeedback(editing ? "Doctor record updated." : "New surgeon/doctor added.");
      queryClient.invalidateQueries({ queryKey: ["doctors"] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    form.reset({
      name: "",
      specialty: "Joint Replacement & Arthroplasty",
      hospitalId: hospitalsQuery.data?.[0]?.id ?? "",
      phone: "",
      email: "",
    });
    setFormOpen(true);
  };

  const openEdit = (d: Doctor) => {
    setEditing(d);
    form.reset({
      name: d.name,
      specialty: d.specialty,
      hospitalId: d.hospitalId,
      phone: d.phone ?? "",
      email: d.email ?? "",
    });
    setFormOpen(true);
  };

  if (!hasPermission("doctors", "view") && !hasPermission("hospitals", "view")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-warning" />
        <h1 className="mt-4 text-xl font-bold text-foreground">No access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role does not include permission to view doctor masters.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Master Management</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Doctors &amp; Surgeons</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consultant surgeons, orthopaedic specialists and hospital associations
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreate}>
            <CirclePlus className="size-4" /> Add Doctor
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
          <h2 className="text-base font-semibold text-foreground">Surgeon Directory</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or specialty…"
                className="pl-9 text-xs"
              />
            </div>
            <Select value={hospitalFilter} onValueChange={setHospitalFilter}>
              <SelectTrigger className="w-52 text-xs">
                <SelectValue placeholder="Hospital filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Hospitals</SelectItem>
                {(hospitalsQuery.data ?? []).map((h) => (
                  <SelectItem key={h.id} value={h.id}>
                    {h.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {doctorsQuery.isPending ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading doctors…</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Surgeon / Doctor</TableHead>
                  <TableHead>Specialty</TableHead>
                  <TableHead>Hospital Association</TableHead>
                  <TableHead>Contact Phone / Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDoctors.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                          <Stethoscope className="size-4" />
                        </span>
                        <div>
                          <span className="font-semibold text-foreground">{doc.name}</span>
                          <span className="block text-xs text-muted-foreground">
                            {doc.email ?? "—"}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {doc.specialty}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm font-medium text-foreground">
                      {doc.hospitalName}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {doc.phone ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          doc.active
                            ? "border-success/30 bg-success/10 text-success"
                            : "border-border bg-muted text-muted-foreground"
                        }
                      >
                        {doc.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(doc)}
                          title="Edit Doctor"
                        >
                          <Edit2 className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {filteredDoctors.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-28 text-center text-muted-foreground">
                      No doctors found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Doctor Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Doctor" : "Add Doctor / Surgeon"}</DialogTitle>
            <DialogDescription>
              Record doctor details and hospital association for surgery requisitions.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          >
            <div className="space-y-2">
              <Label htmlFor="doc-name">Doctor Name &amp; Qualifications</Label>
              <Input
                id="doc-name"
                placeholder="e.g. Dr. Prem Kumar, MS (Ortho)"
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="doc-spec">Specialty / Department</Label>
              <Input
                id="doc-spec"
                placeholder="e.g. Joint Replacement & Arthroplasty"
                {...form.register("specialty")}
              />
              {form.formState.errors.specialty && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.specialty.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="doc-hosp">Hospital Association</Label>
              <Select
                value={form.watch("hospitalId")}
                onValueChange={(val) => form.setValue("hospitalId", val, { shouldValidate: true })}
              >
                <SelectTrigger id="doc-hosp">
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
              {form.formState.errors.hospitalId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.hospitalId.message}
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="doc-phone">Phone (Optional)</Label>
                <Input id="doc-phone" placeholder="+91 94471 11223" {...form.register("phone")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="doc-email">Email (Optional)</Label>
                <Input
                  id="doc-email"
                  type="email"
                  placeholder="surgeon@hospital.org"
                  {...form.register("email")}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Create doctor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
