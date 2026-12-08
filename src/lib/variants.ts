import { CartItem, CartSelectedOption, Product, ProductVariant } from '@/types';

export function getCartLineOptions(item: CartItem): CartSelectedOption[] {
  if (Array.isArray(item.selectedOptions) && item.selectedOptions.length > 0) {
    return item.selectedOptions.filter((o) => Boolean(o.key && o.value));
  }
  if (item.variant) {
    if (item.variant.attributes && Object.keys(item.variant.attributes).length > 0) {
      return Object.entries(item.variant.attributes)
        .filter(([k, v]) => Boolean(String(k).trim() && String(v ?? '').trim()))
        .map(([key, value]) => ({
          key,
          value: String(value),
          variantId: item.variant!.id,
        }));
    }
    return [{ key: 'Option', value: item.variant.name, variantId: item.variant.id }];
  }
  return [];
}

export function formatCartLineOptions(item: CartItem, separator = ', '): string {
  const opts = getCartLineOptions(item);
  if (opts.length > 0) {
    return opts.map((o) => `${o.key}: ${o.value}`).join(separator);
  }
  return item.variant?.name ?? '';
}

export function buildClientVariantKey(
  variantId?: number | null,
  selectedOptions?: CartSelectedOption[] | null,
  variantIds?: number[],
  explicitKey?: string | null
): string {
  const ids = new Set<number>();
  if (variantId && variantId > 0) ids.add(variantId);
  for (const id of variantIds ?? []) {
    if (id > 0) ids.add(id);
  }
  for (const opt of selectedOptions ?? []) {
    if (opt.variantId && opt.variantId > 0) ids.add(opt.variantId);
  }
  if (ids.size > 0) {
    return Array.from(ids)
      .sort((a, b) => a - b)
      .join('-');
  }
  return explicitKey?.trim() || 'default';
}

export function getCartLineKey(item: CartItem): string {
  return buildClientVariantKey(
    item.variantId,
    item.selectedOptions,
    undefined,
    item.variantKey
  );
}

/**
 * Resolves default selections across all variation attribute groups when a product
 * is quick-added without explicit UI selections (e.g. from ProductCard/Wishlist).
 */
export function resolveDefaultVariantSelection(product: Product): {
  primaryVariant: ProductVariant | null;
  selectedVariants: ProductVariant[];
  selectedOptions: CartSelectedOption[];
  imageUrl: string;
} {
  const activeVariants = (product.variants ?? []).filter((v) => v.isActive);
  if (activeVariants.length === 0) {
    return {
      primaryVariant: null,
      selectedVariants: [],
      selectedOptions: [],
      imageUrl: product.imageUrl,
    };
  }

  const groupMap = new Map<string, ProductVariant>();
  const groupValues = new Map<string, string>();

  for (const v of activeVariants) {
    const entries =
      v.attributes && Object.keys(v.attributes).length > 0
        ? Object.entries(v.attributes)
        : [['Option', v.name]];
    for (const [groupKey, rawVal] of entries) {
      const value = String(rawVal || v.name);
      const current = groupMap.get(groupKey);
      if (!current || (current.stock < 1 && v.stock > 0)) {
        groupMap.set(groupKey, v);
        groupValues.set(groupKey, value);
      }
    }
  }

  const selectedOptions: CartSelectedOption[] = [];
  const uniqueVariantsMap = new Map<number, ProductVariant>();

  for (const [key, variant] of groupMap.entries()) {
    selectedOptions.push({
      key,
      value: groupValues.get(key) ?? variant.name,
      variantId: variant.id,
    });
    uniqueVariantsMap.set(variant.id, variant);
  }

  const selectedVariants = Array.from(uniqueVariantsMap.values());
  const primaryVariant = selectedVariants[0] ?? activeVariants[0] ?? null;
  const imageUrl =
    selectedVariants.find((v) => Boolean(v.imageUrl))?.imageUrl || product.imageUrl;

  return {
    primaryVariant,
    selectedVariants,
    selectedOptions,
    imageUrl,
  };
}
