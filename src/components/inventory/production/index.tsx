import {useState} from "react";
import {useTranslation} from "react-i18next";
import {Button} from "@/components/common/input/button.tsx";
import {ProductionForm} from "@/components/inventory/production/form.tsx";
import { PlusIcon } from "@phosphor-icons/react";

export const InventoryProduction = () => {
  const {t} = useTranslation("inventory");
  const [formOpen, setFormOpen] = useState(false);

  return (
    <div>
      <div className="max-w-2xl">
        <h2 className="text-xl font-semibold mb-2">{t("production.runProduction")}</h2>
        <p className="text-muted mb-4">{t("production.runProductionHint")}</p>
        <Button variant="primary" icon={PlusIcon} data-testid="inventory-add-production" onClick={() => setFormOpen(true)}>
          {t("production.startBatch")}
        </Button>
      </div>

      {formOpen && (
        <ProductionForm
          open
          onClose={() => setFormOpen(false)}
        />
      )}
    </div>
  );
};
