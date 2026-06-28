export type InquiryType = "계정" | "권한" | "서비스이용" | "오류" | "기타";

export type ReviewStatus = "confirmed" | "needs_review" | "deprecated";

export type Portal = "국가기초학력지원포털" | "학업성취도평가지원포털";

export interface FaqCase {
  id: string;
  sourceId: string;
  inquiryType: InquiryType;
  roles: string[];
  question: string;
  answer: string;
  note: string;
  reviewStatus: ReviewStatus;
  important: boolean;
  createdAt: string;
  updatedAt: string;
  portal?: Portal;
  category?: string;
  subCategory?: string;
  detail?: string;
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
  inquiryType: InquiryType | "all";
  role: string;
  reviewStatus: ReviewStatus | "all";
  important: "all" | "important";
  portal: Portal | "all";
  category: string;
  subCategory: string;
}
