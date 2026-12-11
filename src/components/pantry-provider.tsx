"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  BatchItem,
  BatchOrderRecord,
  BatchSplitResult,
  CatalogProduct,
  DietaryTag,
  HouseInfo,
  HouseMember,
  PantrySnapshot,
  SplitMode,
  StockStatus,
} from "@/lib/pantry-types";
import { SEED_DATA } from "@/lib/seed-data";
import { calculateBatchSplit, formatBatchSummary } from "@/lib/split";

const ACTIVE_MEMBER_STORAGE_KEY = "cohabs_active_member_id";
const LOCAL_STATE_STORAGE_KEY = "cohabs_pantry_state_v1";

interface LocalPersistedState {
  members: HouseMember[];
  batch: BatchItem[];
  latestOrder: BatchOrderRecord | null;
}

interface PantryContextValue {
  house: HouseInfo;
  catalog: CatalogProduct[];
  members: HouseMember[];
  batch: BatchItem[];
  latestOrder: BatchOrderRecord | null;
  activeMember: HouseMember;
  activeMemberId: string;
  splitResult: BatchSplitResult;
  isSyncing: boolean;
  isResetting: boolean;
  storageMode: "postgres" | "local";
  toast: string | null;
  isPersonaSheetOpen: boolean;
  setPersonaSheetOpen: (open: boolean) => void;
  switchPersona: (memberId: string) => void;
  toggleAway: (memberId?: string) => Promise<void>;
  setDietary: (dietary: DietaryTag, memberId?: string) => Promise<void>;
  addToBatch: (options: {
    productId: string;
    splitMode?: SplitMode;
    status?: StockStatus;
    quantity?: number;
  }) => Promise<void>;
  updateBatchQuantity: (itemId: string, quantity: number) => Promise<void>;
  updateBatchStatus: (itemId: string, status: StockStatus) => Promise<void>;
  updateBatchSplitMode: (itemId: string, splitMode: SplitMode) => Promise<void>;
  toggleMemberOptIn: (itemId: string, memberId: string) => Promise<void>;
  removeBatchItem: (itemId: string) => Promise<void>;
  confirmBatchOrder: () => Promise<BatchOrderRecord | null>;
  resetDemoData: () => Promise<void>;
  showToast: (message: string) => void;
}

const PantryContext = createContext<PantryContextValue | null>(null);

function createInitialMembers(): HouseMember[] {
  return SEED_DATA.members.map((member) => ({ ...member }));
}

function createInitialBatch(): BatchItem[] {
  return SEED_DATA.initialBatch.map((item) => ({
    ...item,
    optedInMemberIds: [...item.optedInMemberIds],
  }));
}

function readLocalState(): LocalPersistedState | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STATE_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<LocalPersistedState>;
    if (Array.isArray(parsed.members) && Array.isArray(parsed.batch)) {
      return {
        members: parsed.members,
        batch: parsed.batch,
        latestOrder: parsed.latestOrder ?? null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeLocalState(state: LocalPersistedState): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(LOCAL_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsers.
  }
}

export function PantryProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<HouseMember[]>(createInitialMembers);
  const [batch, setBatch] = useState<BatchItem[]>(createInitialBatch);
  const [latestOrder, setLatestOrder] = useState<BatchOrderRecord | null>(null);
  const [activeMemberId, setActiveMemberId] = useState<string>(
    SEED_DATA.members[0]?.id ?? "m1",
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(true);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [storageMode, setStorageMode] = useState<"postgres" | "local">(
    "postgres",
  );
  const [toast, setToast] = useState<string | null>(null);
  const [isPersonaSheetOpen, setPersonaSheetOpen] = useState<boolean>(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;

    async function hydrateFromApi() {
      let savedPersona: string | null = null;
      try {
        savedPersona = window.localStorage.getItem(ACTIVE_MEMBER_STORAGE_KEY);
      } catch {
        savedPersona = null;
      }

      try {
        const response = await fetch("/api/pantry", { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const snapshot = (await response.json()) as PantrySnapshot;
        if (cancelled) {
          return;
        }
        setMembers(snapshot.members);
        setBatch(snapshot.batch);
        setLatestOrder(snapshot.latestOrder);
        if (
          savedPersona &&
          snapshot.members.some((member) => member.id === savedPersona)
        ) {
          setActiveMemberId(savedPersona);
        }
        setStorageMode("postgres");
        writeLocalState({
          members: snapshot.members,
          batch: snapshot.batch,
          latestOrder: snapshot.latestOrder,
        });
      } catch {
        if (cancelled) {
          return;
        }
        const local = readLocalState();
        if (local) {
          setMembers(local.members);
          setBatch(local.batch);
          setLatestOrder(local.latestOrder);
          if (
            savedPersona &&
            local.members.some((member) => member.id === savedPersona)
          ) {
            setActiveMemberId(savedPersona);
          }
        } else if (
          savedPersona &&
          SEED_DATA.members.some((member) => member.id === savedPersona)
        ) {
          setActiveMemberId(savedPersona);
        }
        setStorageMode("local");
      } finally {
        if (!cancelled) {
          setIsSyncing(false);
        }
      }
    }

    void hydrateFromApi();

    return () => {
      cancelled = true;
    };
  }, []);

  const persistLocal = useCallback(
    (
      nextMembers: HouseMember[],
      nextBatch: BatchItem[],
      nextOrder: BatchOrderRecord | null,
    ) => {
      writeLocalState({
        members: nextMembers,
        batch: nextBatch,
        latestOrder: nextOrder,
      });
    },
    [],
  );

  const activeMember = useMemo(
    () =>
      members.find((member) => member.id === activeMemberId) ??
      members[0] ??
      SEED_DATA.members[0],
    [members, activeMemberId],
  );

  const splitResult = useMemo(
    () =>
      calculateBatchSplit(
        batch,
        SEED_DATA.catalog,
        members,
        SEED_DATA.house.deliveryFeeEur,
      ),
    [batch, members],
  );

  const switchPersona = useCallback(
    (memberId: string) => {
      const target = members.find((member) => member.id === memberId);
      if (!target) {
        return;
      }
      setActiveMemberId(memberId);
      setPersonaSheetOpen(false);
      try {
        window.localStorage.setItem(ACTIVE_MEMBER_STORAGE_KEY, memberId);
      } catch {
        // Ignore storage errors.
      }
      showToast(`Switched demo view to ${target.name} (${target.room})`);
    },
    [members, showToast],
  );

  const toggleAway = useCallback(
    async (memberId?: string) => {
      const targetId = memberId ?? activeMember.id;
      const target = members.find((member) => member.id === targetId);
      if (!target) {
        return;
      }

      const nextAway = !target.isAwayThisWeek;
      const nextMembers = members.map((member) =>
        member.id === targetId
          ? { ...member, isAwayThisWeek: nextAway }
          : member,
      );
      setMembers(nextMembers);
      persistLocal(nextMembers, batch, latestOrder);
      showToast(
        nextAway
          ? `${target.name} marked Away — excluded from this week's split`
          : `${target.name} is Home this week`,
      );

      try {
        const res = await fetch(`/api/pantry/members/${targetId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isAwayThisWeek: nextAway }),
        });
        if (res.ok) {
          setStorageMode("postgres");
        }
      } catch {
        setStorageMode("local");
      }
    },
    [activeMember.id, batch, latestOrder, members, persistLocal, showToast],
  );

  const setDietary = useCallback(
    async (dietary: DietaryTag, memberId?: string) => {
      const targetId = memberId ?? activeMember.id;
      const nextMembers = members.map((member) =>
        member.id === targetId ? { ...member, dietary } : member,
      );
      setMembers(nextMembers);
      persistLocal(nextMembers, batch, latestOrder);
      showToast(`Updated dietary preference to ${dietary}`);

      try {
        const res = await fetch(`/api/pantry/members/${targetId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dietary }),
        });
        if (res.ok) {
          setStorageMode("postgres");
        }
      } catch {
        setStorageMode("local");
      }
    },
    [activeMember.id, batch, latestOrder, members, persistLocal, showToast],
  );

  const addToBatch = useCallback(
    async ({
      productId,
      splitMode = "all_home",
      status = "running_low",
      quantity = 1,
    }: {
      productId: string;
      splitMode?: SplitMode;
      status?: StockStatus;
      quantity?: number;
    }) => {
      const product = SEED_DATA.catalog.find((item) => item.id === productId);
      if (!product) {
        return;
      }

      const existing = batch.find((item) => item.productId === productId);
      const optedInIds =
        splitMode === "opt_in" ? [activeMember.id] : [];

      let nextBatch: BatchItem[];
      if (existing) {
        nextBatch = batch.map((item) =>
          item.id === existing.id
            ? {
                ...item,
                quantity: Math.min(99, item.quantity + quantity),
                status,
                optedInMemberIds:
                  splitMode === "opt_in"
                    ? Array.from(
                        new Set([...item.optedInMemberIds, activeMember.id]),
                      )
                    : item.optedInMemberIds,
              }
            : item,
        );
      } else {
        const newItem: BatchItem = {
          id: `b-local-${Date.now()}`,
          productId,
          quantity,
          status,
          splitMode,
          optedInMemberIds: optedInIds,
          addedByMemberId: activeMember.id,
        };
        nextBatch = [...batch, newItem];
      }

      setBatch(nextBatch);
      persistLocal(members, nextBatch, latestOrder);
      showToast(
        existing
          ? `Added +${quantity} ${product.name} to Sunday's batch`
          : `Queued ${product.name} for Sunday's batch`,
      );

      try {
        const res = await fetch("/api/pantry/batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId,
            quantity,
            status,
            splitMode,
            optedInMemberIds: optedInIds,
            addedByMemberId: activeMember.id,
          }),
        });
        if (res.ok) {
          const payload = (await res.json()) as { item: BatchItem };
          setBatch((current) => {
            const matched = current.some((entry) => entry.id === payload.item.id);
            const replaced = matched
              ? current.map((entry) =>
                  entry.id === payload.item.id ? payload.item : entry,
                )
              : current.map((entry) =>
                  entry.productId === payload.item.productId
                    ? payload.item
                    : entry,
                );
            persistLocal(members, replaced, latestOrder);
            return replaced;
          });
          setStorageMode("postgres");
        }
      } catch {
        setStorageMode("local");
      }
    },
    [activeMember.id, batch, latestOrder, members, persistLocal, showToast],
  );

  const removeBatchItem = useCallback(
    async (itemId: string) => {
      const nextBatch = batch.filter((item) => item.id !== itemId);
      setBatch(nextBatch);
      persistLocal(members, nextBatch, latestOrder);
      showToast("Removed item from batch");

      try {
        const res = await fetch(`/api/pantry/batch/${itemId}`, {
          method: "DELETE",
        });
        if (res.ok) {
          setStorageMode("postgres");
        }
      } catch {
        setStorageMode("local");
      }
    },
    [batch, latestOrder, members, persistLocal, showToast],
  );

  const updateBatchQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (quantity <= 0) {
        await removeBatchItem(itemId);
        return;
      }

      const clamped = Math.min(99, quantity);
      const nextBatch = batch.map((item) =>
        item.id === itemId ? { ...item, quantity: clamped } : item,
      );
      setBatch(nextBatch);
      persistLocal(members, nextBatch, latestOrder);

      try {
        const res = await fetch(`/api/pantry/batch/${itemId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity: clamped }),
        });
        if (res.ok) {
          setStorageMode("postgres");
        }
      } catch {
        setStorageMode("local");
      }
    },
    [batch, latestOrder, members, persistLocal, removeBatchItem],
  );

  const updateBatchStatus = useCallback(
    async (itemId: string, status: StockStatus) => {
      const nextBatch = batch.map((item) =>
        item.id === itemId ? { ...item, status } : item,
      );
      setBatch(nextBatch);
      persistLocal(members, nextBatch, latestOrder);

      try {
        const res = await fetch(`/api/pantry/batch/${itemId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        if (res.ok) {
          setStorageMode("postgres");
        }
      } catch {
        setStorageMode("local");
      }
    },
    [batch, latestOrder, members, persistLocal],
  );

  const updateBatchSplitMode = useCallback(
    async (itemId: string, splitMode: SplitMode) => {
      const current = batch.find((item) => item.id === itemId);
      if (!current) {
        return;
      }

      const nextOptedIn =
        splitMode === "opt_in" && current.optedInMemberIds.length === 0
          ? [activeMember.id]
          : current.optedInMemberIds;

      const nextBatch = batch.map((item) =>
        item.id === itemId
          ? { ...item, splitMode, optedInMemberIds: nextOptedIn }
          : item,
      );
      setBatch(nextBatch);
      persistLocal(members, nextBatch, latestOrder);

      try {
        const res = await fetch(`/api/pantry/batch/${itemId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ splitMode, optedInMemberIds: nextOptedIn }),
        });
        if (res.ok) {
          setStorageMode("postgres");
        }
      } catch {
        setStorageMode("local");
      }
    },
    [activeMember.id, batch, latestOrder, members, persistLocal],
  );

  const toggleMemberOptIn = useCallback(
    async (itemId: string, memberId: string) => {
      const targetItem = batch.find((item) => item.id === itemId);
      if (!targetItem) {
        return;
      }

      const alreadyOptedIn = targetItem.optedInMemberIds.includes(memberId);
      const nextOptedIn = alreadyOptedIn
        ? targetItem.optedInMemberIds.filter((id) => id !== memberId)
        : [...targetItem.optedInMemberIds, memberId];

      const nextBatch = batch.map((item) =>
        item.id === itemId
          ? {
              ...item,
              splitMode: "opt_in" as SplitMode,
              optedInMemberIds: nextOptedIn,
            }
          : item,
      );
      setBatch(nextBatch);
      persistLocal(members, nextBatch, latestOrder);

      try {
        const res = await fetch(`/api/pantry/batch/${itemId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            splitMode: "opt_in",
            optedInMemberIds: nextOptedIn,
          }),
        });
        if (res.ok) {
          setStorageMode("postgres");
        }
      } catch {
        setStorageMode("local");
      }
    },
    [batch, latestOrder, members, persistLocal],
  );

  const confirmBatchOrder =
    useCallback(async (): Promise<BatchOrderRecord | null> => {
      const summaryText = formatBatchSummary(SEED_DATA.house, splitResult);
      const fallbackOrder: BatchOrderRecord = {
        id: `local-${Date.now()}`,
        referenceCode: `ML-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        totalEur: splitResult.grandTotal,
        activeMemberCount: splitResult.activePayerCount,
        summaryText,
        confirmedByMemberId: activeMember.id,
        createdAt: new Date().toISOString(),
      };

      try {
        const res = await fetch("/api/pantry/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirmedByMemberId: activeMember.id }),
        });
        if (res.ok) {
          const payload = (await res.json()) as { order: BatchOrderRecord };
          setLatestOrder(payload.order);
          persistLocal(members, batch, payload.order);
          setStorageMode("postgres");
          showToast(`Batch order ${payload.order.referenceCode} sent!`);
          return payload.order;
        }
      } catch {
        setStorageMode("local");
      }

      setLatestOrder(fallbackOrder);
      persistLocal(members, batch, fallbackOrder);
      showToast(`Batch order ${fallbackOrder.referenceCode} sent!`);
      return fallbackOrder;
    }, [
      activeMember.id,
      batch,
      members,
      persistLocal,
      showToast,
      splitResult,
    ]);

  const resetDemoData = useCallback(async () => {
    setIsResetting(true);
    const initialMembers = createInitialMembers();
    const initialBatch = createInitialBatch();

    try {
      const res = await fetch("/api/pantry/reset", { method: "POST" });
      if (res.ok) {
        const snapshot = (await res.json()) as PantrySnapshot;
        setMembers(snapshot.members);
        setBatch(snapshot.batch);
        setLatestOrder(snapshot.latestOrder);
        setActiveMemberId(SEED_DATA.members[0]?.id ?? "m1");
        try {
          window.localStorage.setItem(
            ACTIVE_MEMBER_STORAGE_KEY,
            SEED_DATA.members[0]?.id ?? "m1",
          );
        } catch {
          // Ignore storage errors.
        }
        persistLocal(snapshot.members, snapshot.batch, snapshot.latestOrder);
        setStorageMode("postgres");
        showToast("Demo data reset to Maison Louise seed state");
        return;
      }
    } catch {
      setStorageMode("local");
    } finally {
      setIsResetting(false);
    }

    setMembers(initialMembers);
    setBatch(initialBatch);
    setLatestOrder(null);
    setActiveMemberId(SEED_DATA.members[0]?.id ?? "m1");
    persistLocal(initialMembers, initialBatch, null);
    showToast("Demo data reset to Maison Louise seed state");
  }, [persistLocal, showToast]);

  const value = useMemo<PantryContextValue>(
    () => ({
      house: SEED_DATA.house,
      catalog: SEED_DATA.catalog,
      members,
      batch,
      latestOrder,
      activeMember,
      activeMemberId,
      splitResult,
      isSyncing,
      isResetting,
      storageMode,
      toast,
      isPersonaSheetOpen,
      setPersonaSheetOpen,
      switchPersona,
      toggleAway,
      setDietary,
      addToBatch,
      updateBatchQuantity,
      updateBatchStatus,
      updateBatchSplitMode,
      toggleMemberOptIn,
      removeBatchItem,
      confirmBatchOrder,
      resetDemoData,
      showToast,
    }),
    [
      members,
      batch,
      latestOrder,
      activeMember,
      activeMemberId,
      splitResult,
      isSyncing,
      isResetting,
      storageMode,
      toast,
      isPersonaSheetOpen,
      switchPersona,
      toggleAway,
      setDietary,
      addToBatch,
      updateBatchQuantity,
      updateBatchStatus,
      updateBatchSplitMode,
      toggleMemberOptIn,
      removeBatchItem,
      confirmBatchOrder,
      resetDemoData,
      showToast,
    ],
  );

  return <PantryContext value={value}>{children}</PantryContext>;
}

export function usePantry(): PantryContextValue {
  const ctx = useContext(PantryContext);
  if (!ctx) {
    throw new Error("usePantry must be used within a PantryProvider");
  }
  return ctx;
}
