import type { FaqCase, FaqFilters } from "../types/faq";

export const DEFAULT_FILTERS: FaqFilters = {
  portalName: "all",
  inquiryType: "all",
  roleType: "all",
};

const searchableFields: Array<keyof FaqCase> = [
  "id",
  "portalName",
  "inquiryType",
  "roleType",
  "question",
  "answer",
  "registeredDate",
  "note",
  "sourceId",
];

function includesText(value: unknown, keyword: string): boolean {
  if (Array.isArray(value)) {
    return value.some((item) => includesText(item, keyword));
  }

  return String(value ?? "")
    .toLocaleLowerCase("ko-KR")
    .includes(keyword);
}

export function filterFaqs(faqs: FaqCase[], query: string, filters: FaqFilters): FaqCase[] {
  const keyword = query.trim().toLocaleLowerCase("ko-KR");

  return faqs.filter((faq) => {
    const matchesQuery =
      !keyword || searchableFields.some((field) => includesText(faq[field], keyword));

    if (!matchesQuery) {
      return false;
    }

    if (filters.portalName !== "all" && faq.portalName !== filters.portalName) {
      return false;
    }

    if (filters.inquiryType !== "all" && faq.inquiryType !== filters.inquiryType) {
      return false;
    }

    if (filters.roleType !== "all" && faq.roleType !== filters.roleType) {
      return false;
    }

    return true;
  });
}

export function uniqueNonEmpty(values: Array<string | undefined>): string[] {
  return [...new Set(values.map((value) => value?.trim()).filter(Boolean) as string[])].sort((a, b) =>
    a.localeCompare(b, "ko-KR"),
  );
}
