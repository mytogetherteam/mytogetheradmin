import type { ComboComponent } from "@/services/menuService";
import type { OptionGroupRow, VariantGroupRow } from "./create-menu-item.types";
import {
  parsePriceInput,
  resolveMenuItemDiscountPayload,
  isBlankPriceInput,
} from "@/lib/menu-item-discount-form.util";

export const MEAL_TYPE_OPTIONS = ["Breakfast", "Lunch", "Dinner", "Other"] as const;
export type MealTypeOption = (typeof MEAL_TYPE_OPTIONS)[number];

function numericFromPriceInput(value: string): number {
  return parsePriceInput(value);
}

function hasChildItemPrice(price: number | undefined): boolean {
  return price !== undefined && price !== null && !Number.isNaN(price);
}

/**
 * Normalizes an add-on group's "choose up to" limit for the API.
 * Returns `null` (unlimited) when unset or not a positive whole number,
 * otherwise the integer limit.
 */
function normalizeMaxSelection(value: number | null | undefined): number | null {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  const rounded = Math.floor(value);
  return rounded >= 1 ? rounded : null;
}

/** Returns an error message when a variant or add-on row is missing price. */
export function validateMenuItemChildPrices(snapshot: {
  variantGroups: VariantGroupRow[];
  optionGroups: OptionGroupRow[];
  originalPrice?: number;
}): string | null {
  for (const group of snapshot.variantGroups) {
    if (group.isDeleted) continue;
    for (const variant of group.variants) {
      if (variant.isDeleted) continue;
      const label = variant.nameEn.trim() || "variant";
      if (!hasChildItemPrice(variant.price)) {
        return `Price is required for variant "${label}"`;
      }
      if (
        snapshot.originalPrice != null &&
        !Number.isNaN(snapshot.originalPrice) &&
        (variant.price as number) > 0 &&
        (variant.price as number) < snapshot.originalPrice
      ) {
        return `Variant "${label}" cannot cost less than the original price (${snapshot.originalPrice}). Use 0 for a free choice.`;
      }
    }
  }

  for (const group of snapshot.optionGroups) {
    if (group.isDeleted) continue;
    for (const option of group.options) {
      if (option.isDeleted) continue;
      if (!hasChildItemPrice(option.price)) {
        const label = option.nameEn.trim() || "add-on";
        return `Price is required for add-on "${label}"`;
      }
    }
  }

  return null;
}

/** Cart and checkout hold at most 51 selected variants on one dish. */
export function validateMenuItemVariantPickCapacity(
  variantGroups: VariantGroupRow[],
): string | null {
  let total = 0;
  for (const group of variantGroups) {
    if (group.isDeleted) continue;
    const variantCount = group.variants.filter((variant) => !variant.isDeleted).length;
    if (variantCount === 0) continue;
    if (group.isUngrouped) {
      total += 1;
      continue;
    }
    const raw = group.maxSelection;
    const limit =
      raw != null && !Number.isNaN(raw) && raw > 1 ? Math.min(Math.floor(raw), 51) : 1;
    total += Math.min(limit, variantCount);
  }
  if (total > 51) {
    return `This dish can allow at most 51 variant picks in total, but the current groups allow ${total}`;
  }
  return null;
}

/** Returns an error message when original/base price is missing. */
export function validateMenuItemOriginalPrice(originalPriceInput: string): string | null {
  if (isBlankPriceInput(originalPriceInput)) {
    return "Original price is required";
  }

  const value = parsePriceInput(originalPriceInput);
  if (Number.isNaN(value) || value < 0) {
    return "Original price must be 0 or greater";
  }

  return null;
}

function buildOptionRowPayload(
  snapshot: MenuItemSubmitFormSnapshot,
  option: OptionGroupRow["options"][number],
  optionIndex: number,
) {
  return {
    id: snapshot.editingExistingItem ? option.id : undefined,
    name: option.nameEn || "",
    nameEn: option.nameEn || "",
    nameMm: option.nameMm || "",
    nameTh: option.nameTh || "",
    price: option.price as number,
    displayOrder: option.displayOrder ?? optionIndex + 1,
    isAvailable: option.isAvailable !== false,
    name_en: option.nameEn || "",
    name_mm: option.nameMm || "",
    name_th: option.nameTh || "",
    display_order: option.displayOrder ?? optionIndex + 1,
    is_available: option.isAvailable !== false,
  };
}

function buildOptionGroupRowPayload(
  snapshot: MenuItemSubmitFormSnapshot,
  group: OptionGroupRow,
  groupIndex: number,
) {
  const activeOptions = group.options
    .filter((option) => !option.isDeleted)
    .map((option, optionIndex) => buildOptionRowPayload(snapshot, option, optionIndex));

  const deletedOptions = snapshot.editingExistingItem
    ? group.options
      .filter((option) => option.isDeleted && option.id)
      .map((option) => ({
        id: option.id,
        deleted: true,
        is_deleted: true,
      }))
    : [];

  const maxSelection = normalizeMaxSelection(group.maxSelection);

  return {
    id: snapshot.editingExistingItem ? group.id : undefined,
    nameEn: group.nameEn || "",
    nameMm: group.nameMm || "",
    nameTh: group.nameTh || "",
    name_en: group.nameEn || "",
    name_mm: group.nameMm || "",
    name_th: group.nameTh || "",
    displayOrder: group.displayOrder ?? groupIndex + 1,
    display_order: group.displayOrder ?? groupIndex + 1,
    minSelection: 0,
    min_selection: 0,
    maxSelection,
    max_selection: maxSelection,
    isAvailable: group.isAvailable !== false,
    is_available: group.isAvailable !== false,
    options: [...activeOptions, ...deletedOptions],
  };
}

function buildOptionGroupsPayload(snapshot: MenuItemSubmitFormSnapshot) {
  const activeGroups = snapshot.optionGroups.filter((group) => !group.isDeleted);

  if (!snapshot.editingExistingItem) {
    return {
      optionGroups: activeGroups.map((group, groupIndex) =>
        buildOptionGroupRowPayload(snapshot, group, groupIndex),
      ),
      deletedOptionGroupIds: [] as number[],
      unlinkOptionGroupIds: [] as number[],
    };
  }

  const deletedOptionGroupIds = snapshot.optionGroups
    .filter((group) => group.isDeleted && group.id && !group.unlinkOptionsOnly)
    .map((group) => group.id!);

  const unlinkOptionGroupIds = snapshot.optionGroups
    .filter((group) => group.isDeleted && group.id && group.unlinkOptionsOnly)
    .map((group) => group.id!);

  return {
    optionGroups: [
      ...activeGroups.map((group, groupIndex) =>
        buildOptionGroupRowPayload(snapshot, group, groupIndex),
      ),
      ...snapshot.optionGroups
        .filter((group) => group.isDeleted && !group.id)
        .map((group, groupIndex) => ({
          nameEn: "",
          nameMm: "",
          nameTh: "",
          displayOrder: activeGroups.length + groupIndex + 1,
          minSelection: 0,
          maxSelection: null,
          isAvailable: true,
          options: group.options
            .filter((option) => option.isDeleted && option.id)
            .map((option) => ({
              id: option.id,
              deleted: true,
              is_deleted: true,
            })),
        })),
    ],
    deletedOptionGroupIds,
    unlinkOptionGroupIds,
  };
}

export interface MenuItemSubmitFormSnapshot {
  nameEn: string;
  nameMm: string;
  nameTh: string;
  descriptionEn: string;
  descriptionMm: string;
  descriptionTh: string;
  /** List/base price → `menu_item.originalPrice` */
  originalPriceInput: string;
  /** Customer selling price (after discount), not amount off */
  discountPriceInput: string;
  discountPercentageInput: string;
  currency: string;
  categoryId: string;
  shopId: string;
  isVegetarian: boolean;
  isHalal: boolean;
  isAvailable: boolean;
  isCombo: boolean;
  isRecommended: boolean;
  publishPublished: boolean;
  mealTypes: string[];
  tagIds: number[];
  masterCategoryId: string;
  comboComponents: ComboComponent[];
  optionGroups: OptionGroupRow[];
  variantGroups: VariantGroupRow[];
  editingExistingItem: boolean;
}

/** JSON body for multipart field `data` on POST/PUT /api/admin/items */
export function buildAdminMenuItemDataJson(snapshot: MenuItemSubmitFormSnapshot): Record<string, unknown> {
  const originalNum = numericFromPriceInput(snapshot.originalPriceInput);
  const { discountAmount, discountPercentage } = resolveMenuItemDiscountPayload(
    originalNum,
    snapshot.discountPriceInput,
    snapshot.discountPercentageInput,
  );

  const optionPayload = buildOptionGroupsPayload(snapshot);
  const variantPayload = buildVariantsPayload(snapshot);
  const publish = snapshot.publishPublished ? "PUBLISHED" : "UNPUBLISHED";

  return {
    name: snapshot.nameEn,
    nameEn: snapshot.nameEn,
    name_en: snapshot.nameEn,
    nameMm: snapshot.nameMm || "",
    name_mm: snapshot.nameMm || "",
    nameTh: snapshot.nameTh || "",
    name_th: snapshot.nameTh || "",
    description: snapshot.descriptionEn || "",
    descriptionMm: snapshot.descriptionMm || "",
    description_mm: snapshot.descriptionMm || "",
    descriptionTh: snapshot.descriptionTh || "",
    description_th: snapshot.descriptionTh || "",
    descriptionEn: snapshot.descriptionEn || "",
    description_en: snapshot.descriptionEn || "",
    originalPrice: originalNum,
    original_price: originalNum,
    discountAmount,
    discount_amount: discountAmount,
    discountPercentage,
    discount_percentage: discountPercentage,
    currency: snapshot.currency || "฿",
    menuCategoryId: Number(snapshot.categoryId),
    menu_category_id: Number(snapshot.categoryId),
    categoryId: Number(snapshot.categoryId),
    category_id: Number(snapshot.categoryId),
    shopId: Number(snapshot.shopId),
    shop_id: Number(snapshot.shopId),
    isVegetarian: snapshot.isVegetarian,
    is_vegetarian: snapshot.isVegetarian,
    isHalal: snapshot.isHalal,
    is_halal: snapshot.isHalal,
    isSpicy: false,
    is_spicy: false,
    isAvailable: snapshot.isAvailable,
    is_available: snapshot.isAvailable,
    isCombo: snapshot.isCombo,
    is_combo: snapshot.isCombo,
    isPopular: false,
    is_popular: false,
    isHotDeal: false,
    is_hot_deal: false,
    isRecommended: snapshot.isRecommended,
    is_recommended: snapshot.isRecommended,
    publishStatus: publish,
    publish_status: publish,
    mealTypes: snapshot.mealTypes,
    meal_types: snapshot.mealTypes,
    tagIds: snapshot.tagIds,
    tag_ids: snapshot.tagIds,
    masterCategoryId: snapshot.masterCategoryId ? Number(snapshot.masterCategoryId) : undefined,
    master_category_id: snapshot.masterCategoryId ? Number(snapshot.masterCategoryId) : undefined,
    components: snapshot.isCombo
      ? snapshot.comboComponents.map((c, i) => {
        const row = { ...c, displayOrder: i + 1 };
        if (!snapshot.editingExistingItem) {
          delete (row as { id?: number }).id;
        }
        return row;
      })
      : [],
    optionGroups: optionPayload.optionGroups,
    option_groups: optionPayload.optionGroups,
    variants: variantPayload.variants,
    ...(variantPayload.deletedVariantGroupIds.length
      ? {
        deletedVariantGroupIds: variantPayload.deletedVariantGroupIds,
        deleted_variant_group_ids: variantPayload.deletedVariantGroupIds,
      }
      : {}),
    ...(variantPayload.unlinkVariantGroupIds.length
      ? {
        unlinkVariantGroupIds: variantPayload.unlinkVariantGroupIds,
        unlink_variant_group_ids: variantPayload.unlinkVariantGroupIds,
      }
      : {}),
    ...(optionPayload.deletedOptionGroupIds.length
      ? {
        deletedOptionGroupIds: optionPayload.deletedOptionGroupIds,
        deleted_option_group_ids: optionPayload.deletedOptionGroupIds,
      }
      : {}),
    ...(optionPayload.unlinkOptionGroupIds.length
      ? {
        unlinkOptionGroupIds: optionPayload.unlinkOptionGroupIds,
        unlink_option_group_ids: optionPayload.unlinkOptionGroupIds,
      }
      : {}),
  };
}

function buildVariantRowPayload(
  snapshot: MenuItemSubmitFormSnapshot,
  group: VariantGroupRow,
  groupIndex: number,
  variant: VariantGroupRow["variants"][number],
  variantIndex: number,
) {
  return {
    id: snapshot.editingExistingItem ? variant.id : undefined,
    name: variant.nameEn || "",
    nameEn: variant.nameEn || "",
    nameMm: variant.nameMm || "",
    nameTh: variant.nameTh || "",
    price: variant.price as number,
    isAvailable: variant.isAvailable !== false,
    displayOrder: variant.displayOrder ?? variantIndex + 1,
    name_en: variant.nameEn || "",
    name_mm: variant.nameMm || "",
    name_th: variant.nameTh || "",
    is_available: variant.isAvailable !== false,
    display_order: variant.displayOrder ?? variantIndex + 1,
    variantGroupDisplayOrder: group.displayOrder ?? groupIndex + 1,
    variant_group_display_order: group.displayOrder ?? groupIndex + 1,
    ...(snapshot.editingExistingItem && group.id
      ? { variantGroupId: group.id }
      : {}),
    ...(group.nameEn
      ? {
        variantGroupName: group.nameEn,
        variantGroupNameEn: group.nameEn,
      }
      : {}),
    ...(group.nameMm ? { variantGroupNameMm: group.nameMm } : {}),
    ...(group.nameTh ? { variantGroupNameTh: group.nameTh } : {}),
    variant_group_name: group.nameEn || undefined,
    variant_group_name_en: group.nameEn || undefined,
    variant_group_name_mm: group.nameMm || undefined,
    variant_group_name_th: group.nameTh || undefined,
    variant_group_id:
      snapshot.editingExistingItem && group.id ? group.id : undefined,
    ...(group.isUngrouped
      ? {}
      : {
          variantGroupMaxSelection: normalizeVariantGroupMaxSelection(group.maxSelection),
          variant_group_max_selection: normalizeVariantGroupMaxSelection(group.maxSelection),
        }),
  };
}

/** `null` (pick one) when empty or 1; otherwise the limit, capped at 51. */
function normalizeVariantGroupMaxSelection(
  value: number | null | undefined,
): number | null {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  const rounded = Math.floor(value);
  if (rounded <= 1) return null;
  return Math.min(rounded, 51);
}

function buildVariantsPayload(snapshot: MenuItemSubmitFormSnapshot) {
  const activeGroups = snapshot.variantGroups.filter((group) => !group.isDeleted);

  if (!snapshot.editingExistingItem) {
    return {
      variants: activeGroups.flatMap((group, groupIndex) =>
        group.variants
          .filter((variant) => !variant.isDeleted)
          .map((variant, variantIndex) =>
            buildVariantRowPayload(snapshot, group, groupIndex, variant, variantIndex),
          ),
      ),
      deletedVariantGroupIds: [] as number[],
      unlinkVariantGroupIds: [] as number[],
    };
  }

  const deletedVariantGroupIds = snapshot.variantGroups
    .filter((group) => group.isDeleted && group.id && !group.unlinkVariantsOnly)
    .map((group) => group.id!);

  const unlinkVariantGroupIds = snapshot.variantGroups
    .filter((group) => group.isDeleted && group.id && group.unlinkVariantsOnly)
    .map((group) => group.id!);

  const activeVariants = activeGroups.flatMap((group, groupIndex) =>
    group.variants
      .filter((variant) => !variant.isDeleted)
      .map((variant, variantIndex) =>
        buildVariantRowPayload(snapshot, group, groupIndex, variant, variantIndex),
      ),
  );

  const deletedVariants = snapshot.variantGroups.flatMap((group) => {
    if (group.isDeleted && group.id) {
      return [];
    }

    if (group.isDeleted) {
      return group.variants
        .filter((variant) => variant.isDeleted && variant.id)
        .map((variant) => ({
          id: variant.id,
          deleted: true,
          is_deleted: true,
        }));
    }

    return group.variants
      .filter((variant) => variant.isDeleted && variant.id)
      .map((variant) => ({
        id: variant.id,
        deleted: true,
        is_deleted: true,
      }));
  });

  return {
    variants: [...activeVariants, ...deletedVariants],
    deletedVariantGroupIds,
    unlinkVariantGroupIds,
  };
}
