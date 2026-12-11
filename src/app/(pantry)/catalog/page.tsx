"use client";

import { Check, Plus, Search, Store, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { usePantry } from "@/components/pantry-provider";
import type { Category, DietaryTag, SplitMode } from "@/lib/pantry-types";
import { formatEur } from "@/lib/split";

const CATEGORIES: ("All" | Category)[] = [
  "All",
  "Kitchen Basics",
  "Coffee & Drinks",
  "Cleaning & Home",
  "Fresh Shared",
];

const DIETARY_FILTERS: { id: "all" | DietaryTag; label: string }[] = [
  { id: "all", label: "All Diets" },
  { id: "vegan", label: "Vegan" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "pescetarian", label: "Pescetarian" },
];

export default function CatalogPage() {
  const { catalog, batch, addToBatch } = usePantry();

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | Category>(
    "All",
  );
  const [selectedDietary, setSelectedDietary] = useState<"all" | DietaryTag>(
    "all",
  );
  const [splitChoiceByProduct, setSplitChoiceByProduct] = useState<
    Record<string, SplitMode>
  >({});

  const batchByProductId = useMemo(
    () => new Map(batch.map((item) => [item.productId, item])),
    [batch],
  );

  const filteredCatalog = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return catalog.filter((product) => {
      if (
        selectedCategory !== "All" &&
        product.category !== selectedCategory
      ) {
        return false;
      }
      if (
        selectedDietary !== "all" &&
        !product.dietaryTags.includes(selectedDietary)
      ) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.brand.toLowerCase().includes(normalizedQuery) ||
        product.store.toLowerCase().includes(normalizedQuery) ||
        product.category.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [catalog, query, selectedCategory, selectedDietary]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#1C1917]">
          Brussels Catalog
        </h1>
        <p className="mt-0.5 text-xs text-[#57534E]">
          Delhaize &amp; Colruyt staples in EUR. Queue items for Sunday&apos;s
          batch delivery.
        </p>
      </div>

      {/* Search bar */}
      <label className="relative block">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#57534E]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search olive oil, oat milk, Colruyt..."
          className="h-11 w-full rounded-2xl border border-[#E7E2DA] bg-white pr-4 pl-10 text-sm text-[#1C1917] placeholder:text-[#57534E]/70 focus:border-[#C85A32] focus:outline-none"
        />
      </label>

      {/* Category filters */}
      <div className="flex gap-2 overflow-x-auto pb-0.5">
        {CATEGORIES.map((category) => {
          const isSelected = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                isSelected
                  ? "bg-[#1C1917] text-[#FAF8F5]"
                  : "border border-[#E7E2DA] bg-white text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Dietary filters */}
      <div className="flex gap-2 overflow-x-auto pb-0.5">
        {DIETARY_FILTERS.map((filter) => {
          const isSelected = selectedDietary === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              onClick={() => setSelectedDietary(filter.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                isSelected
                  ? "bg-[#3D5A45] text-white"
                  : "border border-[#E7E2DA] bg-[#FAF8F5] text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Product cards */}
      {filteredCatalog.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#1C1917]">
            No matching products found
          </p>
          <p className="mt-1 text-xs text-[#57534E]">
            Try clearing your search or dietary filter.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredCatalog.map((product) => {
            const queued = batchByProductId.get(product.id);
            const selectedSplit: SplitMode =
              splitChoiceByProduct[product.id] ??
              queued?.splitMode ??
              (product.isStaple ? "all_home" : "opt_in");

            return (
              <article
                key={product.id}
                className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                        <Store className="h-3 w-3" aria-hidden="true" />
                        {product.store}
                      </span>
                      <span className="text-[11px] text-[#57534E]">
                        {product.category}
                      </span>
                    </div>

                    <h2 className="mt-1.5 text-sm font-semibold text-[#1C1917]">
                      {product.name}
                    </h2>
                    <p className="text-xs text-[#57534E]">
                      {product.brand} · {product.unit}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {product.dietaryTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-[#3D5A45]/10 px-2 py-0.5 text-[10px] font-medium capitalize text-[#3D5A45]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-base font-semibold text-[#1C1917]">
                      {formatEur(product.priceEur)}
                    </p>
                    {queued ? (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#C85A32]/12 px-2 py-0.5 text-[11px] font-semibold text-[#C85A32]">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {queued.quantity}x queued
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Split mode choice + Add button */}
                <div className="mt-3.5 flex flex-col gap-2 border-t border-[#E7E2DA]/70 pt-3">
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#FAF8F5] p-1">
                    <button
                      type="button"
                      onClick={() =>
                        setSplitChoiceByProduct((prev) => ({
                          ...prev,
                          [product.id]: "all_home",
                        }))
                      }
                      className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                        selectedSplit === "all_home"
                          ? "bg-white text-[#1C1917] shadow-xs"
                          : "text-[#57534E]"
                      }`}
                    >
                      <Users className="h-3 w-3" aria-hidden="true" />
                      Shared (Home)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSplitChoiceByProduct((prev) => ({
                          ...prev,
                          [product.id]: "opt_in",
                        }))
                      }
                      className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                        selectedSplit === "opt_in"
                          ? "bg-white text-[#1C1917] shadow-xs"
                          : "text-[#57534E]"
                      }`}
                    >
                      Opt-In Group
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void addToBatch({
                        productId: product.id,
                        splitMode: selectedSplit,
                        status: "running_low",
                        quantity: 1,
                      })
                    }
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#C85A32] px-4 text-xs font-semibold text-white transition hover:bg-[#B24E2A] active:scale-[0.99]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {queued
                      ? "Add +1 to This Week's Batch"
                      : "Add to This Week's Batch"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
