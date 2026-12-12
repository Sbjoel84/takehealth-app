import { FACILITIES } from "@/data/facilities";
import { SYMPTOM_CATEGORIES } from "@/data/mockData";
import { formatNgn } from "@/lib/format";
import type { CareNeed, Facility, MatchResult } from "@/data/types";
import type { SymptomCategory } from "@/data/mockData";

/**
 * TakeHealth facility-matching engine (demonstration rules).
 *
 * Clinical suitability and urgency come first; distance, cost and popularity
 * only break ties. In production these rules are governed by clinical
 * guidelines, validated with clinicians, and never substituted by a free-form
 * AI model deciding on its own.
 */

const normalize = (s: string) => s.toLowerCase().trim();

export function needFromCategory(category: SymptomCategory, concern: string): CareNeed {
  return {
    concern,
    specialty: category.specialty,
    requiredServices: category.requiredServices,
    requiredDiagnostics: category.requiredDiagnostics,
    requiredEquipment: category.requiredEquipment,
    urgency: "routine",
  };
}

/**
 * Words that point a free-text search at a symptom category. Kept explicit:
 * deriving them from labels lets fragments such as the "s" in "women's" match
 * almost any query.
 */
const CONCERN_KEYWORDS: Record<string, string[]> = {
  chest: ["chest", "breath", "heart", "palpitation"],
  fever: ["fever", "infection", "malaria", "typhoid"],
  bones: ["bone", "joint", "injury", "fracture", "back pain", "knee", "sprain"],
  baby: ["pregnan", "antenatal", "maternity", "women", "fertility", "baby"],
  sugar: ["diabet", "sugar", "thyroid", "endocrin"],
  head: ["headache", "migraine", "seizure", "nerve", "dizz", "numb"],
};

/** Free-text search: matches any facility field (concern, service, specialty…). */
export function needFromFreeText(query: string): CareNeed {
  const q = normalize(query);
  if (!q) {
    return {
      concern: "",
      specialty: "",
      requiredServices: [],
      requiredDiagnostics: [],
      requiredEquipment: [],
      urgency: "routine",
    };
  }
  let specialty = "";
  const requiredDiagnostics: string[] = [];
  const requiredServices: string[] = [];
  const requiredEquipment: string[] = [];

  for (const cat of SYMPTOM_CATEGORIES) {
    const hit =
      CONCERN_KEYWORDS[cat.id]?.some((w) => q.includes(w)) ||
      (q.length >= 4 && normalize(cat.specialty).includes(q));
    if (hit && !specialty) specialty = cat.specialty;
    if (hit) {
      requiredDiagnostics.push(...cat.requiredDiagnostics);
      requiredEquipment.push(...cat.requiredEquipment);
      requiredServices.push(...cat.requiredServices);
    }
  }

  // Direct service/diagnostic/equipment mention across the directory.
  for (const f of FACILITIES) {
    for (const pool of [f.services, f.diagnostics, f.equipment, f.specialties]) {
      for (const item of pool) {
        const n = normalize(item);
        if (q.length >= 4 && (n.includes(q) || q.includes(n))) {
          if (f.diagnostics.includes(item)) requiredDiagnostics.push(item);
          else if (f.equipment.includes(item)) requiredEquipment.push(item);
          else if (f.services.includes(item)) requiredServices.push(item);
          else if (!specialty && f.specialties.includes(item)) specialty = item;
        }
      }
    }
  }

  return {
    concern: query,
    specialty,
    requiredServices: [...new Set(requiredServices)],
    requiredDiagnostics: [...new Set(requiredDiagnostics)],
    requiredEquipment: [...new Set(requiredEquipment)],
    urgency: "routine",
  };
}

function overlap(list: string[], needed: string[]): string[] {
  const n = needed.map(normalize);
  return list.filter((item) =>
    n.some((x) => normalize(item).includes(x) || x.includes(normalize(item))),
  );
}

export interface MatchFilters {
  facilityTypes: string[];
  maxDistanceKm: number | null;
  maxCostNgn: number | null;
  openNowOnly: boolean;
  verifiedOnly: boolean;
  accessibleOnly: boolean;
  diagnostics: string[];
  equipment: string[];
}

export const EMPTY_FILTERS: MatchFilters = {
  facilityTypes: [],
  maxDistanceKm: null,
  maxCostNgn: null,
  openNowOnly: false,
  verifiedOnly: false,
  accessibleOnly: false,
  diagnostics: [],
  equipment: [],
};

export function matchFacilities(
  need: CareNeed,
  filters: MatchFilters = EMPTY_FILTERS,
): MatchResult[] {
  const results: MatchResult[] = [];
  const urgent = need.urgency !== "routine";
  // Highest raw total a facility can reach (30 base + 40 specialty + 20 diagnostics +
  // 15 equipment + 10 services + 6 proximity, + 12 when urgent), so "% fit" never passes 100.
  const maxScore = urgent ? 133 : 121;

  for (const facility of FACILITIES) {
    // Hard filters first.
    if (filters.facilityTypes.length && !filters.facilityTypes.includes(facility.type)) continue;
    if (
      filters.maxDistanceKm != null &&
      (facility.distanceKm == null || facility.distanceKm > filters.maxDistanceKm)
    )
      continue;
    if (
      filters.maxCostNgn != null &&
      (facility.estimatedConsultationCostNgn == null ||
        facility.estimatedConsultationCostNgn > filters.maxCostNgn)
    )
      continue;
    if (filters.openNowOnly && !facility.openNow) continue;
    if (filters.verifiedOnly && facility.verification !== "verified") continue;
    if (filters.accessibleOnly && !facility.wheelchairAccessible) continue;
    if (filters.diagnostics.length && !overlap(facility.diagnostics, filters.diagnostics).length)
      continue;
    if (filters.equipment.length && !overlap(facility.equipment, filters.equipment).length)
      continue;

    const reasons: string[] = [];
    let score = 30; // baseline: listed in the directory

    const specHit = need.specialty && overlap(facility.specialties, [need.specialty]).length;
    if (specHit) {
      score += 40;
      reasons.push(`${need.specialty} specialists available`);
    }

    const diagHits = overlap(facility.diagnostics, need.requiredDiagnostics);
    if (diagHits.length) {
      score += Math.min(20, 8 * diagHits.length);
      reasons.push(`On-site diagnostics: ${diagHits.join(", ")}`);
    }

    const equipHits = overlap(facility.equipment, need.requiredEquipment);
    if (equipHits.length) {
      score += Math.min(15, 7 * equipHits.length);
      reasons.push(`Relevant equipment: ${equipHits.join(", ")}`);
    }

    const serviceHits = overlap(facility.services, need.requiredServices);
    if (serviceHits.length) {
      score += Math.min(10, 5 * serviceHits.length);
      reasons.push(`Offers ${serviceHits.join(", ")}`);
    }

    if (facility.distanceKm != null) {
      const proximity = Math.max(0, 10 - facility.distanceKm);
      score += proximity * 0.6;
      if (facility.distanceKm <= 5)
        reasons.push(`Close to you — about ${facility.distanceKm} km away`);
    }

    // Urgent needs favour facilities confirmed open right now.
    if (urgent) {
      if (facility.openNow && facility.availability === "confirmed_open") {
        score += 12;
        reasons.push("Open now — suitable for a prompt visit");
      } else {
        score -= 12;
      }
    }

    if (facility.estimatedConsultationCostNgn != null) {
      reasons.push(`Estimated consultation ${formatNgn(facility.estimatedConsultationCostNgn)}`);
    }
    if (facility.wheelchairAccessible) reasons.push("Wheelchair accessible");
    if (facility.referralRequired) reasons.push("Referral letter required");

    let matchLabel: MatchResult["matchLabel"] = "alternative";
    if (specHit && facility.availability === "confirmed_open") {
      matchLabel = "strong";
      reasons.unshift("Strong service match for your concern");
    } else if (facility.availability === "unconfirmed") {
      matchLabel = "availability_unconfirmed";
      reasons.unshift("Availability not confirmed — call before travelling");
    } else {
      reasons.unshift("Alternative option — review services before booking");
    }

    results.push({
      facility,
      score: Math.max(0, Math.round((score / maxScore) * 100)),
      matchLabel,
      reasons: reasons.slice(0, 6),
    });
  }

  return results.sort((a, b) => b.score - a.score);
}

export const FACILITY_TYPE_LABELS: Record<Facility["type"], string> = {
  hospital: "Hospital",
  specialist_clinic: "Specialist clinic",
  primary_care: "Primary care / clinic",
  diagnostic_centre: "Diagnostic centre",
  maternity_home: "Maternity home",
};
