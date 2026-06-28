export type PortalName = "국가기초학력지원포털" | "학업성취도평가지원포털";

export type InquiryType = "계정" | "권한" | "서비스이용" | "오류" | "기타";

export type RoleType =
  | "학습지원담당교원"
  | "담임교사"
  | "교과목교사"
  | "학교관리자"
  | "확인 필요"
  | "보조교사"
  | "학생";

export interface FaqCase {
  id: string;
  portalName: PortalName;
  inquiryType: InquiryType;
  roleType: RoleType;
  question: string;
  answer: string;
  registeredDate: string;
  note: string;
  sourceId: string;
}

export interface FaqDataset {
  schemaVersion: "1.0.0";
  datasetId: "k1-faq-dataset";
  datasetName: "케이원 FAQ 사례 데이터";
  exportedAt: string;
  recordCount: number;
  faqs: FaqCase[];
}

export interface FaqFilters {
  portalName: PortalName | "all";
  inquiryType: InquiryType | "all";
  roleType: RoleType | "all";
}
