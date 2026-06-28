import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { Download, FileUp, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import {
  INQUIRY_TYPE_OPTIONS,
  PORTAL_NAME_OPTIONS,
  ROLE_TYPE_OPTIONS,
} from "./constants/faqCodes";
import type { FaqCase, FaqFilters, InquiryType, PortalName, RoleType } from "./types/faq";
import { useFaqs } from "./hooks/useFaqs";
import { inputDateToRegisteredDate, registeredDateToInputDate, toRegisteredDate } from "./utils/date";
import { generateFaqId } from "./utils/id";
import { DEFAULT_FILTERS } from "./utils/search";

type ImportMode = "replace" | "append" | "dedupe";

type FormState = {
  id: string;
  portalName: PortalName;
  inquiryType: InquiryType;
  roleType: RoleType;
  question: string;
  answer: string;
  registeredDate: string;
  note: string;
};

function getEmptyForm(existingFaqs: FaqCase[]): FormState {
  return {
    id: generateFaqId(existingFaqs),
    portalName: "국가기초학력지원포털",
    inquiryType: "서비스이용",
    roleType: "확인 필요",
    question: "",
    answer: "",
    registeredDate: registeredDateToInputDate(toRegisteredDate()),
    note: "",
  };
}

function toFormState(faq: FaqCase): FormState {
  return {
    id: faq.id,
    portalName: faq.portalName,
    inquiryType: faq.inquiryType,
    roleType: faq.roleType,
    question: faq.question,
    answer: faq.answer,
    registeredDate: registeredDateToInputDate(faq.registeredDate),
    note: faq.note,
  };
}

function toFaqInput(form: FormState): Omit<FaqCase, "id"> {
  return {
    portalName: form.portalName,
    inquiryType: form.inquiryType,
    roleType: form.roleType,
    question: form.question.trim(),
    answer: form.answer.trim(),
    registeredDate: inputDateToRegisteredDate(form.registeredDate),
    note: form.note.trim(),
  };
}

function App() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<FaqFilters>(DEFAULT_FILTERS);
  const [importMode, setImportMode] = useState<ImportMode>("dedupe");
  const [editingFaq, setEditingFaq] = useState<FaqCase | null>(null);
  const [form, setForm] = useState<FormState>(() => getEmptyForm([]));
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

  const openCreateForm = () => {
    setEditingFaq(null);
    setForm(getEmptyForm(faqs));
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

    if (!form.portalName || !form.inquiryType || !form.roleType || !form.question.trim() || !form.answer.trim() || !form.registeredDate) {
      setMessage("포털구분, 문의유형, 권한유형, 질문, 답변, 등록일자는 필수입니다.");
      return;
    }

    try {
      if (editingFaq) {
        await updateFaq(editingFaq.id, toFaqInput(form));
      } else {
        await createFaq({ id: form.id, ...toFaqInput(form) });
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

  return (
    <main className="app">
      <header className="topbar">
        <div>
          <h1>FAQ 검색도구</h1>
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
        <div className="toolbar-head">
          <strong>검색 및 필터</strong>
          <span>포털구분, 문의유형, 권한유형 기준으로 좁혀볼 수 있습니다.</span>
        </div>
        <label className="search-field">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ID, 포털구분, 문의유형, 권한유형, 질문, 답변, 등록일자, 비고 검색"
          />
        </label>
        <div className="filters">
          <select value={filters.portalName} onChange={(event) => updateFilter("portalName", event.target.value as FaqFilters["portalName"])}>
            <option value="all">포털구분 전체</option>
            {PORTAL_NAME_OPTIONS.map((portalName) => (
              <option key={portalName} value={portalName}>{portalName}</option>
            ))}
          </select>
          <select value={filters.inquiryType} onChange={(event) => updateFilter("inquiryType", event.target.value as FaqFilters["inquiryType"])}>
            <option value="all">문의유형 전체</option>
            {INQUIRY_TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          <select value={filters.roleType} onChange={(event) => updateFilter("roleType", event.target.value as FaqFilters["roleType"])}>
            <option value="all">권한유형 전체</option>
            {ROLE_TYPE_OPTIONS.map((roleType) => (
              <option key={roleType} value={roleType}>{roleType}</option>
            ))}
          </select>
        </div>
      </section>

      <section className="summary">
        <div>
          <span>검색 결과</span>
          <strong>{visibleFaqs.length.toLocaleString("ko-KR")}건</strong>
        </div>
        <div>
          <span>전체 사례</span>
          <strong>{faqs.length.toLocaleString("ko-KR")}건</strong>
        </div>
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
                  <span className="badge portal">{faq.portalName}</span>
                  <span className="badge inquiry">{faq.inquiryType}</span>
                  <span className="badge role">{faq.roleType}</span>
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
              <div className="record-line">
                <span>ID {faq.id}</span>
                <span>{faq.registeredDate}</span>
              </div>
              <div className="content-block question-block">
                <span>질문</span>
                <h2>{faq.question}</h2>
              </div>
              <div className="content-block answer-block">
                <span>답변</span>
                <p>{faq.answer}</p>
              </div>
              {faq.note && (
                <div className="content-block note-block">
                  <span>비고</span>
                  <p>{faq.note}</p>
                </div>
              )}
              <dl className="meta-grid">
                <div><dt>포털구분</dt><dd>{faq.portalName}</dd></div>
                <div><dt>ID</dt><dd>{faq.id}</dd></div>
                <div><dt>문의유형</dt><dd>{faq.inquiryType}</dd></div>
                <div><dt>권한유형</dt><dd>{faq.roleType}</dd></div>
                <div><dt>등록일자</dt><dd>{faq.registeredDate}</dd></div>
                <div><dt>비고</dt><dd>{faq.note || "-"}</dd></div>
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
              <label>
                포털구분
                <select value={form.portalName} onChange={(event) => setForm({ ...form, portalName: event.target.value as PortalName })} required>
                  {PORTAL_NAME_OPTIONS.map((portalName) => <option key={portalName} value={portalName}>{portalName}</option>)}
                </select>
              </label>
              <label>
                ID
                <input value={form.id} readOnly />
              </label>
              <label>
                문의유형
                <select value={form.inquiryType} onChange={(event) => setForm({ ...form, inquiryType: event.target.value as InquiryType })} required>
                  {INQUIRY_TYPE_OPTIONS.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </label>
              <label>
                권한유형
                <select value={form.roleType} onChange={(event) => setForm({ ...form, roleType: event.target.value as RoleType })} required>
                  {ROLE_TYPE_OPTIONS.map((roleType) => <option key={roleType} value={roleType}>{roleType}</option>)}
                </select>
              </label>
              <label>
                등록일자
                <input
                  type="date"
                  value={form.registeredDate}
                  onChange={(event) => setForm({ ...form, registeredDate: event.target.value })}
                  required
                />
              </label>
            </div>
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
