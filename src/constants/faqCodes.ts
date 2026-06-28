import type { InquiryType, PortalName, RoleType } from "../types/faq";

export const PORTAL_NAME_OPTIONS = [
  "국가기초학력지원포털",
  "학업성취도평가지원포털",
] as const satisfies readonly PortalName[];

export const INQUIRY_TYPE_OPTIONS = [
  "계정",
  "권한",
  "서비스이용",
  "오류",
  "기타",
] as const satisfies readonly InquiryType[];

export const ROLE_TYPE_OPTIONS = [
  "학습지원담당교원",
  "담임교사",
  "교과목교사",
  "학교관리자",
  "확인 필요",
  "보조교사",
  "학생",
  "학부모",
] as const satisfies readonly RoleType[];
