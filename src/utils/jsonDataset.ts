import { INQUIRY_TYPES, PORTAL_OPTIONS, REVIEW_STATUSES } from "../constants/faqCodes";
import type { FaqCase, FaqDataset, InquiryType, Portal, ReviewStatus } from "../types/faq";
import { toKstIsoString } from "./date";
import { generateFaqId } from "./id";

interface NormalizeResult {
  faqs: FaqCase[];
  warnings: string[];
}

const EXPECTED_SCHEMA_VERSION = "1.0.0";
const EXPECTED_DATASET_ID = "k1-faq-dataset";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function extractSourceIdFromNote(note: string): string {
  const match = note.match(/원본\s*ID\s*:\s*([^\s,]+)/i);
  return match?.[1] ?? "";
}

function isInquiryType(value: unknown): value is InquiryType {
  return INQUIRY_TYPES.includes(value as InquiryType);
}

function isReviewStatus(value: unknown): value is ReviewStatus {
  return REVIEW_STATUSES.includes(value as ReviewStatus);
}

function isPortal(value: unknown): value is Portal {
  return PORTAL_OPTIONS.includes(value as Portal);
}

export function buildDataset(faqs: FaqCase[]): FaqDataset {
  return {
    schemaVersion: "1.0.0",
    datasetId: "k1-faq-dataset",
    datasetName: "케이원 FAQ 사례 데이터",
    exportedAt: toKstIsoString(),
    recordCount: faqs.length,
    faqs,
  };
}

export function normalizeDataset(input: unknown, existingFaqs: FaqCase[] = []): NormalizeResult {
  const warnings: string[] = [];

  if (!isObject(input)) {
    throw new Error("JSON 최상위 구조가 객체가 아닙니다.");
  }

  if (!input.schemaVersion) {
    throw new Error("schemaVersion이 없습니다.");
  }

  if (input.schemaVersion !== EXPECTED_SCHEMA_VERSION) {
    throw new Error(`schemaVersion은 ${EXPECTED_SCHEMA_VERSION}이어야 합니다.`);
  }

  if (!input.datasetId) {
    throw new Error("datasetId가 없습니다.");
  }

  if (input.datasetId !== EXPECTED_DATASET_ID) {
    throw new Error(`datasetId는 ${EXPECTED_DATASET_ID}이어야 합니다.`);
  }

  if (!Array.isArray(input.faqs)) {
    throw new Error("faqs 배열이 없습니다.");
  }

  if (typeof input.recordCount !== "number") {
    throw new Error("recordCount가 숫자가 아닙니다.");
  }

  if (input.recordCount !== input.faqs.length) {
    warnings.push(`recordCount(${input.recordCount})와 faqs 개수(${input.faqs.length})가 달라 faqs 기준으로 처리했습니다.`);
  }

  const normalized: FaqCase[] = [];

  input.faqs.forEach((raw, index) => {
    if (!isObject(raw)) {
      throw new Error(`${index + 1}번째 FAQ가 객체가 아닙니다.`);
    }

    if (!isInquiryType(raw.inquiryType)) {
      throw new Error(`${index + 1}번째 FAQ의 inquiryType이 허용값이 아닙니다.`);
    }

    if (!Array.isArray(raw.roles)) {
      throw new Error(`${index + 1}번째 FAQ의 roles가 배열이 아닙니다.`);
    }

    const question = asString(raw.question).trim();
    const answer = asString(raw.answer).trim();

    if (!question) {
      throw new Error(`${index + 1}번째 FAQ의 question이 비어 있습니다.`);
    }

    if (!answer) {
      throw new Error(`${index + 1}번째 FAQ의 answer가 비어 있습니다.`);
    }

    if (!isReviewStatus(raw.reviewStatus)) {
      throw new Error(`${index + 1}번째 FAQ의 reviewStatus가 허용값이 아닙니다.`);
    }

    if (typeof raw.important !== "boolean") {
      throw new Error(`${index + 1}번째 FAQ의 important가 boolean이 아닙니다.`);
    }

    const note = asString(raw.note);
    const sourceId = asString(raw.sourceId) || extractSourceIdFromNote(note);
    const createdAt = asString(raw.createdAt) || toKstIsoString();
    const updatedAt = asString(raw.updatedAt) || createdAt;
    const faq: FaqCase = {
      id: asString(raw.id) || generateFaqId([...existingFaqs, ...normalized]),
      sourceId,
      inquiryType: raw.inquiryType,
      roles: raw.roles.map((role) => String(role)).filter(Boolean),
      question,
      answer,
      note,
      reviewStatus: raw.reviewStatus,
      important: raw.important,
      createdAt,
      updatedAt,
      portal: isPortal(raw.portal) ? raw.portal : undefined,
      category: asString(raw.category) || undefined,
      subCategory: asString(raw.subCategory) || undefined,
      detail: asString(raw.detail) || undefined,
    };

    if (!raw.id) {
      warnings.push(`${index + 1}번째 FAQ에 ID가 없어 ${faq.id}를 생성했습니다.`);
    }

    if (!raw.sourceId && sourceId) {
      warnings.push(`${index + 1}번째 FAQ의 비고에서 sourceId(${sourceId})를 분리했습니다.`);
    }

    if (!raw.createdAt) {
      warnings.push(`${index + 1}번째 FAQ에 createdAt이 없어 현재 시각으로 보완했습니다.`);
    }

    if (!raw.updatedAt) {
      warnings.push(`${index + 1}번째 FAQ에 updatedAt이 없어 createdAt과 동일하게 보완했습니다.`);
    }

    normalized.push(faq);
  });

  return { faqs: normalized, warnings };
}

export function findDuplicateIds(faqs: FaqCase[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  faqs.forEach((faq) => {
    if (seen.has(faq.id)) {
      duplicates.add(faq.id);
      return;
    }

    seen.add(faq.id);
  });

  return [...duplicates];
}

export function removeDuplicateFaqs(incoming: FaqCase[], existing: FaqCase[]): FaqCase[] {
  const ids = new Set(existing.map((faq) => faq.id).filter(Boolean));
  const sourceIds = new Set(existing.map((faq) => faq.sourceId).filter(Boolean));
  const questions = new Set(existing.map((faq) => faq.question.trim()).filter(Boolean));

  return incoming.filter((faq) => {
    if (ids.has(faq.id)) {
      return false;
    }
    if (faq.sourceId && sourceIds.has(faq.sourceId)) {
      return false;
    }
    if (questions.has(faq.question.trim())) {
      return false;
    }
    ids.add(faq.id);
    if (faq.sourceId) {
      sourceIds.add(faq.sourceId);
    }
    questions.add(faq.question.trim());
    return true;
  });
}
