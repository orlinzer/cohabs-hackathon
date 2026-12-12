export type DietaryTag = "vegan" | "vegetarian" | "pescetarian" | "none";
export type StockStatus = "in_stock" | "running_low" | "out";
export type SplitMode = "all_home" | "opt_in";
export type Category =
  | "Kitchen Basics"
  | "Coffee & Drinks"
  | "Cleaning & Home"
  | "Fresh Shared";

export type ProductSource = "seed" | "scraped" | "custom";

export interface HouseMember {
  id: string;
  houseId?: string;
  userId?: string | null;
  name: string;
  room: string;
  avatarInitials: string;
  dietary: DietaryTag;
  isAwayThisWeek: boolean;
}

export interface CatalogProduct {
  id: string;
  name: string;
  brand: string;
  store: string;
  category: Category;
  unit: string;
  priceEur: number;
  imageUrl?: string;
  dietaryTags: DietaryTag[];
  isStaple: boolean;
  source?: ProductSource;
  externalCode?: string | null;
  lastScrapedAt?: string | null;
}

export interface BatchItem {
  id: string;
  houseId?: string;
  productId: string;
  quantity: number;
  status: StockStatus;
  splitMode: SplitMode;
  optedInMemberIds: string[];
  addedByMemberId: string;
  isRecurring?: boolean;
}

export interface HouseInfo {
  id: string;
  name: string;
  neighborhood: string;
  nextBatchCutoff: string;
  deliveryFeeEur: number;
  inviteCode?: string;
}

export interface SeedData {
  house: HouseInfo;
  members: HouseMember[];
  catalog: CatalogProduct[];
  initialBatch: BatchItem[];
}

export interface BatchOrderRecord {
  id: string;
  houseId?: string;
  referenceCode: string;
  totalEur: number;
  activeMemberCount: number;
  summaryText: string;
  confirmedByMemberId: string;
  createdAt: string;
}

export interface ScrapeRunRecord {
  id: string;
  store: string;
  source: string;
  status: string;
  itemsFetched: number;
  itemsUpserted: number;
  notes: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface ItemSplitBreakdown {
  item: BatchItem;
  product: CatalogProduct;
  lineTotal: number;
  eligibleMemberIds: string[];
  perMemberShare: number;
}

export interface MemberItemLine {
  itemId: string;
  productName: string;
  brand: string;
  unit: string;
  quantity: number;
  splitMode: SplitMode;
  shareEur: number;
}

export interface MemberSplitBreakdown {
  member: HouseMember;
  itemsSubtotal: number;
  deliveryShare: number;
  total: number;
  lines: MemberItemLine[];
}

export interface BatchSplitResult {
  items: ItemSplitBreakdown[];
  memberBreakdowns: MemberSplitBreakdown[];
  itemsSubtotal: number;
  deliveryFeeEur: number;
  deliveryPerPerson: number;
  grandTotal: number;
  activePayerCount: number;
  deliverySaved: number;
  estimatedBulkSavings: number;
}

export interface AuthUserSummary {
  id: string;
  name: string;
  email: string;
  role: "member" | "admin";
}

export interface PantrySnapshot {
  house: HouseInfo;
  houses: HouseInfo[];
  catalog: CatalogProduct[];
  members: HouseMember[];
  batch: BatchItem[];
  latestOrder: BatchOrderRecord | null;
  recentOrders: BatchOrderRecord[];
  demoMode: boolean;
  currentUser: AuthUserSummary | null;
  currentMemberId: string | null;
}
