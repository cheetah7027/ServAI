import type { Ingredient, ParsedCountItem } from "./types";

export const SAMPLE_HINGLISH_UTTERANCE =
  "Chiller mein 18 litre regular milk, 9 packet oat milk, aur 2 croissant stale waste";

export const EXTRA_SAMPLE_UTTERANCES = [
  SAMPLE_HINGLISH_UTTERANCE,
  "Espresso bar mein 3 kg Arabica beans, 4 bottle vanilla syrup, aur 1 litre milk burnt waste",
  "Dry store mein 5 dabba oat milk, 20 slice sourdough, aur 2 croissant stale",
];

function numberFromWord(token: string): number | null {
  const clean = token.toLowerCase();
  const map: Record<string, number> = {
    ek: 1,
    one: 1,
    do: 2,
    two: 2,
    teen: 3,
    three: 3,
    char: 4,
    four: 4,
    paanch: 5,
    panch: 5,
    five: 5,
    che: 6,
    chhe: 6,
    six: 6,
    saat: 7,
    seven: 7,
    aath: 8,
    eight: 8,
    nau: 9,
    nine: 9,
    das: 10,
    ten: 10,
  };
  if (map[clean] !== undefined) return map[clean];
  const parsed = Number.parseFloat(clean);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Deterministic multilingual Hinglish/English voice utterance parser for Serv AI.
 * Handles local café units (peti, packet, litre, dabba, kg, bottle), waste detection,
 * and ambiguous unit flagging (per PRD Section 7).
 */
export function parseHinglishVoiceInput(
  transcript: string,
  ingredients: Ingredient[]
): ParsedCountItem[] {
  const segments = transcript
    .replace(/\baur\b/gi, ",")
    .replace(/\band\b/gi, ",")
    .split(/[,.;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const results: ParsedCountItem[] = [];

  segments.forEach((seg, idx) => {
    const lower = seg.toLowerCase();
    const isWaste = /(waste|stale|kharab|spoil|burnt|spill|drop|expired|pheka)/.test(lower);
    const hasAmbiguousUnit = /(dabba|peti|box|tin)/.test(lower);

    // Match ingredient by aliases or name words
    let matched: Ingredient | undefined;
    for (const ing of ingredients) {
      if (lower.includes(ing.name.toLowerCase())) {
        matched = ing;
        break;
      }
      if (ing.aliases.some((a) => lower.includes(a.toLowerCase()))) {
        matched = ing;
        break;
      }
    }

    if (!matched) return;

    // Extract quantity
    const qtyMatch = lower.match(/(\d+(?:\.\d+)?)\s*(litre|liter|ltr|l|packet|pack|pkt|kg|kilo|bottle|btl|pc|pcs|slice|dabba|peti)?/i);
    let qty = 1;
    let detectedUnit = "";

    if (qtyMatch) {
      qty = Number.parseFloat(qtyMatch[1]);
      detectedUnit = (qtyMatch[2] || "").toLowerCase();
    } else {
      const words = lower.split(/\s+/);
      for (const w of words) {
        const n = numberFromWord(w);
        if (n !== null) {
          qty = n;
          break;
        }
      }
    }

    let unitLabel: string = matched.defaultPackUnit;
    if (detectedUnit === "litre" || detectedUnit === "liter" || detectedUnit === "ltr" || detectedUnit === "l") {
      unitLabel = "L";
    } else if (detectedUnit.startsWith("pack") || detectedUnit === "pkt") {
      unitLabel = "pack";
    } else if (detectedUnit === "dabba" || detectedUnit === "peti") {
      unitLabel = detectedUnit;
    } else if (detectedUnit === "kg" || detectedUnit === "kilo") {
      unitLabel = "kg";
    } else if (detectedUnit.startsWith("btl") || detectedUnit === "bottle") {
      unitLabel = "bottle";
    }

    results.push({
      id: `parsed-${Date.now()}-${idx}`,
      ingredientId: matched.id,
      ingredientName: matched.name,
      qty,
      unitLabel,
      isWaste,
      wasteReason: isWaste
        ? lower.includes("burnt")
          ? "Burnt / steaming error"
          : lower.includes("stale")
          ? "Stale display"
          : "Spoilage / waste"
        : undefined,
      confidence: hasAmbiguousUnit ? 72 : isWaste ? 94 : 96,
      needsUnitConfirmation: hasAmbiguousUnit,
      rawFragment: seg,
    });
  });

  return results;
}
