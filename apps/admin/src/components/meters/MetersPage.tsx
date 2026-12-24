import { useState } from "react";
import { Plus } from "lucide-react";
import type { Meter } from "shared";
import { Button } from "../ui/button";
import { MetersTable } from "./MetersTable";
import { ProvisionMeterDialog } from "./ProvisionMeterDialog";

export function MetersPage({ meters, onRefresh }: { meters: Meter[]; onRefresh: () => void }) {
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setDialogOpen(true)}>
          <Plus size={16} />
          Provision Meter
        </Button>
      </div>

      <MetersTable meters={meters} />

      <ProvisionMeterDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onProvisioned={onRefresh}
      />
    </div>
  );
}
