import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {Link} from "react-router";
import {useTranslation} from "react-i18next";
import {useAtomValue} from "jotai";
import {toast} from "sonner";
import {Button} from "@/components/common/input/button.tsx";
import {Textarea} from "@/components/common/input/textarea.tsx";
import {Modal} from "@/components/common/react-aria/modal.tsx";
import {Dropdown, DropdownItem, DropdownSeparator} from "@/components/common/react-aria/dropdown.tsx";
import {CustomerForm} from "@/components/settings/customers/customer.form.tsx";
import {CustomerAnalyticsDossier} from "@/components/customers/customer.analytics.dossier.tsx";
import {getCustomerSales, type CustomerAnalyticsRow} from "@/api/reports/sales/customers.ts";
import {
  attachWhatsappConversationCustomer,
  blockWhatsappConversation,
  fetchChannelConfig,
  fetchWhatsappConversationMessages,
  fetchWhatsappConversations,
  markWhatsappConversationRead,
  replyWhatsappConversation,
  takeWhatsappConversation,
  type WhatsappConversation,
  type WhatsappConversationOrder,
  type WhatsappMessage,
} from "@/lib/notifications/channel.client.ts";
import {sectionChildPath, INTEGRATIONS} from "@/routes/posr.ts";
import {formatDateTime} from "@/lib/datetime.ts";
import {useDB} from "@/api/db/db.ts";
import {Tables} from "@/api/db/tables.ts";
import {toRecordId} from "@/lib/utils.ts";
import {appPage} from "@/store/jotai.ts";
import {useAllowedModules} from "@/hooks/useAllowedModules.ts";
import {moduleMatchCandidates} from "@/lib/access.rules.ts";
import {useSecurity} from "@/hooks/useSecurity.ts";
import {getAccessRuleChildLabel} from "@/lib/access.rules.i18n.ts";
import type {Customer} from "@/api/model/customer.ts";
import { DotsThreeVerticalIcon, LockOpenIcon, ProhibitIcon, UserIcon, UserPlusIcon } from "@phosphor-icons/react";

const POLL_MS = 4000;

const digitsOf = (value: unknown) => String(value ?? "").replace(/\D/g, "");

const phonesMatch = (left: unknown, right: unknown) => {
  const a = digitsOf(left);
  const b = digitsOf(right);
  if (!a || !b) return false;
  if (a === b) return true;
  const aBare = a.replace(/^0+/, "");
  const bBare = b.replace(/^0+/, "");
  if (aBare && aBare === bBare) return true;
  return aBare.length >= 7 && bBare.length >= 7 && (aBare.endsWith(bBare) || bBare.endsWith(aBare));
};

const customerIdOf = (value: unknown) => {
  if (value == null) return "";
  if (typeof value === "object") {
    const record = value as {tb?: unknown; id?: unknown; toString?: () => string};
    if (typeof record.toString === "function") {
      const text = record.toString();
      if (text && text !== "[object Object]") return text;
    }
    if (record.tb != null && record.id != null) return `${record.tb}:${record.id}`;
    if (record.id != null) return customerIdOf(record.id);
  }
  return String(value);
};

const unreadOf = (row: WhatsappConversation | null | undefined) => {
  const count = Number(row?.unread_count);
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
};

const timeOf = (value?: string | null) => {
  if (!value) return "";
  try {
    return formatDateTime(value);
  } catch {
    return "";
  }
};

export const LoyaltyWhatsapp = () => {
  const {t} = useTranslation("loyalty");
  const db = useDB();
  const page = useAtomValue(appPage);
  const allowedModules = useAllowedModules(page.user);
  const {protectAction} = useSecurity();
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [conversations, setConversations] = useState<WhatsappConversation[]>([]);
  const [conversationsLoaded, setConversationsLoaded] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [thread, setThread] = useState<WhatsappMessage[]>([]);
  const [previousOrders, setPreviousOrders] = useState<WhatsappConversationOrder[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [taking, setTaking] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewProfile, setViewProfile] = useState<Customer | null>(null);
  const [analyticsCustomer, setAnalyticsCustomer] = useState<CustomerAnalyticsRow | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const selectedIdRef = useRef(selectedConversationId);
  const customerLoadRef = useRef(0);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  selectedIdRef.current = selectedConversationId;

  const can = useCallback((module: string) => (
    moduleMatchCandidates(module).some((candidate) => allowedModules.includes(candidate))
  ), [allowedModules]);

  const canViewCustomers = can("loyalty.customers");
  const canCreateCustomers = can("loyalty.customers.create");

  const staffName = [page.user?.first_name, page.user?.last_name].filter(Boolean).join(" ").trim()
    || page.user?.login
    || "";

  const loadConversations = useCallback(async () => {
    try {
      const rows = await fetchWhatsappConversations();
      setConversations(rows);
      setConversationsLoaded(true);
      const selected = selectedIdRef.current;
      if (selected && !rows.some((row) => row.id === selected)) {
        setSelectedConversationId("");
        setThread([]);
        setPreviousOrders([]);
      }
    } catch (error) {
      setConversationsLoaded(true);
      toast.error(error instanceof Error ? error.message : t("whatsapp.loadFailed"));
    }
  }, [t]);

  const loadThread = useCallback(async (id: string, silent = false) => {
    if (!id) {
      setThread([]);
      setPreviousOrders([]);
      return;
    }
    if (!silent) setLoadingThread(true);
    try {
      const payload = await fetchWhatsappConversationMessages(id);
      if (selectedIdRef.current !== id) return;
      setThread(payload.messages);
      setPreviousOrders(payload.orders);
      setConversations((rows) => rows.map((row) => (
        row.id === id ? {...row, ...payload.conversation} : row
      )));
      if (unreadOf(payload.conversation) > 0) {
        const read = await markWhatsappConversationRead(id);
        if (selectedIdRef.current !== id) return;
        setConversations((rows) => rows.map((row) => (
          row.id === id ? {...row, ...read, unread_count: 0} : row
        )));
      }
    } catch (error) {
      if (!silent && selectedIdRef.current === id) {
        setThread([]);
        setPreviousOrders([]);
        toast.error(error instanceof Error ? error.message : t("whatsapp.loadFailed"));
      }
    } finally {
      if (!silent && selectedIdRef.current === id) setLoadingThread(false);
    }
  }, [t]);

  useEffect(() => {
    void fetchChannelConfig("whatsapp")
      .then((config) => setConfigured(Boolean(config.configured)))
      .catch(() => setConfigured(false));
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!selectedConversationId) {
      setThread([]);
      setPreviousOrders([]);
      setReply("");
      return;
    }
    void loadThread(selectedConversationId);
  }, [loadThread, selectedConversationId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void loadConversations();
      if (selectedIdRef.current) void loadThread(selectedIdRef.current, true);
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [loadConversations, loadThread]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({block: "end"});
  }, [thread.length, selectedConversationId]);

  const selectedConversation = useMemo(
    () => conversations.find((row) => row.id === selectedConversationId) || null,
    [conversations, selectedConversationId],
  );

  const replaceConversation = (next: WhatsappConversation) => {
    setConversations((rows) => rows.map((row) => (row.id === next.id ? {...row, ...next} : row)));
  };

  const loadLinkedCustomer = async (conversation: WhatsappConversation) => {
    if (conversation.customer) {
      const [row] = await db.query(`SELECT * FROM ONLY $id FETCH groups`, {id: toRecordId(conversation.customer)});
      if (row) return row as Customer;
    }
    const [rows] = await db.query(`SELECT * FROM ${Tables.customers} WHERE phone != NONE FETCH groups`);
    const list = Array.isArray(rows) ? rows as Customer[] : [];
    return list.find((row) => phonesMatch(conversation.phone, row.phone)) || null;
  };

  const closeViewCustomer = () => {
    customerLoadRef.current += 1;
    setViewOpen(false);
    setViewProfile(null);
    setAnalyticsCustomer(null);
    setAnalyticsError(null);
    setAnalyticsLoading(false);
  };

  const openViewCustomer = () => {
    if (!selectedConversation) return;
    protectAction(() => {
      const requestId = customerLoadRef.current + 1;
      customerLoadRef.current = requestId;
      setViewOpen(true);
      setViewProfile(null);
      setAnalyticsCustomer(null);
      setAnalyticsError(null);
      setAnalyticsLoading(true);
      void loadLinkedCustomer(selectedConversation).then(async (customer) => {
        if (customerLoadRef.current !== requestId) return;
        if (!customer) {
          closeViewCustomer();
          toast.error(t("whatsapp.customerMissing"));
          return;
        }
        setViewProfile(customer);
        const result = await getCustomerSales(db, {customerId: customerIdOf(customer.id)});
        if (customerLoadRef.current !== requestId) return;
        if (result.found) {
          setAnalyticsCustomer(result.customer);
        } else {
          setAnalyticsError(t("analytics.empty"));
        }
      }).catch((error) => {
        if (customerLoadRef.current !== requestId) return;
        setAnalyticsError(error instanceof Error ? error.message : t("whatsapp.customerMissing"));
      }).finally(() => {
        if (customerLoadRef.current === requestId) setAnalyticsLoading(false);
      });
    }, {
      module: "loyalty.customers",
      description: getAccessRuleChildLabel("loyalty.customers"),
    });
  };

  const openAddCustomer = () => {
    protectAction(() => setAddCustomerOpen(true), {
      module: "loyalty.customers.create",
      description: getAccessRuleChildLabel("loyalty.customers.create"),
    });
  };

  const onCustomerSaved = async (customer: Customer) => {
    if (!selectedConversation) return;
    const id = customerIdOf(customer.id);
    if (!id) return;
    try {
      const next = await attachWhatsappConversationCustomer(selectedConversation.id, id);
      replaceConversation(next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("whatsapp.customerAttachFailed"));
    }
  };

  const applyBlock = async (blocked: boolean) => {
    if (!selectedConversation) return;
    setBlocking(true);
    try {
      const next = await blockWhatsappConversation(selectedConversation.id, blocked);
      replaceConversation(next);
      setBlockConfirmOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("whatsapp.blockFailed"));
    } finally {
      setBlocking(false);
    }
  };

  const onTake = async (taken: boolean) => {
    if (!selectedConversation) return;
    setTaking(true);
    try {
      const next = await takeWhatsappConversation(selectedConversation.id, taken, staffName);
      replaceConversation(next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("whatsapp.takeFailed"));
    } finally {
      setTaking(false);
    }
  };

  const onSend = async () => {
    if (!selectedConversation) return;
    const body = reply.trim();
    if (!body) return;
    setSending(true);
    try {
      const payload = await replyWhatsappConversation(selectedConversation.id, body);
      replaceConversation(payload.conversation);
      setThread(payload.messages);
      setReply("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("whatsapp.sendFailed"));
    } finally {
      setSending(false);
    }
  };

  const onMenuAction = (key: string | number) => {
    if (key === "view") void openViewCustomer();
    if (key === "add") openAddCustomer();
    if (key === "block") setBlockConfirmOpen(true);
    if (key === "unblock") void applyBlock(false);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3" data-testid="whatsapp-conversations">
      {configured === false && (
        <div className="card-nested">
          <p className="text-sm text-muted">{t("whatsapp.notConfigured")}</p>
          <p className="mt-2">
            <Link
              className="text-sm font-medium text-primary"
              to={sectionChildPath(INTEGRATIONS, "configuration")}
            >
              {t("whatsapp.openIntegrations")}
            </Link>
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">{t("whatsapp.help")}</p>
        <Button variant="secondary" onClick={() => { void loadConversations(); }}>
          {t("whatsapp.refresh")}
        </Button>
      </div>
      {!conversationsLoaded ? (
        <p className="text-sm text-muted">{t("whatsapp.loading")}</p>
      ) : conversations.length === 0 ? (
        <p className="text-sm text-muted" data-testid="whatsapp-conversations-empty">{t("whatsapp.empty")}</p>
      ) : (
        <div className="grid min-h-0 flex-1 grid-rows-[minmax(12rem,36%)_minmax(0,1fr)] gap-3 md:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)] md:grid-rows-1">
          <div className="min-h-0 space-y-2 overflow-y-auto" data-testid="whatsapp-conversation-list">
            {conversations.map((row) => {
              const active = row.id === selectedConversationId;
              const unread = unreadOf(row);
              return (
                <button
                  key={row.id}
                  type="button"
                  data-testid={`whatsapp-conversation-${row.phone}`}
                  className={`w-full rounded-lg border p-3 text-left text-foreground ${active ? "border-primary bg-primary/10" : "border-border bg-surface-elevated"}`}
                  onClick={() => setSelectedConversationId(row.id)}
                >
                  <span className="flex items-start gap-2">
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm ${unread ? "font-semibold" : "font-medium"}`}>
                        {row.customer_name || t("whatsapp.unknownCustomer")}
                      </span>
                      <span className={`block break-all text-xs ${active ? "text-foreground" : "text-muted"}`}>{row.phone}</span>
                    </span>
                    {unread > 0 && (
                      <span
                        className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-medium text-primary-fg"
                        data-testid="whatsapp-unread"
                        aria-label={t("whatsapp.unread", {count: unread})}
                      >
                        {unread > 99 ? "99+" : unread}
                      </span>
                    )}
                  </span>
                  {row.last_preview && (
                    <span className={`mt-1 block truncate text-sm ${unread ? "font-medium text-foreground" : "text-foreground"}`}>
                      {row.last_preview}
                    </span>
                  )}
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    {row.last_message_at && <span>{timeOf(row.last_message_at)}</span>}
                    {row.blocked && <span className="text-danger">{t("whatsapp.blocked")}</span>}
                    {row.agent_taken && (
                      <span>{t("whatsapp.takenBy", {name: row.taken_by || t("whatsapp.staff")})}</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-surface" data-testid="whatsapp-thread">
            {!selectedConversation ? (
              <p className="p-3 text-sm text-muted">{t("whatsapp.select")}</p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border p-3">
                  <div className="min-w-0">
                    {canViewCustomers ? (
                      <button
                        type="button"
                        className="block max-w-full truncate text-left text-sm font-medium text-primary"
                        data-testid="whatsapp-customer-name"
                        aria-label={t("whatsapp.openCustomer", {
                          name: selectedConversation.customer_name || t("whatsapp.unknownCustomer"),
                        })}
                        onClick={() => openViewCustomer()}
                      >
                        {selectedConversation.customer_name || t("whatsapp.unknownCustomer")}
                      </button>
                    ) : (
                      <p className="truncate text-sm font-medium text-foreground">
                        {selectedConversation.customer_name || t("whatsapp.unknownCustomer")}
                      </p>
                    )}
                    <p className="break-all text-xs text-muted">{selectedConversation.phone}</p>
                    {Array.isArray(selectedConversation.cart) && selectedConversation.cart.length > 0 && (
                      <p className="mt-1 text-xs text-muted" data-testid="whatsapp-cart">
                        {t("whatsapp.cart")}: {selectedConversation.cart.map((line) => (
                          `${line.quantity} x ${line.name}${line.sizeName ? ` (${line.sizeName})` : ""}`
                        )).join(", ")}
                      </p>
                    )}
                    {previousOrders.length > 0 && (
                      <div className="mt-2 max-h-28 space-y-1 overflow-y-auto" data-testid="whatsapp-previous-orders">
                        <p className="text-xs font-medium text-foreground">{t("whatsapp.previousOrders")}</p>
                        {previousOrders.map((order) => (
                          <p key={order.id} className="text-xs text-muted">
                            {t("whatsapp.previousOrderLine", {
                              invoice: order.invoice_display || order.invoice_number || "",
                              type: order.order_type || t("whatsapp.order"),
                              status: order.status || "",
                              time: timeOf(order.created_at),
                              items: (order.items || []).map((line) => `${line.quantity} x ${line.name}`).join(", "),
                            })}
                          </p>
                        ))}
                      </div>
                    )}
                    <p className="mt-1 flex flex-wrap gap-2 text-xs">
                      {selectedConversation.blocked && (
                        <span className="text-danger">{t("whatsapp.blocked")}</span>
                      )}
                      {selectedConversation.agent_taken ? (
                        <span className="text-foreground">
                          {t("whatsapp.takenBy", {name: selectedConversation.taken_by || t("whatsapp.staff")})}
                        </span>
                      ) : (
                        <span className="text-muted">{t("whatsapp.botActive")}</span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedConversation.agent_taken ? (
                      <Button
                        variant="secondary"
                        isLoading={taking}
                        data-testid="whatsapp-release"
                        onClick={() => { void onTake(false); }}
                      >
                        {t("whatsapp.release")}
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        filled
                        isLoading={taking}
                        data-testid="whatsapp-take"
                        onClick={() => { void onTake(true); }}
                      >
                        {t("whatsapp.take")}
                      </Button>
                    )}
                    <Dropdown
                      label={<DotsThreeVerticalIcon />}
                      btnSize="lg"
                      btnFlat
                      btnIconButton
                      data-testid="whatsapp-conversation-menu"
                      onAction={onMenuAction}
                    >
                      {canViewCustomers && (
                        <DropdownItem id="view">
                          <UserIcon className="mr-2" />
                          {t("whatsapp.viewCustomer")}
                        </DropdownItem>
                      )}
                      {canCreateCustomers && !selectedConversation.customer && (
                        <DropdownItem id="add">
                          <UserPlusIcon className="mr-2" />
                          {t("whatsapp.addCustomer")}
                        </DropdownItem>
                      )}
                      {(canViewCustomers || (canCreateCustomers && !selectedConversation.customer)) && (
                        <DropdownSeparator />
                      )}
                      {selectedConversation.blocked ? (
                        <DropdownItem id="unblock">
                          <LockOpenIcon className="mr-2" />
                          {t("whatsapp.unblock")}
                        </DropdownItem>
                      ) : (
                        <DropdownItem id="block">
                          <ProhibitIcon className="mr-2" />
                          {t("whatsapp.block")}
                        </DropdownItem>
                      )}
                    </Dropdown>
                  </div>
                </div>
                <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
                  {loadingThread ? (
                    <p className="text-sm text-muted">{t("whatsapp.loading")}</p>
                  ) : thread.length === 0 ? (
                    <p className="text-sm text-muted">{t("whatsapp.empty")}</p>
                  ) : (
                    thread.map((message) => (
                      <div
                        key={message.id}
                        className={`rounded-lg border p-2 text-sm text-foreground ${message.direction === "out" ? "border-primary/30 bg-primary/10" : "border-border bg-surface-elevated"}`}
                      >
                        <p className="flex items-center justify-between gap-2 text-xs text-foreground">
                          <span>
                            {message.direction === "out" ? t("whatsapp.outboundMessage") : t("whatsapp.inboundMessage")}
                          </span>
                          {message.created_at && (
                            <span className="text-muted" data-testid="whatsapp-message-time">
                              {timeOf(message.created_at)}
                            </span>
                          )}
                        </p>
                        <p>{message.body}</p>
                      </div>
                    ))
                  )}
                  <div ref={threadEndRef} />
                </div>
                {selectedConversation.blocked ? (
                  <p className="border-t border-border p-3 text-sm text-muted">{t("whatsapp.blockedHint")}</p>
                ) : selectedConversation.agent_taken ? (
                  <div className="flex items-end gap-2 border-t border-border p-3">
                    <div className="min-w-0 flex-1">
                      <Textarea
                        rows={2}
                        value={reply}
                        enableKeyboard={false}
                        placeholder={t("whatsapp.replyPlaceholder")}
                        data-testid="whatsapp-reply"
                        onChange={(event) => setReply((event.target as HTMLTextAreaElement).value)}
                      />
                    </div>
                    <Button
                      variant="primary"
                      filled
                      isLoading={sending}
                      disabled={!reply.trim()}
                      data-testid="whatsapp-send"
                      onClick={() => { void onSend(); }}
                    >
                      {t("whatsapp.send")}
                    </Button>
                  </div>
                ) : (
                  <p className="border-t border-border p-3 text-sm text-muted">{t("whatsapp.takeHint")}</p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <CustomerAnalyticsDossier
        open={viewOpen}
        customer={analyticsCustomer}
        profile={viewProfile}
        loading={analyticsLoading}
        error={analyticsError}
        onClose={closeViewCustomer}
      />

      {addCustomerOpen && selectedConversation && (
        <CustomerForm
          open={addCustomerOpen}
          defaultPhone={selectedConversation.phone}
          onClose={() => setAddCustomerOpen(false)}
          onSaved={(customer) => { void onCustomerSaved(customer); }}
        />
      )}

      <Modal
        open={blockConfirmOpen}
        onClose={() => setBlockConfirmOpen(false)}
        title={t("whatsapp.block")}
        testId="whatsapp-block-confirm"
      >
        <p className="mb-4 text-sm text-foreground">{t("whatsapp.blockConfirm")}</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setBlockConfirmOpen(false)}>
            {t("whatsapp.cancel")}
          </Button>
          <Button
            variant="danger"
            filled
            isLoading={blocking}
            data-testid="whatsapp-block-confirm-action"
            onClick={() => { void applyBlock(true); }}
          >
            {t("whatsapp.block")}
          </Button>
        </div>
      </Modal>
    </div>
  );
};
