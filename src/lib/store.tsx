"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { INITIAL_STATE } from "./seed";
import type {
  DemoUser,
  Outlet,
  OutletId,
  ParsedCountItem,
  ServAIState,
  StorageZone,
  UserRole,
} from "./types";
import { answerServAIQuery } from "./ai-engine";
import { formatINR, timeNowLabel } from "./utils";

const STORAGE_KEY = "serv-ai-state-v5";

interface ServAIContextValue {
  state: ServAIState;
  currentUser: DemoUser;
  currentOutlet: Outlet;
  isHydrated: boolean;
  loginAsRole: (role: UserRole) => void;
  logout: () => void;
  setRole: (role: UserRole) => void;
  setOutlet: (outletId: OutletId) => void;
  toggleOfflineMode: () => void;
  syncOfflineQueue: () => number;
  resetDemoData: () => void;
  commitVoiceCount: (zone: StorageZone, items: ParsedCountItem[]) => {
    queued: boolean;
    wasteCost: number;
  };
  resolveInvoiceHold: (invoiceId: string) => void;
  resolveInvoiceUpdateCatalog: (invoiceId: string) => void;
  updateIngredientCost: (ingredientId: string, newPackCost: number, newPackSize?: number) => void;
  addScannedDeccanInvoice: () => string;
  approveOpsAction: (messageId: string) => void;
  rejectOpsAction: (messageId: string) => void;
  editOpsActionQty: (messageId: string, newQty: number) => void;
  sendOpsChatMessage: (text: string) => void;
  togglePrepTask: (taskId: string) => void;
  punchInStaff: (userId: string, gpsOverride: boolean, note?: string) => { queued: boolean };
  requestSalaryAdvance: (userId: string, amount: number, reason: string) => void;
  decideSalaryAdvance: (advanceId: string, approved: boolean) => void;
  requestShiftSwap: (requesterId: string, targetName: string, shiftDate: string, shiftWindow: string) => void;
  decideShiftSwap: (swapId: string, approved: boolean) => void;
  decideGpsOverride: (attendanceId: string, approved: boolean) => void;
  optimizeRosterWithAI: () => void;
  simulateSaturdaySwiggyRush: () => void;
  addVendor: (input: {
    name: string;
    whatsappPhone: string;
    leadTimeHours: number;
    gstin: string;
  }) => void;
  updateDraftPOQty: (poId: string, newQty: number) => void;
  switchPOVendor: (poId: string, vendorId: string, newUnitPrice: number) => void;
  approveAndSendPO: (poId: string) => void;
  confirmPOVendor: (poId: string) => void;
  markPODelivered: (poId: string) => void;
  updateInvoiceLineGL: (invoiceId: string, lineId: string, glCode: string) => void;
  updateInvoiceMeta: (
    invoiceId: string,
    patch: { gstRatePct?: 5 | 18; outletSplit?: string }
  ) => void;
  payInvoiceBill: (invoiceId: string) => { utrRef: string; amount: number };
}

const ServAIContext = createContext<ServAIContextValue | null>(null);

export function ServAIProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ServAIState>(INITIAL_STATE);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ServAIState;
        if (parsed && parsed.outlets && parsed.ingredients) {
          setState(parsed);
        }
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, isHydrated]);

  const currentUser =
    state.users.find((u) => u.role === state.activeRole) ?? state.users[0];
  const currentOutlet =
    state.outlets.find((o) => o.id === state.activeOutletId) ?? state.outlets[0];

  const loginAsRole = useCallback((role: UserRole) => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      activeRole: role,
    }));
  }, []);

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, isAuthenticated: false }));
  }, []);

  const setRole = useCallback((role: UserRole) => {
    setState((prev) => ({ ...prev, activeRole: role }));
  }, []);

  const setOutlet = useCallback((outletId: OutletId) => {
    setState((prev) => ({ ...prev, activeOutletId: outletId }));
  }, []);

  const toggleOfflineMode = useCallback(() => {
    setState((prev) => ({ ...prev, isOfflineMode: !prev.isOfflineMode }));
  }, []);

  const syncOfflineQueue = useCallback(() => {
    let count = 0;
    setState((prev) => {
      count = prev.offlineQueue.length;
      return {
        ...prev,
        isOfflineMode: false,
        offlineQueue: [],
        lastUpdated: new Date().toISOString(),
      };
    });
    return count;
  }, []);

  const resetDemoData = useCallback(() => {
    setState(INITIAL_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const commitVoiceCount = useCallback(
    (zone: StorageZone, items: ParsedCountItem[]) => {
      let wasteCost = 0;
      const queued = state.isOfflineMode;

      setState((prev) => {
        const user = prev.users.find((u) => u.role === prev.activeRole) ?? prev.users[0];
        const nextBalances = [...prev.balances];
        const nextWasteLogs = [...prev.wasteLogs];

        items.forEach((item) => {
          const ing = prev.ingredients.find((i) => i.id === item.ingredientId);
          if (!ing) return;

          if (item.isWaste) {
            const impact = Math.round(item.qty * ing.currentPackCost);
            wasteCost += impact;
            nextWasteLogs.unshift({
              id: `w-${Date.now()}-${item.id}`,
              outletId: prev.activeOutletId,
              ingredientId: ing.id,
              ingredientName: ing.name,
              userId: user.id,
              userName: user.fullName,
              qty: item.qty,
              unitLabel: item.unitLabel,
              reason: item.wasteReason ?? "Voice-logged waste",
              costImpact: impact,
              createdAt: `Today, ${timeNowLabel()}`,
            });
            const bIdx = nextBalances.findIndex(
              (b) =>
                b.outletId === prev.activeOutletId && b.ingredientId === ing.id
            );
            if (bIdx >= 0) {
              nextBalances[bIdx] = {
                ...nextBalances[bIdx],
                onHandQty: Math.max(0, nextBalances[bIdx].onHandQty - item.qty),
                lastCountedAt: `Today, ${timeNowLabel()}`,
              };
            }
          } else {
            const bIdx = nextBalances.findIndex(
              (b) =>
                b.outletId === prev.activeOutletId && b.ingredientId === ing.id
            );
            if (bIdx >= 0) {
              nextBalances[bIdx] = {
                ...nextBalances[bIdx],
                storageZone: zone,
                onHandQty: item.qty,
                lastCountedAt: `Today, ${timeNowLabel()}`,
              };
            } else {
              nextBalances.push({
                outletId: prev.activeOutletId,
                ingredientId: ing.id,
                storageZone: zone,
                onHandQty: item.qty,
                theoreticalQty: item.qty,
                lastCountedAt: `Today, ${timeNowLabel()}`,
              });
            }
          }
        });

        const nextQueue = prev.isOfflineMode
          ? [
              ...prev.offlineQueue,
              {
                id: `q-${Date.now()}`,
                type: "voice_count" as const,
                summary: `${zone}: ${items.length} items counted`,
                outletId: prev.activeOutletId,
                queuedAt: timeNowLabel(),
              },
            ]
          : prev.offlineQueue;

        return {
          ...prev,
          balances: nextBalances,
          wasteLogs: nextWasteLogs,
          offlineQueue: nextQueue,
          lastUpdated: new Date().toISOString(),
        };
      });

      return { queued, wasteCost };
    },
    [state.isOfflineMode]
  );

  const resolveInvoiceHold = useCallback((invoiceId: string) => {
    setState((prev) => {
      const inv = prev.invoices.find((i) => i.id === invoiceId);
      const nextInvoices = prev.invoices.map((i) =>
        i.id === invoiceId ? { ...i, status: "flagged_hold" as const } : i
      );
      const nextMsgs = prev.opsMessages.map((m) =>
        m.actionCardPayload?.invoiceId === invoiceId
          ? {
              ...m,
              actionStatus: "approved" as const,
              resolutionNote: `Flagged vendor & placed ${formatINR(
                inv?.holdAmount ?? 630
              )} on hold pending credit note.`,
            }
          : m
      );
      if (inv) {
        nextMsgs.push({
          id: `msg-${Date.now()}`,
          senderName: "Serv AI",
          senderRole: "@ServAI Ops Agent",
          isAi: true,
          content: `Done — ${inv.vendorName} invoice ${inv.invoiceNo} is flagged. ${formatINR(
            inv.holdAmount
          )} held back from UPI payout and a WhatsApp variance note was drafted to ${inv.vendorName}.`,
          timestamp: timeNowLabel(),
        });
      }
      return { ...prev, invoices: nextInvoices, opsMessages: nextMsgs };
    });
  }, []);

  const resolveInvoiceUpdateCatalog = useCallback((invoiceId: string) => {
    setState((prev) => {
      const inv = prev.invoices.find((i) => i.id === invoiceId);
      const nextInvoices = prev.invoices.map((i) =>
        i.id === invoiceId ? { ...i, status: "catalog_updated" as const } : i
      );
      // Update Oat Milk to reflect 750ml @ ₹210 -> ₹0.28/ml effective cost (+33.3%)
      const nextIngredients = prev.ingredients.map((ing) => {
        if (ing.id === "ing-oat") {
          return {
            ...ing,
            previousPackCost: ing.currentPackCost,
            packLabel: "750ml Pack (Updated)",
            defaultPackSize: 750,
            currentPackCost: 210,
          };
        }
        return ing;
      });
      const nextOutlets = prev.outlets.map((o) =>
        o.id === "indiranagar" ? { ...o, foodCostPct: +(o.foodCostPct + 1.1).toFixed(1) } : o
      );
      const nextMsgs = prev.opsMessages.map((m) =>
        m.actionCardPayload?.invoiceId === invoiceId
          ? {
              ...m,
              actionStatus: "edited" as const,
              resolutionNote:
                "Catalog updated to 750ml @ ₹210 (+33.3%). Dependent recipe margins recalculated.",
            }
          : m
      );
      if (inv) {
        nextMsgs.push({
          id: `msg-${Date.now()}`,
          senderName: "Serv AI",
          senderRole: "@ServAI Ops Agent",
          isAi: true,
          content: `Catalog updated from ${inv.invoiceNo}. Oat Milk unit cost is now ₹0.28/ml (₹280/L effective). Iced Oat Latte margin recalculated across all outlets in real time.`,
          timestamp: timeNowLabel(),
        });
      }
      return {
        ...prev,
        invoices: nextInvoices,
        ingredients: nextIngredients,
        outlets: nextOutlets,
        opsMessages: nextMsgs,
      };
    });
  }, []);

  const updateIngredientCost = useCallback(
    (ingredientId: string, newPackCost: number, newPackSize?: number) => {
      setState((prev) => ({
        ...prev,
        ingredients: prev.ingredients.map((ing) =>
          ing.id === ingredientId
            ? {
                ...ing,
                previousPackCost: ing.currentPackCost,
                currentPackCost: newPackCost,
                defaultPackSize: newPackSize ?? ing.defaultPackSize,
              }
            : ing
        ),
      }));
    },
    []
  );

  const addScannedDeccanInvoice = useCallback(() => {
    const existing = state.invoices.find((i) => i.id === "inv-dd-4812");
    if (existing) {
      return existing.id;
    }
    return "inv-dd-4812";
  }, [state.invoices]);

  const approveOpsAction = useCallback((messageId: string) => {
    setState((prev) => {
      const target = prev.opsMessages.find((m) => m.id === messageId);
      if (!target || !target.actionCardType) return prev;

      let nextBalances = [...prev.balances];
      let nextInvoices = [...prev.invoices];
      let nextPOs = [...prev.purchaseOrders];
      let resolutionNote = "Approved via 1-tap HITL confirmation.";

      if (
        target.actionCardType === "inter_outlet_transfer" &&
        target.actionCardPayload
      ) {
        const { fromOutletId, toOutletId, ingredientId, transferQty = 10 } =
          target.actionCardPayload;
        nextBalances = nextBalances.map((b) => {
          if (b.outletId === fromOutletId && b.ingredientId === ingredientId) {
            return {
              ...b,
              onHandQty: Math.max(0, b.onHandQty - transferQty),
              lastCountedAt: `Today, ${timeNowLabel()}`,
            };
          }
          if (b.outletId === toOutletId && b.ingredientId === ingredientId) {
            return {
              ...b,
              onHandQty: b.onHandQty + transferQty,
              lastCountedAt: `Today, ${timeNowLabel()}`,
            };
          }
          return b;
        });
        resolutionNote = `Transfer dispatched: ${transferQty} Oat Milk packs moved Koramangala → Indiranagar. COGS reallocated.`;
      } else if (
        target.actionCardType === "whatsapp_po" &&
        target.actionCardPayload
      ) {
        const targetPoNo = target.actionCardPayload.poId;
        const sentTime = `Today, ${timeNowLabel()}`;
        nextPOs = nextPOs.map((po) =>
          po.poNo === targetPoNo
            ? {
                ...po,
                status: "sent_whatsapp" as const,
                sentAt: sentTime,
                whatsappPreview: `Namaste ${po.vendorName} — Kapi & Crumb (Indiranagar) ${po.poNo}: ${po.items
                  .map((i) => `${i.qty} ${i.unit} ${i.name} @ ₹${i.unitPrice}`)
                  .join(", ")}. Total: ${formatINR(
                  po.totalAmount
                )}. Confirm delivery ETA by replying YES.`,
              }
            : po
        );
        resolutionNote = `WhatsApp PO ${targetPoNo} sent to ${target.actionCardPayload.vendorName} (${formatINR(
          target.actionCardPayload.totalAmount ?? 0
        )}). Track status in Vendors & POs.`;
      } else if (
        target.actionCardType === "invoice_variance" &&
        target.actionCardPayload?.invoiceId
      ) {
        nextInvoices = nextInvoices.map((i) =>
          i.id === target.actionCardPayload?.invoiceId
            ? { ...i, status: "flagged_hold" as const }
            : i
        );
        resolutionNote = `Vendor flagged & ${formatINR(
          target.actionCardPayload.holdAmount ?? 630
        )} held pending credit note.`;
      }

      const nextMessages = prev.opsMessages.map((m) =>
        m.id === messageId
          ? { ...m, actionStatus: "approved" as const, resolutionNote }
          : m
      );

      return {
        ...prev,
        balances: nextBalances,
        invoices: nextInvoices,
        purchaseOrders: nextPOs,
        opsMessages: nextMessages,
      };
    });
  }, []);

  const rejectOpsAction = useCallback((messageId: string) => {
    setState((prev) => ({
      ...prev,
      opsMessages: prev.opsMessages.map((m) =>
        m.id === messageId
          ? {
              ...m,
              actionStatus: "rejected" as const,
              resolutionNote: "Dismissed — no automated action executed.",
            }
          : m
      ),
    }));
  }, []);

  const editOpsActionQty = useCallback((messageId: string, newQty: number) => {
    setState((prev) => ({
      ...prev,
      opsMessages: prev.opsMessages.map((m) => {
        if (m.id !== messageId || !m.actionCardPayload) return m;
        if (m.actionCardType === "inter_outlet_transfer") {
          return {
            ...m,
            actionCardPayload: {
              ...m.actionCardPayload,
              transferQty: newQty,
              impactSummary: `Updated transfer quantity to ${newQty} packs (Koramangala → Indiranagar).`,
            },
          };
        }
        if (m.actionCardType === "whatsapp_po" && m.actionCardPayload.items?.[0]) {
          const item = { ...m.actionCardPayload.items[0], qty: newQty };
          return {
            ...m,
            actionCardPayload: {
              ...m.actionCardPayload,
              items: [item],
              totalAmount: newQty * item.unitPrice,
            },
          };
        }
        return m;
      }),
    }));
  }, []);

  const sendOpsChatMessage = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => {
      const user = prev.users.find((u) => u.role === prev.activeRole) ?? prev.users[0];
      const userMsg = {
        id: `msg-u-${Date.now()}`,
        senderName: user.fullName,
        senderRole: `${user.roleLabel} · ${
          prev.outlets.find((o) => o.id === prev.activeOutletId)?.name ?? ""
        }`,
        isAi: false,
        content: trimmed,
        timestamp: timeNowLabel(),
      };
      const aiReply = answerServAIQuery(trimmed, prev, prev.activeOutletId);
      const aiMsg = {
        id: `msg-ai-${Date.now() + 1}`,
        senderName: "Serv AI",
        senderRole: "@ServAI Ops Agent",
        isAi: true,
        content: aiReply.answer,
        timestamp: timeNowLabel(),
      };
      return { ...prev, opsMessages: [...prev.opsMessages, userMsg, aiMsg] };
    });
  }, []);

  const togglePrepTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      prepTasks: prev.prepTasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    }));
  }, []);

  const punchInStaff = useCallback(
    (userId: string, gpsOverride: boolean, note?: string) => {
      const queued = state.isOfflineMode;
      setState((prev) => {
        const user = prev.users.find((u) => u.id === userId);
        const existing = prev.attendance.find((a) => a.userId === userId);
        const nextAttendance = existing
          ? prev.attendance.map((a) =>
              a.userId === userId
                ? {
                    ...a,
                    status: gpsOverride
                      ? ("flagged_gps" as const)
                      : ("punched_in" as const),
                    punchInAt: timeNowLabel(),
                    distanceM: gpsOverride ? 88 : 19,
                    gpsOverride,
                    gpsOverrideNote: note,
                    selfieVerified: true,
                  }
                : a
            )
          : [
              ...prev.attendance,
              {
                id: `att-${Date.now()}`,
                userId,
                userName: user?.fullName ?? "Staff",
                outletId: prev.activeOutletId,
                status: gpsOverride
                  ? ("flagged_gps" as const)
                  : ("punched_in" as const),
                punchInAt: timeNowLabel(),
                distanceM: gpsOverride ? 88 : 19,
                gpsOverride,
                gpsOverrideNote: note,
                selfieVerified: true,
                station: "Floor",
              },
            ];

        const nextQueue = prev.isOfflineMode
          ? [
              ...prev.offlineQueue,
              {
                id: `q-${Date.now()}`,
                type: "punch_in" as const,
                summary: `${user?.firstName ?? "Staff"} selfie punch-in`,
                outletId: prev.activeOutletId,
                queuedAt: timeNowLabel(),
              },
            ]
          : prev.offlineQueue;

        return { ...prev, attendance: nextAttendance, offlineQueue: nextQueue };
      });
      return { queued };
    },
    [state.isOfflineMode]
  );

  const requestSalaryAdvance = useCallback(
    (userId: string, amount: number, reason: string) => {
      setState((prev) => {
        const user = prev.users.find((u) => u.id === userId) ?? prev.users[3];
        return {
          ...prev,
          salaryAdvances: [
            {
              id: `adv-${Date.now()}`,
              outletId: prev.activeOutletId,
              userId: user.id,
              userName: user.fullName,
              amount,
              reason,
              status: "pending",
              createdAt: "Just now",
            },
            ...prev.salaryAdvances,
          ],
        };
      });
    },
    []
  );

  const decideSalaryAdvance = useCallback((advanceId: string, approved: boolean) => {
    setState((prev) => {
      const target = prev.salaryAdvances.find((a) => a.id === advanceId);
      const nextAdvances = prev.salaryAdvances.map((a) =>
        a.id === advanceId
          ? { ...a, status: approved ? ("approved" as const) : ("rejected" as const) }
          : a
      );
      const nextUsers =
        approved && target
          ? prev.users.map((u) =>
              u.id === target.userId
                ? { ...u, advancesTaken: (u.advancesTaken ?? 0) + target.amount }
                : u
            )
          : prev.users;
      return { ...prev, salaryAdvances: nextAdvances, users: nextUsers };
    });
  }, []);

  const requestShiftSwap = useCallback(
    (requesterId: string, targetName: string, shiftDate: string, shiftWindow: string) => {
      setState((prev) => {
        const user = prev.users.find((u) => u.id === requesterId) ?? prev.users[3];
        return {
          ...prev,
          shiftSwaps: [
            {
              id: `sw-${Date.now()}`,
              outletId: prev.activeOutletId,
              requesterId: user.id,
              requesterName: user.fullName,
              targetName,
              shiftDate,
              shiftWindow,
              overtimeSafe: true,
              status: "pending",
            },
            ...prev.shiftSwaps,
          ],
        };
      });
    },
    []
  );

  const decideShiftSwap = useCallback((swapId: string, approved: boolean) => {
    setState((prev) => ({
      ...prev,
      shiftSwaps: prev.shiftSwaps.map((s) =>
        s.id === swapId
          ? { ...s, status: approved ? ("approved" as const) : ("rejected" as const) }
          : s
      ),
    }));
  }, []);

  const decideGpsOverride = useCallback(
    (attendanceId: string, approved: boolean) => {
      setState((prev) => ({
        ...prev,
        attendance: prev.attendance.map((att) =>
          att.id === attendanceId
            ? {
                ...att,
                status: approved
                  ? ("punched_in" as const)
                  : ("flagged_gps" as const),
                gpsDecision: approved ? ("approved" as const) : ("flagged" as const),
              }
            : att
        ),
      }));
    },
    []
  );

  const optimizeRosterWithAI = useCallback(() => {
    setState((prev) => ({
      ...prev,
      rosterOptimized: true,
      outlets: prev.outlets.map((o) =>
        o.id === prev.activeOutletId ? { ...o, laborCostPct: 18.4 } : o
      ),
      shifts: prev.shifts.map((s) => {
        if (s.day === "Sat" && s.userId === "u-priya") {
          return {
            ...s,
            shiftLabel: "10a–7p",
            hours: 9,
            station: "Cold Bar Peak",
            isPeakSuggested: true,
          };
        }
        if (s.day === "Sat" && s.userId === "u-raju") {
          return {
            ...s,
            shiftLabel: "7a–4p",
            hours: 9,
            station: "Espresso Lead",
            isPeakSuggested: true,
          };
        }
        if (s.day === "Sun" && s.userId === "u-kiran") {
          return {
            ...s,
            shiftLabel: "7a–3p",
            hours: 8,
            station: "Swiggy Pack",
            isPeakSuggested: true,
          };
        }
        return s;
      }),
    }));
  }, []);

  const addVendor = useCallback(
    (input: {
      name: string;
      whatsappPhone: string;
      leadTimeHours: number;
      gstin: string;
    }) => {
      setState((prev) => ({
        ...prev,
        vendors: [
          ...prev.vendors,
          {
            id: `v-${Date.now()}`,
            name: input.name.trim(),
            contactName: "WhatsApp Dispatch",
            whatsappPhone: input.whatsappPhone.trim(),
            gstin: input.gstin.trim() || "29XXXXX0000X1Z5",
            leadTimeHours: input.leadTimeHours || 24,
            connected: true,
            catalogSummary: ["Connected via WhatsApp Business"],
          },
        ],
      }));
    },
    []
  );

  const updateDraftPOQty = useCallback((poId: string, newQty: number) => {
    setState((prev) => {
      const targetPO = prev.purchaseOrders.find((p) => p.id === poId);
      if (!targetPO || !targetPO.items[0]) return prev;
      const updatedItem = { ...targetPO.items[0], qty: newQty };
      const newTotal = newQty * updatedItem.unitPrice;
      return {
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((po) =>
          po.id === poId
            ? { ...po, items: [updatedItem], totalAmount: newTotal }
            : po
        ),
        opsMessages: prev.opsMessages.map((m) =>
          m.actionCardType === "whatsapp_po" &&
          m.actionCardPayload?.poId === targetPO.poNo &&
          m.actionCardPayload.items?.[0]
            ? {
                ...m,
                actionCardPayload: {
                  ...m.actionCardPayload,
                  items: [{ ...m.actionCardPayload.items[0], qty: newQty }],
                  totalAmount: newTotal,
                },
              }
            : m
        ),
      };
    });
  }, []);

  const switchPOVendor = useCallback(
    (poId: string, vendorId: string, newUnitPrice: number) => {
      setState((prev) => {
        const vendor = prev.vendors.find((v) => v.id === vendorId);
        if (!vendor) return prev;
        return {
          ...prev,
          purchaseOrders: prev.purchaseOrders.map((po) => {
            if (po.id !== poId || !po.items[0]) return po;
            const item = { ...po.items[0], unitPrice: newUnitPrice };
            return {
              ...po,
              vendorId: vendor.id,
              vendorName: vendor.name,
              vendorPhone: vendor.whatsappPhone,
              items: [item],
              totalAmount: item.qty * newUnitPrice,
            };
          }),
        };
      });
    },
    []
  );

  const approveAndSendPO = useCallback((poId: string) => {
    setState((prev) => {
      const targetPO = prev.purchaseOrders.find((p) => p.id === poId);
      if (!targetPO) return prev;
      const outletName =
        prev.outlets.find((o) => o.id === targetPO.outletId)?.name ??
        "Indiranagar";
      const preview = `Namaste ${targetPO.vendorName} — Kapi & Crumb (${outletName}) ${targetPO.poNo}: ${targetPO.items
        .map((i) => `${i.qty} ${i.unit} ${i.name} @ ₹${i.unitPrice}`)
        .join(", ")}. Total: ${formatINR(
        targetPO.totalAmount
      )}. Please reply YES to confirm delivery ETA.`;
      const sentAt = `Today, ${timeNowLabel()}`;

      return {
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((po) =>
          po.id === poId
            ? {
                ...po,
                status: "sent_whatsapp" as const,
                sentAt,
                whatsappPreview: preview,
              }
            : po
        ),
        opsMessages: prev.opsMessages.map((m) =>
          m.actionCardType === "whatsapp_po" &&
          m.actionCardPayload?.poId === targetPO.poNo &&
          m.actionStatus === "pending"
            ? {
                ...m,
                actionStatus: "approved" as const,
                resolutionNote: `WhatsApp PO ${targetPO.poNo} sent to ${targetPO.vendorName} (${formatINR(
                  targetPO.totalAmount
                )}).`,
              }
            : m
        ),
      };
    });
  }, []);

  const confirmPOVendor = useCallback((poId: string) => {
    setState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((po) =>
        po.id === poId
          ? {
              ...po,
              status: "vendor_confirmed" as const,
              confirmedAt: `Today, ${timeNowLabel()}`,
              deliveryEta: "Arriving 7:00 AM",
            }
          : po
      ),
    }));
  }, []);

  const markPODelivered = useCallback((poId: string) => {
    setState((prev) => {
      const target = prev.purchaseOrders.find((p) => p.id === poId);
      if (!target) return prev;
      let nextBalances = [...prev.balances];
      target.items.forEach((item) => {
        nextBalances = nextBalances.map((b) =>
          b.outletId === target.outletId &&
          b.ingredientId === item.ingredientId
            ? {
                ...b,
                onHandQty: +(b.onHandQty + item.qty).toFixed(1),
                lastCountedAt: `Today, ${timeNowLabel()}`,
              }
            : b
        );
      });
      return {
        ...prev,
        balances: nextBalances,
        purchaseOrders: prev.purchaseOrders.map((po) =>
          po.id === poId
            ? {
                ...po,
                status: "delivered" as const,
                deliveredAt: `Today, ${timeNowLabel()}`,
                deliveryEta: "Delivered",
              }
            : po
        ),
      };
    });
  }, []);

  const updateInvoiceLineGL = useCallback(
    (invoiceId: string, lineId: string, glCode: string) => {
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId
            ? {
                ...inv,
                extractedItems: inv.extractedItems.map((li) =>
                  li.id === lineId ? { ...li, glCode } : li
                ),
              }
            : inv
        ),
      }));
    },
    []
  );

  const updateInvoiceMeta = useCallback(
    (
      invoiceId: string,
      patch: { gstRatePct?: 5 | 18; outletSplit?: string }
    ) => {
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId ? { ...inv, ...patch } : inv
        ),
      }));
    },
    []
  );

  const payInvoiceBill = useCallback(
    (invoiceId: string) => {
      const utrRef = `UTR4355${Math.floor(100000 + Math.random() * 899999)}`;
      const target = state.invoices.find((i) => i.id === invoiceId);
      const netAmount = target
        ? target.status === "catalog_updated"
          ? target.billedTotal
          : target.billedTotal - target.holdAmount
        : 0;
      const paidAt = `Today, ${timeNowLabel()}`;

      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId
            ? {
                ...inv,
                status: "paid" as const,
                netPaidAmount:
                  inv.status === "catalog_updated"
                    ? inv.billedTotal
                    : inv.billedTotal - inv.holdAmount,
                utrRef,
                paidAt,
              }
            : inv
        ),
        opsMessages: prev.opsMessages.map((m) =>
          m.actionCardPayload?.invoiceId === invoiceId
            ? {
                ...m,
                actionStatus: "approved" as const,
                resolutionNote: `Paid ${formatINR(
                  netAmount
                )} via UPI (${target?.vendorUpiId ?? ""}) · ${utrRef} · Synced to Tally.`,
              }
            : m
        ),
      }));

      return { utrRef, amount: netAmount };
    },
    [state.invoices]
  );

  const simulateSaturdaySwiggyRush = useCallback(() => {
    setState((prev) => {
      const nextOutlets = prev.outlets.map((o) =>
        o.id === "indiranagar"
          ? {
              ...o,
              todaySales: o.todaySales + 14820,
              foodCostPct: +(o.foodCostPct + 0.6).toFixed(1),
            }
          : o.id === "koramangala"
          ? { ...o, todaySales: o.todaySales + 8340 }
          : o
      );
      const nextBalances = prev.balances.map((b) => {
        if (b.outletId === "indiranagar" && b.ingredientId === "ing-oat") {
          return { ...b, onHandQty: Math.max(0, b.onHandQty - 2) };
        }
        if (b.outletId === "indiranagar" && b.ingredientId === "ing-beans") {
          return { ...b, onHandQty: Math.max(0, +(b.onHandQty - 0.6).toFixed(1)) };
        }
        return b;
      });
      const rushEvent = {
        id: `ps-rush-${Date.now()}`,
        outletId: "indiranagar" as const,
        recipeId: "rec-iced-oat",
        itemName: "Iced Oat Latte (Swiggy Rush)",
        qty: 38,
        channel: "swiggy" as const,
        revenue: 9880,
        soldAt: `Today, ${timeNowLabel()}`,
      };
      const rushMsg = {
        id: `msg-rush-${Date.now()}`,
        senderName: "Serv AI",
        senderRole: "@ServAI Ops Agent",
        isAi: true,
        content:
          "Saturday Swiggy Rush spike detected (+38 Iced Oat Lattes, +₹14,820 revenue at Indiranagar). Oat Milk depleted by 2 packs and Arabica Beans by 0.6 kg — please verify open transfer/PO cards.",
        timestamp: timeNowLabel(),
      };
      return {
        ...prev,
        outlets: nextOutlets,
        balances: nextBalances,
        posSalesEvents: [rushEvent, ...prev.posSalesEvents],
        opsMessages: [...prev.opsMessages, rushMsg],
        rushSimulatedCount: prev.rushSimulatedCount + 1,
      };
    });
  }, []);

  return (
    <ServAIContext.Provider
      value={{
        state,
        currentUser,
        currentOutlet,
        isHydrated,
        loginAsRole,
        logout,
        setRole,
        setOutlet,
        toggleOfflineMode,
        syncOfflineQueue,
        resetDemoData,
        commitVoiceCount,
        resolveInvoiceHold,
        resolveInvoiceUpdateCatalog,
        updateIngredientCost,
        addScannedDeccanInvoice,
        approveOpsAction,
        rejectOpsAction,
        editOpsActionQty,
        sendOpsChatMessage,
        togglePrepTask,
        punchInStaff,
        requestSalaryAdvance,
        decideSalaryAdvance,
        requestShiftSwap,
        decideShiftSwap,
        decideGpsOverride,
        optimizeRosterWithAI,
        simulateSaturdaySwiggyRush,
        addVendor,
        updateDraftPOQty,
        switchPOVendor,
        approveAndSendPO,
        confirmPOVendor,
        markPODelivered,
        updateInvoiceLineGL,
        updateInvoiceMeta,
        payInvoiceBill,
      }}
    >
      {children}
    </ServAIContext.Provider>
  );
}

export function useServAI() {
  const ctx = useContext(ServAIContext);
  if (!ctx) throw new Error("useServAI must be used inside ServAIProvider");
  return ctx;
}
