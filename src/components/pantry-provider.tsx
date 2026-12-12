"use client";

import { useRouter } from "next/navigation";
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
  AuthUserSummary,
  BatchItem,
  BatchOrderRecord,
  BatchSplitResult,
  CatalogProduct,
  Category,
  DietaryTag,
  HouseInfo,
  HouseMember,
  PantrySnapshot,
  SplitMode,
  StockStatus,
} from "@/lib/pantry-types";
import { rememberAccountOnDevice } from "@/lib/remembered-accounts";
import { SEED_DATA } from "@/lib/seed-data";
import { calculateBatchSplit, formatBatchSummary } from "@/lib/split";

const ACTIVE_HOUSE_STORAGE_KEY = "cohabs_active_house_id";
const LOCAL_STATE_STORAGE_KEY = "cohabs_pantry_state_v2";

interface LocalPersistedState {
  house: HouseInfo;
  houses: HouseInfo[];
  catalog: CatalogProduct[];
  members: HouseMember[];
  batch: BatchItem[];
  latestOrder: BatchOrderRecord | null;
  recentOrders: BatchOrderRecord[];
}

interface PantryContextValue {
  house: HouseInfo;
  houses: HouseInfo[];
  catalog: CatalogProduct[];
  members: HouseMember[];
  batch: BatchItem[];
  latestOrder: BatchOrderRecord | null;
  recentOrders: BatchOrderRecord[];
  currentUser: AuthUserSummary;
  activeMember: HouseMember;
  activeMemberId: string;
  splitResult: BatchSplitResult;
  isSyncing: boolean;
  isResetting: boolean;
  demoMode: boolean;
  storageMode: "postgres" | "local";
  toast: string | null;
  isAccountSheetOpen: boolean;
  setAccountSheetOpen: (open: boolean) => void;
  signOut: () => Promise<void>;
  switchHouse: (houseId: string) => Promise<void>;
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
  toggleRecurring: (itemId: string) => Promise<void>;
  toggleMemberOptIn: (itemId: string, memberId: string) => Promise<void>;
  removeBatchItem: (itemId: string) => Promise<void>;
  createCustomProduct: (input: {
    name: string;
    brand: string;
    store: string;
    category: Category;
    unit: string;
    priceEur: number;
    dietaryTags: DietaryTag[];
    isStaple: boolean;
  }) => Promise<CatalogProduct | null>;
  joinHouse: (input: {
    inviteCode: string;
    name: string;
    room: string;
    dietary: DietaryTag;
  }) => Promise<{ house: HouseInfo; member: HouseMember } | null>;
  confirmBatchOrder: () => Promise<BatchOrderRecord | null>;
  resetDemoData: () => Promise<void>;
  showToast: (message: string) => void;
}

const PantryContext = createContext<PantryContextValue | null>(null);

function createInitialHouse(): HouseInfo {
  return { ...SEED_DATA.house, inviteCode: "LOUISE-2026" };
}

function createInitialCatalog(): CatalogProduct[] {
  return SEED_DATA.catalog.map((product) => ({
    ...product,
    dietaryTags: [...product.dietaryTags],
    source: "seed",
  }));
}

function createInitialMembers(): HouseMember[] {
  return SEED_DATA.members.map((member) => ({
    ...member,
    houseId: SEED_DATA.house.id,
  }));
}

function createInitialBatch(): BatchItem[] {
  return SEED_DATA.initialBatch.map((item) => ({
    ...item,
    houseId: SEED_DATA.house.id,
    isRecurring: false,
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
        house: parsed.house ?? createInitialHouse(),
        houses: Array.isArray(parsed.houses)
          ? parsed.houses
          : [createInitialHouse()],
        catalog: Array.isArray(parsed.catalog)
          ? parsed.catalog
          : createInitialCatalog(),
        members: parsed.members,
        batch: parsed.batch,
        latestOrder: parsed.latestOrder ?? null,
        recentOrders: Array.isArray(parsed.recentOrders)
          ? parsed.recentOrders
          : [],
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
    // Ignore storage quota errors.
  }
}

export function PantryProvider({
  initialUser,
  children,
}: {
  initialUser: AuthUserSummary;
  children: ReactNode;
}) {
  const router = useRouter();
  const [snapshotUser, setSnapshotUser] = useState<AuthUserSummary | null>(
    null,
  );
  const currentUser = snapshotUser ?? initialUser;
  const [house, setHouse] = useState<HouseInfo>(createInitialHouse);
  const [houses, setHouses] = useState<HouseInfo[]>(() => [
    createInitialHouse(),
  ]);
  const [catalog, setCatalog] = useState<CatalogProduct[]>(createInitialCatalog);
  const [members, setMembers] = useState<HouseMember[]>(createInitialMembers);
  const [batch, setBatch] = useState<BatchItem[]>(createInitialBatch);
  const [latestOrder, setLatestOrder] = useState<BatchOrderRecord | null>(null);
  const [recentOrders, setRecentOrders] = useState<BatchOrderRecord[]>([]);
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [activeHouseId, setActiveHouseId] = useState<string>(SEED_DATA.house.id);
  const [activeMemberId, setActiveMemberId] = useState<string>(
    SEED_DATA.members[0]?.id ?? "m1",
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(true);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [storageMode, setStorageMode] = useState<"postgres" | "local">(
    "postgres",
  );
  const [toast, setToast] = useState<string | null>(null);
  const [isAccountSheetOpen, setAccountSheetOpen] = useState<boolean>(false);

  useEffect(() => {
    rememberAccountOnDevice({
      email: initialUser.email,
      name: initialUser.name,
    });
  }, [initialUser.email, initialUser.name]);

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

  const applySnapshot = useCallback(
    (snapshot: PantrySnapshot) => {
      setHouse(snapshot.house);
      setHouses(snapshot.houses);
      setCatalog(snapshot.catalog);
      setMembers(snapshot.members);
      setBatch(snapshot.batch);
      setLatestOrder(snapshot.latestOrder);
      setRecentOrders(snapshot.recentOrders);
      setDemoMode(snapshot.demoMode);
      setActiveHouseId(snapshot.house.id);
      if (snapshot.currentUser) {
        setSnapshotUser(snapshot.currentUser);
      }

      const linkedMember =
        (snapshot.currentMemberId &&
          snapshot.members.find(
            (member) => member.id === snapshot.currentMemberId,
          )) ||
        snapshot.members.find(
          (member) => member.userId === currentUser.id,
        ) ||
        snapshot.members[0];

      if (linkedMember) {
        setActiveMemberId(linkedMember.id);
      }

      writeLocalState({
        house: snapshot.house,
        houses: snapshot.houses,
        catalog: snapshot.catalog,
        members: snapshot.members,
        batch: snapshot.batch,
        latestOrder: snapshot.latestOrder,
        recentOrders: snapshot.recentOrders,
      });
    },
    [currentUser.id],
  );

  const fetchSnapshot = useCallback(
    async (requestedHouseId?: string) => {
      let savedHouseId: string | null = null;
      try {
        savedHouseId = window.localStorage.getItem(ACTIVE_HOUSE_STORAGE_KEY);
      } catch {
        savedHouseId = null;
      }

      const houseToFetch = requestedHouseId ?? savedHouseId ?? SEED_DATA.house.id;
      const url = `/api/pantry?houseId=${encodeURIComponent(houseToFetch)}`;

      try {
        const response = await fetch(url, { cache: "no-store" });
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const snapshot = (await response.json()) as PantrySnapshot;
        applySnapshot(snapshot);
        setStorageMode("postgres");
      } catch {
        const local = readLocalState();
        if (local) {
          setHouse(local.house);
          setHouses(local.houses);
          setCatalog(local.catalog);
          setMembers(local.members);
          setBatch(local.batch);
          setLatestOrder(local.latestOrder);
          setRecentOrders(local.recentOrders);
          const matchedMember = local.members.find(
            (member) => member.userId === currentUser.id,
          );
          if (matchedMember) {
            setActiveMemberId(matchedMember.id);
          }
        }
        setStorageMode("local");
      } finally {
        setIsSyncing(false);
      }
    },
    [applySnapshot, currentUser.id, router],
  );

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        return fetchSnapshot();
      }
      return undefined;
    });

    const handleFocus = () => {
      void fetchSnapshot(activeHouseId);
    };
    window.addEventListener("focus", handleFocus);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchSnapshot(activeHouseId);
      }
    }, 12000);

    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
      window.clearInterval(interval);
    };
  }, [activeHouseId, fetchSnapshot]);

  const persistLocal = useCallback(
    (
      nextMembers: HouseMember[],
      nextBatch: BatchItem[],
      nextOrder: BatchOrderRecord | null,
      nextOrders: BatchOrderRecord[] = recentOrders,
      nextCatalog: CatalogProduct[] = catalog,
      nextHouse: HouseInfo = house,
      nextHouses: HouseInfo[] = houses,
    ) => {
      writeLocalState({
        house: nextHouse,
        houses: nextHouses,
        catalog: nextCatalog,
        members: nextMembers,
        batch: nextBatch,
        latestOrder: nextOrder,
        recentOrders: nextOrders,
      });
    },
    [catalog, house, houses, recentOrders],
  );

  const activeMember = useMemo(
    () =>
      members.find((member) => member.id === activeMemberId) ??
      members[0] ?? {
        id: "guest",
        name: "House Guest",
        room: "Guest",
        avatarInitials: "HG",
        dietary: "none" as DietaryTag,
        isAwayThisWeek: false,
      },
    [members, activeMemberId],
  );

  const splitResult = useMemo(
    () =>
      calculateBatchSplit(batch, catalog, members, house.deliveryFeeEur),
    [batch, catalog, house.deliveryFeeEur, members],
  );

  const signOut = useCallback(async () => {
    setAccountSheetOpen(false);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Redirect to /login regardless so session state resets cleanly.
    }
    router.replace("/login");
    router.refresh();
  }, [router]);

  const switchHouse = useCallback(
    async (houseId: string) => {
      try {
        window.localStorage.setItem(ACTIVE_HOUSE_STORAGE_KEY, houseId);
      } catch {
        // Ignore storage errors.
      }
      setActiveHouseId(houseId);
      await fetchSnapshot(houseId);
      showToast("Switched active Cohabs house");
    },
    [fetchSnapshot, showToast],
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
      const product = catalog.find((item) => item.id === productId);
      if (!product) {
        return;
      }

      const existing = batch.find((item) => item.productId === productId);
      const optedInIds = splitMode === "opt_in" ? [activeMember.id] : [];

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
          houseId: house.id,
          productId,
          quantity,
          status,
          splitMode,
          optedInMemberIds: optedInIds,
          addedByMemberId: activeMember.id,
          isRecurring: false,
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
            houseId: house.id,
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
            const matched = current.some(
              (entry) => entry.id === payload.item.id,
            );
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
    [
      activeMember.id,
      batch,
      catalog,
      house.id,
      latestOrder,
      members,
      persistLocal,
      showToast,
    ],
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

  const toggleRecurring = useCallback(
    async (itemId: string) => {
      const current = batch.find((item) => item.id === itemId);
      if (!current) {
        return;
      }

      const nextRecurring = !current.isRecurring;
      const nextBatch = batch.map((item) =>
        item.id === itemId ? { ...item, isRecurring: nextRecurring } : item,
      );
      setBatch(nextBatch);
      persistLocal(members, nextBatch, latestOrder);
      showToast(
        nextRecurring
          ? "Marked as weekly recurring staple"
          : "Removed weekly recurring flag",
      );

      try {
        const res = await fetch(`/api/pantry/batch/${itemId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isRecurring: nextRecurring }),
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

  const createCustomProduct = useCallback(
    async (input: {
      name: string;
      brand: string;
      store: string;
      category: Category;
      unit: string;
      priceEur: number;
      dietaryTags: DietaryTag[];
      isStaple: boolean;
    }): Promise<CatalogProduct | null> => {
      try {
        const res = await fetch("/api/pantry/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const payload = (await res.json()) as { product: CatalogProduct };
          const nextCatalog = [payload.product, ...catalog];
          setCatalog(nextCatalog);
          persistLocal(
            members,
            batch,
            latestOrder,
            recentOrders,
            nextCatalog,
          );
          setStorageMode("postgres");
          showToast(`Added "${payload.product.name}" to catalog`);
          return payload.product;
        }
      } catch {
        setStorageMode("local");
      }

      const fallbackProduct: CatalogProduct = {
        id: `custom-local-${Date.now()}`,
        ...input,
        imageUrl: "/images/products/fallback.svg",
        source: "custom",
      };
      const nextCatalog = [fallbackProduct, ...catalog];
      setCatalog(nextCatalog);
      persistLocal(members, batch, latestOrder, recentOrders, nextCatalog);
      showToast(`Added "${fallbackProduct.name}" to catalog`);
      return fallbackProduct;
    },
    [
      batch,
      catalog,
      latestOrder,
      members,
      persistLocal,
      recentOrders,
      showToast,
    ],
  );

  const joinHouse = useCallback(
    async (input: {
      inviteCode: string;
      name: string;
      room: string;
      dietary: DietaryTag;
    }): Promise<{ house: HouseInfo; member: HouseMember } | null> => {
      const res = await fetch("/api/pantry/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        return null;
      }
      const result = (await res.json()) as {
        house: HouseInfo;
        member: HouseMember;
      };
      try {
        window.localStorage.setItem(ACTIVE_HOUSE_STORAGE_KEY, result.house.id);
      } catch {
        // Ignore storage errors.
      }
      await fetchSnapshot(result.house.id);
      showToast(`Joined ${result.house.name} as ${result.member.name}`);
      return result;
    },
    [fetchSnapshot, showToast],
  );

  const confirmBatchOrder =
    useCallback(async (): Promise<BatchOrderRecord | null> => {
      const summaryText = formatBatchSummary(house, splitResult);
      const fallbackOrder: BatchOrderRecord = {
        id: `local-${Date.now()}`,
        houseId: house.id,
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
          body: JSON.stringify({
            houseId: house.id,
            confirmedByMemberId: activeMember.id,
          }),
        });
        if (res.ok) {
          const payload = (await res.json()) as { order: BatchOrderRecord };
          const nextOrders = [payload.order, ...recentOrders];
          setLatestOrder(payload.order);
          setRecentOrders(nextOrders);
          persistLocal(members, batch, payload.order, nextOrders);
          setStorageMode("postgres");
          showToast(`Batch order ${payload.order.referenceCode} sent!`);
          return payload.order;
        }
      } catch {
        setStorageMode("local");
      }

      const nextOrders = [fallbackOrder, ...recentOrders];
      setLatestOrder(fallbackOrder);
      setRecentOrders(nextOrders);
      persistLocal(members, batch, fallbackOrder, nextOrders);
      showToast(`Batch order ${fallbackOrder.referenceCode} sent!`);
      return fallbackOrder;
    }, [
      activeMember.id,
      batch,
      house,
      members,
      persistLocal,
      recentOrders,
      showToast,
      splitResult,
    ]);

  const resetDemoData = useCallback(async () => {
    setIsResetting(true);

    try {
      const res = await fetch("/api/pantry/reset", { method: "POST" });
      if (res.status === 403 || res.status === 401) {
        showToast("Admin permission required to reset house data");
        return;
      }
      if (res.ok) {
        const snapshot = (await res.json()) as PantrySnapshot;
        try {
          window.localStorage.setItem(
            ACTIVE_HOUSE_STORAGE_KEY,
            snapshot.house.id,
          );
        } catch {
          // Ignore storage errors.
        }
        applySnapshot(snapshot);
        setStorageMode("postgres");
        showToast("House data reset to Maison Louise baseline");
        return;
      }
    } catch {
      setStorageMode("local");
    } finally {
      setIsResetting(false);
    }

    showToast("Could not reset house data while offline");
  }, [applySnapshot, showToast]);

  const value = useMemo<PantryContextValue>(
    () => ({
      house,
      houses,
      catalog,
      members,
      batch,
      latestOrder,
      recentOrders,
      currentUser,
      activeMember,
      activeMemberId,
      splitResult,
      isSyncing,
      isResetting,
      demoMode,
      storageMode,
      toast,
      isAccountSheetOpen,
      setAccountSheetOpen,
      signOut,
      switchHouse,
      toggleAway,
      setDietary,
      addToBatch,
      updateBatchQuantity,
      updateBatchStatus,
      updateBatchSplitMode,
      toggleRecurring,
      toggleMemberOptIn,
      removeBatchItem,
      createCustomProduct,
      joinHouse,
      confirmBatchOrder,
      resetDemoData,
      showToast,
    }),
    [
      house,
      houses,
      catalog,
      members,
      batch,
      latestOrder,
      recentOrders,
      currentUser,
      activeMember,
      activeMemberId,
      splitResult,
      isSyncing,
      isResetting,
      demoMode,
      storageMode,
      toast,
      isAccountSheetOpen,
      signOut,
      switchHouse,
      toggleAway,
      setDietary,
      addToBatch,
      updateBatchQuantity,
      updateBatchStatus,
      updateBatchSplitMode,
      toggleRecurring,
      toggleMemberOptIn,
      removeBatchItem,
      createCustomProduct,
      joinHouse,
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
