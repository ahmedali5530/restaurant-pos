import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useDB } from "@/api/db/db.ts";
import { Tables } from "@/api/db/tables.ts";
import { DEFAULT_LOYALTY_PROGRAM, type LoyaltyProgram } from "@/api/model/loyalty.ts";
import { Input } from "@/components/common/input/input.tsx";
import { Switch } from "@/components/common/input/switch.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { ReactSelect } from "@/components/common/input/custom.react.select.tsx";
import { toRecordId } from "@/lib/utils.ts";
import { posStore } from "@/infrastructure/pos-store/pos-store.ts";
import { asPoints } from "@/lib/loyalty/points.ts";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";

export const LoyaltyProgramPanel = () => {
  const { t } = useTranslation(["loyalty", "common"]);
  const db = useDB();
  const { protectAction } = useSecurity();
  const [program, setProgram] = useState<LoyaltyProgram>(DEFAULT_LOYALTY_PROGRAM);
  const [saving, setSaving] = useState(false);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string; points?: number }>>([]);
  const [adjustCustomer, setAdjustCustomer] = useState<{ label: string; value: string } | null>(null);
  const [adjustPoints, setAdjustPoints] = useState("");
  const [adjustReason, setAdjustReason] = useState("");

  const load = async () => {
    const [rows] = await db.query(`SELECT * FROM ${Tables.loyalty_programs} LIMIT 1`);
    const row = Array.isArray(rows) ? rows[0] : null;
    setProgram({ ...DEFAULT_LOYALTY_PROGRAM, ...(row ?? {}) });
    const [customerRows] = await db.query(`SELECT id, name, points FROM ${Tables.customers} ORDER BY name`);
    setCustomers(Array.isArray(customerRows) ? customerRows : []);
  };

  useEffect(() => {
    void load().catch((error) => toast.error(error instanceof Error ? error.message : String(error)));
  }, []);

  const save = () => {
    protectAction(async () => {
      setSaving(true);
      try {
        const payload = {
          name: program.name || "Loyalty",
          earn_points_per_currency: Number(program.earn_points_per_currency) || 0,
          min_redeem_points: asPoints(program.min_redeem_points),
          card_prefix: String(program.card_prefix || "LC"),
          google_review_url: program.google_review_url || null,
          is_active: program.is_active !== false,
        };
        if (program.id && String(program.id).includes(":")) {
          await db.merge(toRecordId(program.id), payload);
        } else {
          await db.create(Tables.loyalty_programs, payload);
        }
        await posStore.upsertCatalogRecords("loyalty_program", [{ ...program, ...payload, id: program.id || "loyalty_program:default" }]);
        toast.success(t("program.saved"));
        await load();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : String(error));
      } finally {
        setSaving(false);
      }
    }, {
      module: "loyalty.program.update",
      description: getAccessRuleChildLabel("loyalty.program.update"),
    });
  };

  const adjust = () => {
    protectAction(async () => {
      if (!adjustCustomer?.value) return;
      const delta = Math.trunc(Number(adjustPoints));
      if (!delta) {
        toast.error(t("program.adjustNeedPoints"));
        return;
      }
      try {
        const customer = customers.find((row) => String(row.id) === adjustCustomer.value);
        const next = asPoints(customer?.points) + delta;
        if (next < 0) {
          toast.error(t("program.adjustNegative"));
          return;
        }
        await db.merge(toRecordId(adjustCustomer.value), { points: next });
        await db.create(Tables.loyalty_transactions, {
          customer: toRecordId(adjustCustomer.value),
          type: "adjust",
          points: delta,
          balance_after: next,
          description: adjustReason || t("program.manualAdjust"),
        });
        await posStore.updateCustomer({ id: adjustCustomer.value, name: customer?.name || "", points: next });
        toast.success(t("program.adjusted"));
        setAdjustPoints("");
        setAdjustReason("");
        await load();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : String(error));
      }
    }, {
      module: "loyalty.program.update",
      description: getAccessRuleChildLabel("loyalty.program.update"),
    });
  };

  return (
    <div className="flex flex-col gap-5" data-testid="loyalty-program">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <Input label={t("program.earnRate")} type="number" value={program.earn_points_per_currency} onChange={(e) => setProgram((prev) => ({ ...prev, earn_points_per_currency: Number(e.target.value) }))} />
        </div>
        <div>
          <Input label={t("program.minRedeem")} type="number" value={program.min_redeem_points} onChange={(e) => setProgram((prev) => ({ ...prev, min_redeem_points: Number(e.target.value) }))} />
        </div>
        <div>
          <Input label={t("program.cardPrefix")} value={program.card_prefix} onChange={(e) => setProgram((prev) => ({ ...prev, card_prefix: e.target.value }))} />
        </div>
        <div>
          <Input label={t("program.googleReview")} value={program.google_review_url ?? ""} onChange={(e) => setProgram((prev) => ({ ...prev, google_review_url: e.target.value }))} />
        </div>
      </div>
      <div>
        <Switch checked={program.is_active !== false} onChange={(e) => setProgram((prev) => ({ ...prev, is_active: e.target.checked }))}>
          {t("program.active")}
        </Switch>
      </div>
      <div>
        <Button variant="primary" filled isLoading={saving} onClick={save} data-testid="loyalty-save-program">
          {t("common:actions.save")}
        </Button>
      </div>

      <div className="border-t border-border pt-4">
        <h3 className="mb-3 font-semibold">{t("program.adjustTitle")}</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="form-label">{t("tabs.customers")}</label>
            <ReactSelect
              value={adjustCustomer}
              onChange={setAdjustCustomer}
              options={customers.map((row) => ({ label: `${row.name} (${asPoints(row.points)})`, value: String(row.id) }))}
            />
          </div>
          <div>
            <Input label={t("program.adjustPoints")} type="number" value={adjustPoints} onChange={(e) => setAdjustPoints(e.target.value)} />
          </div>
          <div>
            <Input label={t("program.adjustReason")} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} />
          </div>
        </div>
        <div className="mt-3">
          <Button variant="primary" onClick={adjust}>{t("program.applyAdjust")}</Button>
        </div>
      </div>
    </div>
  );
};
