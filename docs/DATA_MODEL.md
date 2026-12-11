# Data Model & Split Logic

## Core TypeScript Interfaces

```ts
export type DietaryTag = 'vegan' | 'vegetarian' | 'pescetarian' | 'none';
export type StockStatus = 'in_stock' | 'running_low' | 'out';
export type SplitMode = 'all_home' | 'opt_in';
export type Category = 'Kitchen Basics' | 'Coffee & Drinks' | 'Cleaning & Home' | 'Fresh Shared';

export interface HouseMember {
  id: string;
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
  store: 'Delhaize' | 'Colruyt';
  category: Category;
  unit: string;
  priceEur: number;
  dietaryTags: DietaryTag[];
  isStaple: boolean;
}

export interface BatchItem {
  id: string;
  productId: string;
  quantity: number;
  status: StockStatus;
  splitMode: SplitMode;
  optedInMemberIds: string[]; // Used when splitMode === 'opt_in'
  addedByMemberId: string;
}

```

## Fair Split Calculation Rules

1. **Eligible Members per Item:**
* If `splitMode === 'all_home'`: all `HouseMember`s where `isAwayThisWeek === false`.
* If `splitMode === 'opt_in'`: all `HouseMember`s whose `id` is in `optedInMemberIds` AND `isAwayThisWeek === false`.
* Fallback: if 0 members are eligible, assign cost to `addedByMemberId`.


2. **Item Cost:** `lineTotal = product.priceEur * item.quantity`.
3. **Per-Member Share:** `lineTotal / eligibleMembers.length`, rounded to 2 decimal places (EUR).
4. **Delivery Fee:** Flat `€5.95` delivery fee split evenly across all members who have a non-zero subtotal in the batch.
5. **Summary Export Format (Plain Text for Copy Button):**
```text
🛒 Maison Louise — Weekly Batch Order (Sun 18:00)
Total: €XX.XX (12 housemates)

Items:
- 2x Delhaize Extra Virgin Olive Oil 1L (€19.98)
...

Split per person:
- Or: €6.40
- Tali: €6.40
...

```
