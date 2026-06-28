import type { FaqCase, FaqFilters } from "../types/faq";

export const DEFAULT_FILTERS: FaqFilters = {
  inquiryType: "all",
  role: "all",
  reviewStatus: "all",
  important: "all",
  portal: "all",
  category: "all",
  subCategory: "all",
};

const searchableFields: Array<keyof FaqCase> = [
  "inquiryType",
  "question",
  "answer",
  "note",
  "sourceId",
  "portal",
  "category",
  "subCategory",
  "detail",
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
      !keyword ||
      searchableFields.some((field) => includesText(faq[field], keyword)) ||
      includesText(faq.roles, keyword);

    if (!matchesQuery) {
      return false;
    }

    if (filters.inquiryType !== "all" && faq.inquiryType !== filters.inquiryType) {
      return false;
    }

    if (filters.role !== "all" && !faq.roles.includes(filters.role)) {
      return false;
    }

    if (filters.reviewStatus !== "all" && faq.reviewStatus !== filters.reviewStatus) {
      return false;
    }

    if (filters.important === "important" && !faq.important) {
      return false;
    }

    if (filters.portal !== "all" && faq.portal !== filters.portal) {
      return false;
    }

    if (filters.category !== "all" && faq.category !== filters.category) {
      return false;
    }

    if (filters.subCategory !== "all" && faq.subCategory !== filters.subCategory) {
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
