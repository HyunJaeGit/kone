import type { InquiryType, Portal, ReviewStatus } from "../types/faq";

export const INQUIRY_TYPES = [
  "계정",
  "권한",
  "서비스이용",
  "오류",
  "기타",
] as const satisfies readonly InquiryType[];

export const REVIEW_STATUSES = [
  "confirmed",
  "needs_review",
  "deprecated",
] as const satisfies readonly ReviewStatus[];

export const ROLE_OPTIONS = [
  "학습지원담당교원",
  "학교관리자",
  "학년관리자",
  "담임교사",
  "교과담당교사",
  "보조교사",
  "학생",
  "보호자",
  "강사",
  "일반인",
  "확인 필요",
] as const;

export const PORTAL_OPTIONS = [
  "국가기초학력지원포털",
  "학업성취도평가지원포털",
] as const satisfies readonly Portal[];

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  confirmed: "확정",
  needs_review: "검토 필요",
  deprecated: "사용 중지",
};
