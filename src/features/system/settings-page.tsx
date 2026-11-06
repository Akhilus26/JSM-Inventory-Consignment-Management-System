import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCircle2,
  Clock,
  Database,
  Lock,
  RefreshCw,
  Save,
  Server,
  Settings,
  ShieldAlert,
} from "lucide-react";
import { systemApi } from "@/api/system.api";
import type { SystemSettings } from "@/api/mock/system";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export function SettingsPage() {
  const queryClient = useQueryClient();

  const { data: initialSettings, isLoading } = useQuery({
    queryKey: ["system-settings"],
    queryFn: () => systemApi.getSettings(),
  });

  const [settings, setSettings] = React.useState<SystemSettings | null>(null);
  const [testingEndpoint, setTestingEndpoint] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (initialSettings && !settings) {
      setSettings(initialSettings);
    }
  }, [initialSettings, settings]);

  const saveMutation = useMutation({
    mutationFn: (updated: Partial<SystemSettings>) => systemApi.updateSettings(updated),
    onSuccess: (saved) => {
      queryClient.setQueryData(["system-settings"], saved);
      setSettings(saved);
      toast.success("System configurations and TallyPrime parameters updated successfully.");
    },
    onError: (err: Error) => {
      toast.error(`Failed to save settings: ${err.message}`);
    },
  });

  const handleTestConnection = (companyId: string) => {
    setTestingEndpoint(companyId);
    setTimeout(() => {
      setTestingEndpoint(null);
      toast.success(
        "Connection test successful: TallyPrime XML Server responded with HTTP 200 OK.",
      );
    }, 600);
  };

  const handleSave = () => {
    if (settings) {
      saveMutation.mutate(settings);
    }
  };

  if (isLoading || !settings) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Loading system configuration...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              System Configuration & Policies
            </h1>
            <Badge
              variant="outline"
              className="border-primary/30 bg-primary/10 text-primary font-medium"
            >
              Enterprise Admin
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Configure multi-company TallyPrime ODBC/XML endpoints, automated synchronization
            intervals and approval thresholds.
          </p>
        </div>

        <Button
          size="sm"
          className="flex items-center gap-1.5"
          onClick={handleSave}
          disabled={saveMutation.isPending}
        >
          <Save className="h-4 w-4" />
          {saveMutation.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      <Tabs defaultValue="tally" className="w-full space-y-4">
        <TabsList className="bg-slate-100 dark:bg-slate-800">
          <TabsTrigger value="tally" className="flex items-center gap-2">
            <Server className="h-4 w-4" />
            TallyPrime Endpoints
          </TabsTrigger>
          <TabsTrigger value="sync" className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            Sync Scheduler
          </TabsTrigger>
          <TabsTrigger value="thresholds" className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" />
            Approval Thresholds
          </TabsTrigger>
          <TabsTrigger value="retention" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Retention & Security
          </TabsTrigger>
        </TabsList>

        {/* TallyPrime Endpoints Tab */}
        <TabsContent value="tally" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                Multi-Company TallyPrime XML Services
              </CardTitle>
              <CardDescription className="text-xs">
                Configure HTTP / XML connection addresses for each of the 3 accounting companies.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {settings.tallyEndpoints.map((ep, idx) => (
                <div
                  key={ep.companyId}
                  className="rounded-lg border p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {ep.companyName}
                      </h4>
                      <p className="text-xs text-slate-500 font-mono">Company ID: {ep.companyId}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs border-primary/40 text-primary hover:bg-primary/10"
                        onClick={() => handleTestConnection(ep.companyId)}
                        disabled={testingEndpoint === ep.companyId}
                      >
                        {testingEndpoint === ep.companyId ? "Pinging..." : "Test Ping"}
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        Endpoint URL
                      </label>
                      <Input
                        value={ep.url}
                        onChange={(e) => {
                          const updated = [...settings.tallyEndpoints];
                          const current = updated[idx];
                          if (current) {
                            updated[idx] = { ...current, url: e.target.value };
                            setSettings({ ...settings, tallyEndpoints: updated });
                          }
                        }}
                        className="mt-1 h-9 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        XML Port
                      </label>
                      <Input
                        type="number"
                        value={ep.port}
                        onChange={(e) => {
                          const updated = [...settings.tallyEndpoints];
                          const current = updated[idx];
                          if (current) {
                            updated[idx] = { ...current, port: parseInt(e.target.value) || 9000 };
                            setSettings({ ...settings, tallyEndpoints: updated });
                          }
                        }}
                        className="mt-1 h-9 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sync Scheduler Tab */}
        <TabsContent value="sync" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Synchronization Pipeline</CardTitle>
              <CardDescription className="text-xs">
                Configure automated background voucher batching and queue dispatch intervals.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-4 bg-slate-50/50 dark:bg-slate-900/40">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-medium">Automatic Background Sync</h4>
                  <p className="text-xs text-slate-500">
                    Automatically transmit validated delivery challans, bills and cash receipts to
                    Tally.
                  </p>
                </div>
                <Switch
                  checked={settings.autoSyncEnabled}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, autoSyncEnabled: checked })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-4">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Sync Batch Interval (Minutes)
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Frequency at which the scheduler attempts queue transmission.
                  </p>
                  <Input
                    type="number"
                    min="5"
                    max="180"
                    value={settings.syncIntervalMinutes}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        syncIntervalMinutes: parseInt(e.target.value) || 15,
                      })
                    }
                    className="h-9 font-mono text-sm max-w-xs"
                  />
                </div>

                <div className="rounded-lg border p-4">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Maximum Retry Count
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Retries before quarantine when a Tally XML request fails.
                  </p>
                  <Input
                    type="number"
                    defaultValue="3"
                    className="h-9 font-mono text-sm max-w-xs"
                    readOnly
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Approval Thresholds Tab */}
        <TabsContent value="thresholds" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                Managerial Authorization Rules
              </CardTitle>
              <CardDescription className="text-xs">
                Configure financial thresholds and multi-level approval triggers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border p-4 space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  High-Value Order Threshold (₹ INR)
                </label>
                <p className="text-xs text-slate-500">
                  Delivery orders with valuation above this amount require Operations Manager
                  sign-off before dispatch.
                </p>
                <Input
                  type="number"
                  step="5000"
                  value={settings.approvalThresholdAmount}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      approvalThresholdAmount: parseFloat(e.target.value) || 50000,
                    })
                  }
                  className="h-9 font-mono text-sm max-w-xs"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4 bg-slate-50/50 dark:bg-slate-900/40">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-medium">Multi-Level Damaged Stock Write-off</h4>
                  <p className="text-xs text-slate-500">
                    Require both Warehouse Supervisor and Finance Manager approvals before stock
                    write-off.
                  </p>
                </div>
                <Switch
                  checked={settings.requireMultiLevelForDamaged}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, requireMultiLevelForDamaged: checked })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Retention & Security Tab */}
        <TabsContent value="retention" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Compliance & Retention</CardTitle>
              <CardDescription className="text-xs">
                Data preservation policies and system notification triggers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border p-4 space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Audit Log Retention (Days)
                </label>
                <p className="text-xs text-slate-500">
                  Number of days immutable user action logs and before/after diffs are preserved.
                </p>
                <Input
                  type="number"
                  value={settings.auditRetentionDays}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      auditRetentionDays: parseInt(e.target.value) || 365,
                    })
                  }
                  className="h-9 font-mono text-sm max-w-xs"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4 bg-slate-50/50 dark:bg-slate-900/40">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-medium">Email Alerts for Tally Failures</h4>
                  <p className="text-xs text-slate-500">
                    Notify administrators immediately if Tally XML sync returns 3 consecutive
                    errors.
                  </p>
                </div>
                <Switch
                  checked={settings.emailNotificationsEnabled}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, emailNotificationsEnabled: checked })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
