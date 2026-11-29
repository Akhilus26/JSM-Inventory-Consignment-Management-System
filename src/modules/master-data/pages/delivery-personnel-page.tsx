import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { createDeliveryPerson, getDeliveryPersonnel } from "@/api/dcms.api";
import { getStockLocations } from "@/api/organisation.api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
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

const schema = z.object({
  employeeCode: z.string().trim().min(2, "Employee code required"),
  name: z.string().trim().min(2, "Full name required"),
  phone: z.string().trim().min(8, "Valid phone number required"),
  email: z.string().email("Valid email required").or(z.literal("")),
  assignedGodownId: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function DeliveryPersonnelPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const personnelQuery = useQuery({
    queryKey: ["delivery-personnel", search],
    queryFn: ({ signal }) => getDeliveryPersonnel({ search }, signal),
  });

  const locationsQuery = useQuery({
    queryKey: ["stock-locations"],
    queryFn: () => getStockLocations(),
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { employeeCode: "", name: "", phone: "", email: "", assignedGodownId: "" },
  });

  const createMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const loc = locationsQuery.data?.find((l) => l.id === values.assignedGodownId);
      return createDeliveryPerson({
        employeeCode: values.employeeCode,
        name: values.name,
        phone: values.phone,
        email: values.email || undefined,
        assignedGodownId: loc?.id,
        assignedGodownName: loc?.name,
        active: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["delivery-personnel"] });
      setOpen(false);
      form.reset();
      toast.success("Delivery personnel added.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Master Data</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground">Delivery Personnel</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage field delivery executives authorized to carry and confirm hospital Delivery
            Challans.
          </p>
        </div>
        <Button type="button" className="h-11 gap-2" onClick={() => setOpen(true)}>
          <Plus className="size-4" /> Add Delivery Person
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, code, or phone…"
          className="h-11 pl-9"
        />
      </div>

      <Card className="soft-shadow">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Assigned Godown</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(personnelQuery.data ?? []).map((dp) => (
                <TableRow key={dp.id}>
                  <TableCell className="font-mono text-xs font-semibold">
                    {dp.employeeCode}
                  </TableCell>
                  <TableCell className="font-medium text-foreground flex items-center gap-2">
                    <UserCheck className="size-4 text-primary" /> {dp.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{dp.phone}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {dp.assignedGodownName ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        dp.active
                          ? "border-success/40 bg-success/10 text-success"
                          : "border-border text-muted-foreground"
                      }
                    >
                      {dp.active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Delivery Person</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="dp-code">Employee Code *</Label>
              <Input id="dp-code" {...form.register("employeeCode")} placeholder="JSM-DLV-05" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dp-name">Full Name *</Label>
              <Input id="dp-name" {...form.register("name")} placeholder="Rakesh Menon" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dp-phone">Phone *</Label>
              <Input id="dp-phone" {...form.register("phone")} placeholder="+91 98470 00000" />
            </div>
            <div className="space-y-2">
              <Label>Assigned Godown</Label>
              <Select
                value={form.watch("assignedGodownId") ?? ""}
                onValueChange={(v) => form.setValue("assignedGodownId", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Optional godown" />
                </SelectTrigger>
                <SelectContent>
                  {(locationsQuery.data ?? []).map((loc) => (
                    <SelectItem key={loc.id} value={loc.id}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
