import type { AuditLogEntry, SystemSettings } from "@/types";
import {
  mockAuditLogs,
  mockSystemSettings,
} from "./mock/system";

class SystemApi {
  private auditLogs: AuditLogEntry[] = [...mockAuditLogs];
  private settings: SystemSettings = { ...mockSystemSettings };

  async getAuditLogs(params?: {
    module?: string;
    action?: string;
    search?: string;
  }): Promise<AuditLogEntry[]> {
    await new Promise((r) => setTimeout(r, 70));
    return this.auditLogs.filter((log) => {
      if (params?.module && params.module !== "all" && log.module !== params.module) {
        return false;
      }
      if (params?.action && params.action !== "all" && log.action !== params.action) {
        return false;
      }
      if (params?.search && params.search.trim()) {
        const q = params.search.toLowerCase();
        const mUser = log.userName.toLowerCase().includes(q);
        const mDesc = log.description.toLowerCase().includes(q);
        const mEntity = log.entityId.toLowerCase().includes(q);
        const mIp = log.ipAddress.includes(q);
        if (!mUser && !mDesc && !mEntity && !mIp) return false;
      }
      return true;
    });
  }

  async getSettings(): Promise<SystemSettings> {
    await new Promise((r) => setTimeout(r, 60));
    return { ...this.settings };
  }

  async updateSettings(updates: Partial<SystemSettings>): Promise<SystemSettings> {
    await new Promise((r) => setTimeout(r, 120));
    this.settings = {
      ...this.settings,
      ...updates,
    };
    return { ...this.settings };
  }
}

export const systemApi = new SystemApi();

