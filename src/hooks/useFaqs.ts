import { useCallback, useEffect, useMemo, useState } from "react";
import { deleteFaq, getAllFaqs, saveFaq, saveFaqs, replaceFaqs } from "../db/faqStore";
import type { FaqCase, FaqFilters } from "../types/faq";
import { buildDataset, findDuplicateIds, normalizeDataset, removeDuplicateFaqs } from "../utils/jsonDataset";
import { filterFaqs } from "../utils/search";
import { formatBackupTimestamp } from "../utils/date";
import { generateFaqId } from "../utils/id";

type ImportMode = "replace" | "append" | "dedupe";

export function useFaqs(query: string, filters: FaqFilters) {
  const [faqs, setFaqs] = useState<FaqCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadFaqs = useCallback(async () => {
    setLoading(true);
    const stored = await getAllFaqs();
    const { faqs: normalized } = normalizeDataset({
      schemaVersion: "1.0.0",
      datasetId: "k1-faq-dataset",
      datasetName: "케이원 FAQ 사례 데이터",
      exportedAt: "",
      recordCount: stored.length,
      faqs: stored,
    });
    if (JSON.stringify(stored) !== JSON.stringify(normalized)) {
      await replaceFaqs(normalized);
    }
    setFaqs(normalized.sort((a, b) => b.registeredDate.localeCompare(a.registeredDate)));
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadFaqs();
  }, [loadFaqs]);

  const visibleFaqs = useMemo(() => filterFaqs(faqs, query, filters), [faqs, query, filters]);

  const createFaq = useCallback(
    async (input: Omit<FaqCase, "id"> & { id?: string }) => {
      const question = input.question.trim();
      if (faqs.some((faq) => faq.question.trim() === question)) {
        throw new Error("동일한 질문이 이미 등록되어 있습니다.");
      }

      const faq: FaqCase = {
        ...input,
        id: input.id || generateFaqId(faqs),
        question,
        answer: input.answer.trim(),
      };

      await saveFaq(faq);
      setFaqs((current) => [faq, ...current]);
      setMessage("신규 사례가 등록되었습니다.");
    },
    [faqs],
  );

  const updateFaq = useCallback(async (id: string, input: Omit<FaqCase, "id">) => {
    const current = faqs.find((faq) => faq.id === id);
    if (!current) {
      throw new Error("수정할 사례를 찾을 수 없습니다.");
    }

    const question = input.question.trim();
    if (faqs.some((faq) => faq.id !== id && faq.question.trim() === question)) {
      throw new Error("동일한 질문이 이미 등록되어 있습니다.");
    }

    const updated: FaqCase = {
      ...input,
      id,
      question,
      answer: input.answer.trim(),
    };

    await saveFaq(updated);
    setFaqs((items) => items.map((faq) => (faq.id === id ? updated : faq)));
    setMessage("사례가 수정되었습니다.");
  }, [faqs]);

  const removeFaq = useCallback(async (id: string) => {
    await deleteFaq(id);
    setFaqs((items) => items.filter((faq) => faq.id !== id));
    setMessage("사례가 삭제되었습니다.");
  }, []);

  const importJsonFile = useCallback(
    async (file: File, mode: ImportMode) => {
      const text = await file.text();
      let parsed: unknown;

      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        throw new Error("JSON 문법이 올바르지 않습니다.");
      }

      const { faqs: incoming, warnings } = normalizeDataset(parsed, faqs);
      const duplicateIdsInFile = findDuplicateIds(incoming);

      if (duplicateIdsInFile.length > 0 && mode !== "dedupe") {
        throw new Error(`불러온 JSON 내부에 중복 ID가 있습니다: ${duplicateIdsInFile.slice(0, 5).join(", ")}`);
      }

      if (mode === "replace") {
        await replaceFaqs(incoming);
        setFaqs(incoming);
        setMessage(`전체 교체 완료: ${incoming.length}건${warnings.length ? `, 보완 ${warnings.length}건` : ""}`);
        return;
      }

      if (mode === "append") {
        const duplicateIds = incoming.filter((faq) => faqs.some((stored) => stored.id === faq.id));
        if (duplicateIds.length > 0) {
          throw new Error(`ID 중복 ${duplicateIds.length}건이 있어 추가할 수 없습니다.`);
        }
        await saveFaqs(incoming);
        setFaqs((current) => [...incoming, ...current]);
        setMessage(`추가 완료: ${incoming.length}건${warnings.length ? `, 보완 ${warnings.length}건` : ""}`);
        return;
      }

      const deduped = removeDuplicateFaqs(incoming, faqs);
      await saveFaqs(deduped);
      setFaqs((current) => [...deduped, ...current]);
      setMessage(
        `중복 제외 후 추가 완료: ${deduped.length}건, 제외 ${incoming.length - deduped.length}건${
          warnings.length ? `, 보완 ${warnings.length}건` : ""
        }`,
      );
    },
    [faqs],
  );

  const exportJsonFile = useCallback(() => {
    const dataset = buildDataset(faqs);
    const blob = new Blob([JSON.stringify(dataset, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `k1-faq-backup-${formatBackupTimestamp()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [faqs]);

  return {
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
  };
}
