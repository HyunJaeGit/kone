import { ChangeEvent, FormEvent, useMemo, useRef, useState } from "react";
import { Download, FileUp, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import {
  INQUIRY_TYPES,
  PORTAL_OPTIONS,
  REVIEW_STATUS_LABELS,
  REVIEW_STATUSES,
  ROLE_OPTIONS,
} from "./constants/faqCodes";
import type { FaqCase, FaqFilters, InquiryType, Portal, ReviewStatus } from "./types/faq";
import { useFaqs } from "./hooks/useFaqs";
import { formatKoreanDateTime } from "./utils/date";
import { DEFAULT_FILTERS, uniqueNonEmpty } from "./utils/search";

type ImportMode = "replace" | "append" | "dedupe";

type FormState = {
  sourceId: string;
  inquiryType: InquiryType;
  roles: string[];
  question: string;
  answer: string;
  note: string;
  reviewStatus: ReviewStatus;
  important: boolean;
  portal: "" | Portal;
  category: string;
  subCategory: string;
  detail: string;
};

const emptyForm: FormState = {
  sourceId: "",
  inquiryType: "계정",
  roles: ["확인 필요"],
  question: "",
  answer: "",
  note: "",
  reviewStatus: "needs_review",
  important: false,
  portal: "",
  category: "",
  subCategory: "",
  detail: "",
};

function toFormState(faq: FaqCase): FormState {
  return {
    sourceId: faq.sourceId,
    inquiryType: faq.inquiryType,
    roles: faq.roles,
    question: faq.question,
    answer: faq.answer,
    note: faq.note,
    reviewStatus: faq.reviewStatus,
    important: faq.important,
    portal: faq.portal ?? "",
    category: faq.category ?? "",
    subCategory: faq.subCategory ?? "",
    detail: faq.detail ?? "",
  };
}

function toFaqInput(form: FormState) {
  return {
    sourceId: form.sourceId.trim(),
    inquiryType: form.inquiryType,
    roles: form.roles,
    question: form.question,
    answer: form.answer,
    note: form.note.trim(),
    reviewStatus: form.reviewStatus,
    important: form.important,
    portal: form.portal || undefined,
    category: form.category.trim() || undefined,
    subCategory: form.subCategory.trim() || undefined,
    detail: form.detail.trim() || undefined,
  };
}

function App() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<FaqFilters>(DEFAULT_FILTERS);
  const [importMode, setImportMode] = useState<ImportMode>("dedupe");
  const [editingFaq, setEditingFaq] = useState<FaqCase | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    faqs,
    visibleFaqs,
    loading,
    message,
    setMessage,
    createFaq,
    updateFaq,
    removeFaq,
    importJsonFile,
    exportJsonFile,
  } = useFaqs(query, filters);

  const categoryOptions = useMemo(() => uniqueNonEmpty(faqs.map((faq) => faq.category)), [faqs]);
  const subCategoryOptions = useMemo(() => uniqueNonEmpty(faqs.map((faq) => faq.subCategory)), [faqs]);

  const openCreateForm = () => {
    setEditingFaq(null);
    setForm(emptyForm);
    setIsFormOpen(true);
  };

  const openEditForm = (faq: FaqCase) => {
    setEditingFaq(faq);
    setForm(toFormState(faq));
    setIsFormOpen(true);
  };

  const updateFilter = <K extends keyof FaqFilters>(key: K, value: FaqFilters[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    if (
      importMode === "replace" &&
      !window.confirm("기존 IndexedDB 데이터를 모두 삭제하고 불러온 JSON으로 교체하시겠습니까?")
    ) {
      return;
    }

    try {
      await importJsonFile(file, importMode);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "JSON 불러오기에 실패했습니다.");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.question.trim() || !form.answer.trim() || form.roles.length === 0) {
      setMessage("문의유형, 권한유형, 질문, 답변은 필수입니다.");
      return;
    }

    try {
      if (editingFaq) {
        await updateFaq(editingFaq.id, toFaqInput(form));
      } else {
        const { sourceId: _sourceId, ...createInput } = toFaqInput(form);
        await createFaq(createInput);
      }
      setIsFormOpen(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "저장에 실패했습니다.");
    }
  };

  const handleDelete = async (faq: FaqCase) => {
    const confirmed = window.confirm(
      "이 FAQ 사례를 삭제하시겠습니까?\n삭제 후에는 JSON 백업 파일이 없으면 복구할 수 없습니다.",
    );
    if (!confirmed) {
      return;
    }

    try {
      await removeFaq(faq.id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "삭제에 실패했습니다.");
    }
  };

  const toggleRole = (role: string) => {
    setForm((current) => ({
      ...current,
      roles: current.roles.includes(role)
        ? current.roles.filter((item) => item !== role)
        : [...current.roles, role],
    }));
  };

  return (
    <main className="app">
      <header className="topbar">
        <div>
          <p className="eyebrow">K1 FAQ Local Tool</p>
          <h1>케이원 FAQ 사례 검색도구</h1>
        </div>
        <div className="top-actions">
          <select
            aria-label="JSON 불러오기 방식"
            value={importMode}
            onChange={(event) => setImportMode(event.target.value as ImportMode)}
          >
            <option value="dedupe">중복 제외 후 추가</option>
            <option value="append">기존 데이터에 추가</option>
            <option value="replace">전체 교체</option>
          </select>
          <button type="button" className="ghost" onClick={() => fileInputRef.current?.click()}>
            <FileUp size={18} />
            JSON 불러오기
          </button>
          <button type="button" className="ghost" onClick={exportJsonFile} disabled={faqs.length === 0}>
            <Download size={18} />
            JSON 내보내기
          </button>
          <button type="button" onClick={openCreateForm}>
            <Plus size={18} />
            신규 등록
          </button>
          <input ref={fileInputRef} className="hidden" type="file" accept="application/json" onChange={handleImport} />
        </div>
      </header>

      {message && (
        <div className="notice">
          <span>{message}</span>
          <button type="button" className="icon-button" aria-label="메시지 닫기" onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <section className="toolbar">
        <label className="search-field">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="질문, 답변, 권한유형, 원본 ID, 비고 검색"
          />
        </label>
        <div className="filters">
          <select value={filters.inquiryType} onChange={(event) => updateFilter("inquiryType", event.target.value as FaqFilters["inquiryType"])}>
            <option value="all">문의유형 전체</option>
            {INQUIRY_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          <select value={filters.role} onChange={(event) => updateFilter("role", event.target.value)}>
            <option value="all">권한유형 전체</option>
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
          <select value={filters.reviewStatus} onChange={(event) => updateFilter("reviewStatus", event.target.value as FaqFilters["reviewStatus"])}>
            <option value="all">검토상태 전체</option>
            {REVIEW_STATUSES.map((status) => (
              <option key={status} value={status}>{REVIEW_STATUS_LABELS[status]}</option>
            ))}
          </select>
          <select value={filters.important} onChange={(event) => updateFilter("important", event.target.value as FaqFilters["important"])}>
            <option value="all">중요 전체</option>
            <option value="important">중요 사례</option>
          </select>
          <select value={filters.portal} onChange={(event) => updateFilter("portal", event.target.value as FaqFilters["portal"])}>
            <option value="all">포털 전체</option>
            {PORTAL_OPTIONS.map((portal) => (
              <option key={portal} value={portal}>{portal}</option>
            ))}
          </select>
          <select value={filters.category} onChange={(event) => updateFilter("category", event.target.value)}>
            <option value="all">대분류 전체</option>
            {categoryOptions.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <select value={filters.subCategory} onChange={(event) => updateFilter("subCategory", event.target.value)}>
            <option value="all">중분류 전체</option>
            {subCategoryOptions.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
      </section>

      <section className="summary">
        <strong>{visibleFaqs.length.toLocaleString("ko-KR")}</strong>
        <span>/ {faqs.length.toLocaleString("ko-KR")}건</span>
      </section>

      <section className="faq-list">
        {loading ? (
          <div className="empty">IndexedDB 데이터를 불러오는 중입니다.</div>
        ) : visibleFaqs.length === 0 ? (
          <div className="empty">등록된 FAQ 사례가 없습니다. JSON을 불러오거나 신규 사례를 등록하세요.</div>
        ) : (
          visibleFaqs.map((faq) => (
            <article className="faq-card" key={faq.id}>
              <div className="card-head">
                <div className="badges">
                  <span className="badge">{faq.inquiryType}</span>
                  <span className={`badge status-${faq.reviewStatus}`}>{REVIEW_STATUS_LABELS[faq.reviewStatus]}</span>
                  {faq.important && <span className="badge important">중요</span>}
                </div>
                <div className="card-actions">
                  <button type="button" className="icon-button" aria-label="수정" onClick={() => openEditForm(faq)}>
                    <Pencil size={17} />
                  </button>
                  <button type="button" className="icon-button danger" aria-label="삭제" onClick={() => handleDelete(faq)}>
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
              <h2>{faq.question}</h2>
              <p className="answer">{faq.answer}</p>
              {faq.note && <p className="note">{faq.note}</p>}
              <dl className="meta-grid">
                <div><dt>권한유형</dt><dd>{faq.roles.join(", ")}</dd></div>
                <div><dt>원본 ID</dt><dd>{faq.sourceId || "-"}</dd></div>
                <div><dt>등록일</dt><dd>{formatKoreanDateTime(faq.createdAt)}</dd></div>
                <div><dt>수정일</dt><dd>{formatKoreanDateTime(faq.updatedAt)}</dd></div>
                {faq.portal && <div><dt>포털</dt><dd>{faq.portal}</dd></div>}
                {faq.category && <div><dt>대분류</dt><dd>{faq.category}</dd></div>}
                {faq.subCategory && <div><dt>중분류</dt><dd>{faq.subCategory}</dd></div>}
              </dl>
            </article>
          ))
        )}
      </section>

      {isFormOpen && (
        <div className="modal-backdrop" role="presentation">
          <form className="modal" onSubmit={handleSubmit}>
            <div className="modal-head">
              <h2>{editingFaq ? "사례 수정" : "신규 사례 등록"}</h2>
              <button type="button" className="icon-button" aria-label="닫기" onClick={() => setIsFormOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="form-grid">
              {editingFaq && (
                <label>
                  원본 ID
                  <input value={form.sourceId} onChange={(event) => setForm({ ...form, sourceId: event.target.value })} />
                </label>
              )}
              <label>
                문의유형
                <select value={form.inquiryType} onChange={(event) => setForm({ ...form, inquiryType: event.target.value as InquiryType })}>
                  {INQUIRY_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </label>
              <label>
                검토 상태
                <select value={form.reviewStatus} onChange={(event) => setForm({ ...form, reviewStatus: event.target.value as ReviewStatus })}>
                  {REVIEW_STATUSES.map((status) => <option key={status} value={status}>{REVIEW_STATUS_LABELS[status]}</option>)}
                </select>
              </label>
              <label>
                포털
                <select value={form.portal} onChange={(event) => setForm({ ...form, portal: event.target.value as FormState["portal"] })}>
                  <option value="">선택 안 함</option>
                  {PORTAL_OPTIONS.map((portal) => <option key={portal} value={portal}>{portal}</option>)}
                </select>
              </label>
              <label>
                대분류
                <input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
              </label>
              <label>
                중분류
                <input value={form.subCategory} onChange={(event) => setForm({ ...form, subCategory: event.target.value })} />
              </label>
            </div>
            <fieldset>
              <legend>권한유형</legend>
              <div className="role-grid">
                {ROLE_OPTIONS.map((role) => (
                  <label className="check-label" key={role}>
                    <input type="checkbox" checked={form.roles.includes(role)} onChange={() => toggleRole(role)} />
                    {role}
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              질문
              <textarea rows={3} value={form.question} onChange={(event) => setForm({ ...form, question: event.target.value })} required />
            </label>
            <label>
              답변
              <textarea rows={5} value={form.answer} onChange={(event) => setForm({ ...form, answer: event.target.value })} required />
            </label>
            <label>
              비고
              <textarea rows={2} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
            </label>
            <label>
              상세 처리 절차
              <textarea rows={3} value={form.detail} onChange={(event) => setForm({ ...form, detail: event.target.value })} />
            </label>
            <label className="check-label important-toggle">
              <input type="checkbox" checked={form.important} onChange={(event) => setForm({ ...form, important: event.target.checked })} />
              중요 사례
            </label>
            <div className="modal-actions">
              <button type="button" className="ghost" onClick={() => setIsFormOpen(false)}>취소</button>
              <button type="submit">{editingFaq ? "수정 저장" : "등록"}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

export default App;
