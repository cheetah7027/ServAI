import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Ingredient, Recipe } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number, decimals = 0): string {
  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
  return formatted;
}

export function getCostPerBaseUnit(ingredient: Ingredient): number {
  if (ingredient.defaultPackSize <= 0) return 0;
  return ingredient.currentPackCost / ingredient.defaultPackSize;
}

export interface RecipeMarginStats {
  cogs: number;
  ingredientCost: number;
  marginAmount: number;
  marginPct: number;
  targetDeltaPct: number;
  isBelowTarget: boolean;
  breakdown: {
    ingredientId: string;
    name: string;
    qty: number;
    baseUnit: string;
    cost: number;
  }[];
}

export function computeRecipeMargin(
  recipe: Recipe,
  ingredients: Ingredient[]
): RecipeMarginStats {
  const breakdown = recipe.ingredients.map((ri) => {
    const ing = ingredients.find((i) => i.id === ri.ingredientId);
    if (!ing) {
      return {
        ingredientId: ri.ingredientId,
        name: "Unknown",
        qty: ri.quantityInBaseUnit,
        baseUnit: "",
        cost: 0,
      };
    }
    const cost = getCostPerBaseUnit(ing) * ri.quantityInBaseUnit;
    return {
      ingredientId: ing.id,
      name: ing.name,
      qty: ri.quantityInBaseUnit,
      baseUnit: ing.baseUnit,
      cost,
    };
  });

  const ingredientCost = breakdown.reduce((acc, b) => acc + b.cost, 0);
  const cogs = ingredientCost + recipe.overheadCost;
  const marginAmount = recipe.sellingPrice - cogs;
  const marginPct =
    recipe.sellingPrice > 0 ? (marginAmount / recipe.sellingPrice) * 100 : 0;
  const targetDeltaPct = marginPct - recipe.targetMarginPct;

  return {
    cogs,
    ingredientCost,
    marginAmount,
    marginPct,
    targetDeltaPct,
    isBelowTarget: marginPct < recipe.targetMarginPct - 0.2,
    breakdown,
  };
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((row) => row.map(escape).join(",")),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function timeNowLabel(): string {
  return new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}
