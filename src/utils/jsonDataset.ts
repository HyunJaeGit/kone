import { INQUIRY_TYPE_OPTIONS, PORTAL_NAME_OPTIONS, ROLE_TYPE_OPTIONS } from "../constants/faqCodes";
import type { FaqCase, FaqDataset, InquiryType, PortalName, RoleType } from "../types/faq";
import { isoToRegisteredDate, normalizeRegisteredDate, toKstIsoString, toRegisteredDate } from "./date";
import { generateFaqId } from "./id";

interface NormalizeResult {
  faqs: FaqCase[];
  warnings: string[];
}

const EXPECTED_SCHEMA_VERSION = "1.0.0";
const EXPECTED_DATASET_ID = "k1-faq-dataset";
const DEFAULT_PORTAL_NAME: PortalName = "국가기초학력지원포털";
const DEFAULT_ROLE_TYPE: RoleType = "확인 필요";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function valueFromAnyKey(raw: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (raw[key] !== undefined) {
      return raw[key];
    }
  }

  return undefined;
}

function isPortalName(value: unknown): value is PortalName {
  return PORTAL_NAME_OPTIONS.includes(value as PortalName);
}

function isInquiryType(value: unknown): value is InquiryType {
  return INQUIRY_TYPE_OPTIONS.includes(value as InquiryType);
}

function isRoleType(value: unknown): value is RoleType {
  return ROLE_TYPE_OPTIONS.includes(value as RoleType);
}

function normalizeRoleType(value: unknown): RoleType | null {
  const role = Array.isArray(value) ? value[0] : value;
  if (role === "교과담당교사") {
    return "교과목교사";
  }

  return isRoleType(role) ? role : null;
}

function splitNoteAndSourceId(note: string): { note: string; sourceId: string } {
  const match = note.match(/원본\s*ID\s*:\s*([^\s,]+)/i);
  if (!match) {
    return { note, sourceId: "" };
  }

  return {
    note: note.replace(match[0], "").replace(/\s{2,}/g, " ").trim(),
    sourceId: match[1],
  };
}

function normalizeDateFromRaw(raw: Record<string, unknown>): string | null {
  const direct = asString(valueFromAnyKey(raw, ["registeredDate", "등록일자", "등록일"]));
  if (direct) {
    return normalizeRegisteredDate(direct);
  }

  const createdAt = asString(raw.createdAt);
  if (createdAt) {
    return isoToRegisteredDate(createdAt);
  }

  return null;
}

function toOrderedFaq(faq: FaqCase): FaqCase {
  return {
    id: faq.id,
    portalName: faq.portalName,
    inquiryType: faq.inquiryType,
    roleType: faq.roleType,
    question: faq.question,
    answer: faq.answer,
    registeredDate: faq.registeredDate,
    note: faq.note,
    sourceId: faq.sourceId,
  };
}

export function buildDataset(faqs: FaqCase[]): FaqDataset {
  return {
    schemaVersion: EXPECTED_SCHEMA_VERSION,
    datasetId: EXPECTED_DATASET_ID,
    datasetName: "케이원 FAQ 사례 데이터",
    exportedAt: toKstIsoString(),
    recordCount: faqs.length,
    faqs: faqs.map(toOrderedFaq),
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

    const portalNameRaw = valueFromAnyKey(raw, ["portalName", "포털구분", "portal"]);
    const portalName = isPortalName(portalNameRaw) ? portalNameRaw : DEFAULT_PORTAL_NAME;
    const inquiryType = valueFromAnyKey(raw, ["inquiryType", "문의유형"]);
    const roleTypeRaw = valueFromAnyKey(raw, ["roleType", "권한유형", "roles"]);
    const roleType = normalizeRoleType(roleTypeRaw);
    const question = asString(valueFromAnyKey(raw, ["question", "질문"])).trim();
    const answer = asString(valueFromAnyKey(raw, ["answer", "답변"])).trim();
    const registeredDate = normalizeDateFromRaw(raw);
    const rawNote = asString(valueFromAnyKey(raw, ["note", "비고"])).trim();
    const splitNote = splitNoteAndSourceId(rawNote);
    const sourceId = asString(valueFromAnyKey(raw, ["sourceId", "원본 ID"]), splitNote.sourceId).trim() || splitNote.sourceId;

    if (!isPortalName(portalName)) {
      throw new Error(`${index + 1}번째 FAQ의 portalName이 허용값이 아닙니다.`);
    }

    if (!isInquiryType(inquiryType)) {
      throw new Error(`${index + 1}번째 FAQ의 inquiryType이 허용값이 아닙니다.`);
    }

    if (!roleType) {
      throw new Error(`${index + 1}번째 FAQ의 roleType이 허용값이 아닙니다.`);
    }

    if (!question) {
      throw new Error(`${index + 1}번째 FAQ의 question이 비어 있습니다.`);
    }

    if (!answer) {
      throw new Error(`${index + 1}번째 FAQ의 answer가 비어 있습니다.`);
    }

    if (!registeredDate) {
      throw new Error(`${index + 1}번째 FAQ의 registeredDate가 YYYY.MM.DD 형식이 아닙니다.`);
    }

    const faq: FaqCase = toOrderedFaq({
      id: asString(valueFromAnyKey(raw, ["id", "ID"])) || generateFaqId([...existingFaqs, ...normalized]),
      portalName,
      inquiryType,
      roleType,
      question,
      answer,
      registeredDate,
      note: splitNote.note,
      sourceId,
    });

    if (!valueFromAnyKey(raw, ["id", "ID"])) {
      warnings.push(`${index + 1}번째 FAQ에 ID가 없어 ${faq.id}를 생성했습니다.`);
    }

    if (!portalNameRaw) {
      warnings.push(`${index + 1}번째 FAQ에 포털구분이 없어 기본값으로 보완했습니다.`);
    }

    if (Array.isArray(raw.roles)) {
      warnings.push(`${index + 1}번째 FAQ의 roles 첫 번째 값을 roleType으로 변환했습니다.`);
    }

    if (raw.createdAt && !valueFromAnyKey(raw, ["registeredDate", "등록일자", "등록일"])) {
      warnings.push(`${index + 1}번째 FAQ의 createdAt을 registeredDate로 변환했습니다.`);
    }

    if (!valueFromAnyKey(raw, ["sourceId", "원본 ID"]) && splitNote.sourceId) {
      warnings.push(`${index + 1}번째 FAQ의 비고에서 sourceId(${splitNote.sourceId})를 분리했습니다.`);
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

export { toRegisteredDate };
