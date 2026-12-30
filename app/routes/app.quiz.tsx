import { useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { authenticate } from "../shopify.server";
import {
  hasDatabaseConfigured,
  listQuizQuestions,
  saveQuizQuestions,
} from "../lib/db-service.server";
import { AdminHeader } from "../components/admin/AdminHeader";
import type { QuizQuestionDTO } from "../types/routine";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const questions = await listQuizQuestions(session.shop);
  return { questions, isDemoMode: !hasDatabaseConfigured() };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const payload = String(formData.get("questions") || "[]");
  const parsed = JSON.parse(payload) as QuizQuestionDTO[];
  await saveQuizQuestions(session.shop, parsed);
  return { ok: true, message: "Quiz builder changes saved." };
};

export default function QuizBuilderPage() {
  const { questions: initial, isDemoMode } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [questions, setQuestions] = useState<QuizQuestionDTO[]>(initial);

  const addQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        shop: "",
        position: prev.length,
        questionKey: `custom_${prev.length + 1}`,
        prompt: "New question prompt",
        description: "Optional helper text shown below the question.",
        type: "single",
        required: false,
        enabled: true,
        weight: 10,
        options: [
          { id: `opt-${Date.now()}-1`, label: "Option A", value: "option_a" },
          { id: `opt-${Date.now()}-2`, label: "Option B", value: "option_b" },
        ],
      },
    ]);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    const copy = [...questions];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setQuestions(copy.map((q, i) => ({ ...q, position: i })));
  };

  const saveAll = () => {
    fetcher.submit(
      { questions: JSON.stringify(questions) },
      { method: "post" },
    );
  };

  return (
    <div className="rk-admin-page">
      <AdminHeader
        title="Quiz Builder"
        subtitle="Configure the multi-step storefront questionnaire and recommendation weights."
        isDemoMode={isDemoMode}
        actions={
          <>
            <button type="button" className="rk-btn rk-btn-secondary" onClick={addQuestion}>
              <Plus size={15} /> Add Question
            </button>
            <button type="button" className="rk-btn rk-btn-primary" onClick={saveAll}>
              <Save size={15} /> Save Quiz
            </button>
          </>
        }
      />

      {fetcher.data?.message && (
        <div
          className="rk-card"
          style={{
            marginBottom: 14,
            padding: "10px 16px",
            background: "var(--rk-sage-tint)",
            color: "var(--rk-forest)",
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          {fetcher.data.message}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {questions.map((q, idx) => (
          <div key={q.id} className="rk-card">
            <div className="rk-card-header" style={{ flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="rk-badge rk-badge-sage">Step {idx + 1}</span>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={q.enabled}
                    onChange={(e) => {
                      const next = [...questions];
                      next[idx] = { ...q, enabled: e.target.checked };
                      setQuestions(next);
                    }}
                  />
                  Enabled
                </label>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  className="rk-btn rk-btn-ghost rk-btn-sm"
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  className="rk-btn rk-btn-ghost rk-btn-sm"
                  onClick={() => move(idx, 1)}
                  disabled={idx === questions.length - 1}
                >
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className="rk-btn rk-btn-danger rk-btn-sm"
                  onClick={() => setQuestions(questions.filter((item) => item.id !== q.id))}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="rk-grid-3">
              <div className="rk-field" style={{ gridColumn: "span 2" }}>
                <label className="rk-label">Question Prompt</label>
                <input
                  className="rk-input"
                  value={q.prompt}
                  onChange={(e) => {
                    const next = [...questions];
                    next[idx] = { ...q, prompt: e.target.value };
                    setQuestions(next);
                  }}
                />
              </div>
              <div className="rk-field">
                <label className="rk-label">Question Type</label>
                <select
                  className="rk-select"
                  value={q.type}
                  onChange={(e) => {
                    const next = [...questions];
                    next[idx] = { ...q, type: e.target.value as QuizQuestionDTO["type"] };
                    setQuestions(next);
                  }}
                >
                  <option value="category">Category</option>
                  <option value="multi">Multi-select</option>
                  <option value="single">Single choice</option>
                  <option value="budget">Budget tier</option>
                </select>
              </div>
            </div>

            <div className="rk-grid-2">
              <div className="rk-field">
                <label className="rk-label">Helper Description</label>
                <input
                  className="rk-input"
                  value={q.description}
                  onChange={(e) => {
                    const next = [...questions];
                    next[idx] = { ...q, description: e.target.value };
                    setQuestions(next);
                  }}
                />
              </div>
              <div className="rk-field">
                <label className="rk-label">Scoring Weight ({q.weight}%)</label>
                <input
                  type="range"
                  min={5}
                  max={50}
                  step={5}
                  value={q.weight}
                  onChange={(e) => {
                    const next = [...questions];
                    next[idx] = { ...q, weight: Number(e.target.value) };
                    setQuestions(next);
                  }}
                  style={{ width: "100%", accentColor: "#1B3B2B", marginTop: 10 }}
                />
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span className="rk-label" style={{ margin: 0 }}>
                  Answer Options ({q.options.length})
                </span>
                <button
                  type="button"
                  className="rk-btn rk-btn-ghost rk-btn-sm"
                  onClick={() => {
                    const next = [...questions];
                    next[idx] = {
                      ...q,
                      options: [
                        ...q.options,
                        { id: `opt-${Date.now()}`, label: "New option", value: `opt_${q.options.length + 1}` },
                      ],
                    };
                    setQuestions(next);
                  }}
                >
                  <Plus size={13} /> Add Option
                </button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 8 }}>
                {q.options.map((opt, optIdx) => (
                  <div
                    key={opt.id}
                    style={{
                      display: "flex",
                      gap: 6,
                      alignItems: "center",
                      padding: 8,
                      borderRadius: 10,
                      border: "1px solid var(--rk-border)",
                      background: "#fafbfa",
                    }}
                  >
                    <input
                      className="rk-input"
                      style={{ padding: "6px 8px", fontSize: 12.5 }}
                      value={opt.label}
                      onChange={(e) => {
                        const next = [...questions];
                        const opts = [...q.options];
                        opts[optIdx] = { ...opt, label: e.target.value };
                        next[idx] = { ...q, options: opts };
                        setQuestions(next);
                      }}
                    />
                    <button
                      type="button"
                      className="rk-btn rk-btn-ghost rk-btn-sm"
                      onClick={() => {
                        const next = [...questions];
                        next[idx] = {
                          ...q,
                          options: q.options.filter((o) => o.id !== opt.id),
                        };
                        setQuestions(next);
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
