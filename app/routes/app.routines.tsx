import { useEffect, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Copy,
  Eye,
  GripVertical,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { authenticate } from "../shopify.server";
import {
  createRoutine,
  deleteRoutine,
  duplicateRoutine,
  hasDatabaseConfigured,
  listProductMappings,
  listRoutines,
  updateRoutine,
} from "../lib/db-service.server";
import { CATEGORY_LABELS, formatMoney } from "../data/demo-data";
import { ROUTINE_TEMPLATES } from "../data/templates";
import { AdminHeader } from "../components/admin/AdminHeader";
import type {
  BudgetTier,
  ProductMappingDTO,
  RoutineCategory,
  RoutineDTO,
  RoutineStepDTO,
  TimeOfDay,
} from "../types/routine";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const [routines, products] = await Promise.all([
    listRoutines(session.shop),
    listProductMappings(session.shop),
  ]);
  return {
    routines,
    products,
    isDemoMode: !hasDatabaseConfigured(),
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  const formData = await request.formData();
  const intent = String(formData.get("intent") || "");

  if (intent === "create") {
    const title = String(formData.get("title") || "New Routine").trim();
    const category = String(formData.get("category") || "skincare") as RoutineCategory;
    const created = await createRoutine(shop, {
      title,
      category,
      templateId:
        ROUTINE_TEMPLATES.find((t) => t.category === category)?.id ?? "botanical-glow",
      status: "draft",
      description: `Personalized ${CATEGORY_LABELS[category] ?? "care"} routine.`,
      steps: [],
    });
    return { ok: true, intent, routineId: created.id, message: "Routine created" };
  }

  if (intent === "duplicate") {
    const id = String(formData.get("routineId") || "");
    const copy = await duplicateRoutine(shop, id);
    return { ok: Boolean(copy), intent, routineId: copy?.id, message: "Routine duplicated" };
  }

  if (intent === "delete") {
    const id = String(formData.get("routineId") || "");
    await deleteRoutine(shop, id);
    return { ok: true, intent, message: "Routine deleted" };
  }

  if (intent === "save") {
    const raw = String(formData.get("payload") || "{}");
    const parsed = JSON.parse(raw) as RoutineDTO;
    const updated = await updateRoutine(shop, parsed.id, {
      title: parsed.title,
      description: parsed.description,
      category: parsed.category,
      templateId: parsed.templateId,
      status: parsed.status,
      budgetTier: parsed.budgetTier,
      timeOfDay: parsed.timeOfDay,
      goalTags: parsed.goalTags,
      steps: parsed.steps,
    });
    return {
      ok: Boolean(updated),
      intent,
      routineId: updated?.id,
      message: "Routine saved successfully",
    };
  }

  return { ok: false, message: "Unknown action" };
};

function SortableStepRow({
  step,
  products,
  onChange,
  onRemove,
}: {
  step: RoutineStepDTO;
  products: ProductMappingDTO[];
  onChange: (updated: RoutineStepDTO) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
    background: "#fff",
    border: "1px solid var(--rk-border-strong)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  };

  const handleProductSelect = (variantId: string) => {
    const found = products.find((p) => p.shopifyVariantId === variantId);
    if (!found) {
      onChange({
        ...step,
        shopifyProductId: null,
        shopifyVariantId: null,
        productTitle: null,
        productHandle: null,
        productPriceCents: 0,
      });
      return;
    }
    onChange({
      ...step,
      shopifyProductId: found.shopifyProductId,
      shopifyVariantId: found.shopifyVariantId,
      productTitle: found.title,
      productHandle: found.handle,
      productImageUrl: found.imageUrl,
      productPriceCents: found.priceCents,
      currency: found.currency,
    });
  };

  return (
    <div ref={setNodeRef} style={style}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Drag step to reorder"
          style={{
            border: "none",
            background: "var(--rk-sage-tint)",
            color: "var(--rk-forest)",
            borderRadius: 8,
            padding: 7,
            cursor: "grab",
            marginTop: 2,
          }}
        >
          <GripVertical size={15} />
        </button>

        <div style={{ flex: 1, display: "grid", gap: 10 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr 0.7fr", gap: 8 }}>
            <input
              className="rk-input"
              value={step.stepName}
              onChange={(e) => onChange({ ...step, stepName: e.target.value })}
              placeholder="Step name (e.g. Gentle Cleanse)"
            />
            <input
              className="rk-input"
              value={step.slotLabel}
              onChange={(e) => onChange({ ...step, slotLabel: e.target.value })}
              placeholder="Slot label"
            />
            <select
              className="rk-select"
              value={step.timeOfDay}
              onChange={(e) =>
                onChange({ ...step, timeOfDay: e.target.value as TimeOfDay })
              }
            >
              <option value="both">AM & PM</option>
              <option value="am">Morning (AM)</option>
              <option value="pm">Evening (PM)</option>
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 8 }}>
            <select
              className="rk-select"
              value={step.shopifyVariantId || ""}
              onChange={(e) => handleProductSelect(e.target.value)}
            >
              <option value="">Assign Shopify Product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.shopifyVariantId}>
                  {p.title} — {formatMoney(p.priceCents)} ({CATEGORY_LABELS[p.category]})
                </option>
              ))}
            </select>
            <input
              className="rk-input"
              value={step.instructions}
              onChange={(e) => onChange({ ...step, instructions: e.target.value })}
              placeholder="How to apply / use"
            />
          </div>
        </div>

        <button
          type="button"
          className="rk-btn rk-btn-danger rk-btn-sm"
          onClick={onRemove}
          aria-label="Remove step"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

export default function RoutineBuilderPage() {
  const { routines, products, isDemoMode } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [selectedId, setSelectedId] = useState<string>(routines[0]?.id ?? "");
  const [draft, setDraft] = useState<RoutineDTO | null>(routines[0] ?? null);
  const [showPreview, setShowPreview] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  useEffect(() => {
    if (fetcher.data?.routineId) {
      setSelectedId(fetcher.data.routineId);
    }
  }, [fetcher.data?.routineId]);

  useEffect(() => {
    const found = routines.find((r) => r.id === selectedId) ?? routines[0] ?? null;
    setDraft(found ? { ...found, steps: found.steps.map((s) => ({ ...s })) } : null);
  }, [selectedId, routines]);

  const handleDragEnd = (event: DragEndEvent) => {
    if (!draft) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = draft.steps.findIndex((s) => s.id === active.id);
    const newIndex = draft.steps.findIndex((s) => s.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(draft.steps, oldIndex, newIndex).map((s, idx) => ({
      ...s,
      position: idx,
    }));
    setDraft({ ...draft, steps: reordered });
  };

  const addStep = () => {
    if (!draft) return;
    const newStep: RoutineStepDTO = {
      id: `st-${Date.now()}`,
      position: draft.steps.length,
      stepName: `Step ${draft.steps.length + 1}`,
      slotLabel: "Treatment",
      instructions: "",
      timeOfDay: "both",
      isOptional: false,
      shopifyProductId: null,
      shopifyVariantId: null,
      productTitle: null,
      productHandle: null,
      productImageUrl: null,
      productPriceCents: 0,
      currency: "USD",
      alternativeIds: [],
    };
    setDraft({ ...draft, steps: [...draft.steps, newStep] });
  };

  const handleSave = () => {
    if (!draft) return;
    fetcher.submit(
      { intent: "save", payload: JSON.stringify(draft) },
      { method: "post" },
    );
  };

  const totalDraftPrice = draft
    ? draft.steps.reduce((sum, s) => sum + (s.productPriceCents || 0), 0)
    : 0;

  return (
    <div className="rk-admin-page">
      <AdminHeader
        title="Routine Builder"
        subtitle="Create, reorder via drag-and-drop, preview, and publish personalized routines."
        isDemoMode={isDemoMode}
        actions={
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="create" />
            <input type="hidden" name="title" value="New Personal Routine" />
            <input type="hidden" name="category" value="skincare" />
            <button type="submit" className="rk-btn rk-btn-primary">
              <Plus size={15} /> Create Routine
            </button>
          </fetcher.Form>
        }
      />

      {fetcher.data?.message && (
        <div
          className="rk-card"
          style={{
            marginBottom: 14,
            padding: "10px 16px",
            background: "var(--rk-sage-tint)",
            borderColor: "var(--rk-sage-light)",
            fontSize: 13,
            fontWeight: 600,
            color: "var(--rk-forest)",
          }}
        >
          {fetcher.data.message}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 16, alignItems: "start" }}>
        {/* Left: Routines List */}
        <div className="rk-card" style={{ padding: 14 }}>
          <h2 className="rk-card-title" style={{ marginBottom: 12 }}>
            Your Routines ({routines.length})
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {routines.map((rt) => (
              <button
                key={rt.id}
                type="button"
                onClick={() => setSelectedId(rt.id)}
                style={{
                  textAlign: "left",
                  padding: 12,
                  borderRadius: 12,
                  border:
                    selectedId === rt.id
                      ? "1.5px solid var(--rk-forest)"
                      : "1px solid var(--rk-border)",
                  background:
                    selectedId === rt.id ? "var(--rk-sage-tint)" : "#fff",
                  cursor: "pointer",
                  width: "100%",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 6, marginBottom: 4 }}>
                  <strong style={{ fontSize: 13.5, color: "var(--rk-forest)" }}>
                    {rt.title}
                  </strong>
                  <span className={`rk-badge rk-badge-${rt.status}`}>{rt.status}</span>
                </div>
                <div style={{ fontSize: 12, color: "var(--rk-ink-muted)" }}>
                  {CATEGORY_LABELS[rt.category]} · {rt.steps.length} steps
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Routine Editor */}
        {draft ? (
          <div className="rk-card">
            <div className="rk-card-header" style={{ flexWrap: "wrap" }}>
              <div>
                <h2 className="rk-card-title" style={{ fontSize: 18 }}>
                  {draft.title}
                </h2>
                <span style={{ fontSize: 12, color: "var(--rk-ink-muted)" }}>
                  Bundle value: {formatMoney(totalDraftPrice)} · {draft.steps.length} steps
                </span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="rk-btn rk-btn-secondary rk-btn-sm"
                  onClick={() => setShowPreview((v) => !v)}
                >
                  <Eye size={14} /> {showPreview ? "Hide Preview" : "Preview"}
                </button>
                <fetcher.Form method="post">
                  <input type="hidden" name="intent" value="duplicate" />
                  <input type="hidden" name="routineId" value={draft.id} />
                  <button type="submit" className="rk-btn rk-btn-secondary rk-btn-sm">
                    <Copy size={14} /> Duplicate
                  </button>
                </fetcher.Form>
                <fetcher.Form method="post">
                  <input type="hidden" name="intent" value="delete" />
                  <input type="hidden" name="routineId" value={draft.id} />
                  <button type="submit" className="rk-btn rk-btn-danger rk-btn-sm">
                    <Trash2 size={14} /> Delete
                  </button>
                </fetcher.Form>
                <button
                  type="button"
                  className="rk-btn rk-btn-primary rk-btn-sm"
                  onClick={handleSave}
                >
                  <Save size={14} /> Save Routine
                </button>
              </div>
            </div>

            <div className="rk-grid-2" style={{ marginBottom: 14 }}>
              <div className="rk-field">
                <label className="rk-label">Routine Title</label>
                <input
                  className="rk-input"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </div>
              <div className="rk-field">
                <label className="rk-label">Status</label>
                <select
                  className="rk-select"
                  value={draft.status}
                  onChange={(e) =>
                    setDraft({ ...draft, status: e.target.value as RoutineDTO["status"] })
                  }
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published (Live)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="rk-grid-3" style={{ marginBottom: 14 }}>
              <div className="rk-field">
                <label className="rk-label">Category</label>
                <select
                  className="rk-select"
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({ ...draft, category: e.target.value as RoutineCategory })
                  }
                >
                  {(Object.keys(CATEGORY_LABELS) as RoutineCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="rk-field">
                <label className="rk-label">Template</label>
                <select
                  className="rk-select"
                  value={draft.templateId}
                  onChange={(e) => setDraft({ ...draft, templateId: e.target.value })}
                >
                  {ROUTINE_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.categoryLabel})
                    </option>
                  ))}
                </select>
              </div>
              <div className="rk-field">
                <label className="rk-label">Target Budget</label>
                <select
                  className="rk-select"
                  value={draft.budgetTier}
                  onChange={(e) =>
                    setDraft({ ...draft, budgetTier: e.target.value as BudgetTier })
                  }
                >
                  <option value="essential">Essential</option>
                  <option value="mid">Curated (Mid)</option>
                  <option value="luxury">Prestige (Luxury)</option>
                  <option value="any">Any Budget</option>
                </select>
              </div>
            </div>

            <div className="rk-field">
              <label className="rk-label">Description</label>
              <textarea
                rows={2}
                className="rk-textarea"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </div>

            <div className="rk-card-header" style={{ marginTop: 18 }}>
              <h3 className="rk-card-title">
                Routine Steps (Drag handle to reorder)
              </h3>
              <button
                type="button"
                className="rk-btn rk-btn-secondary rk-btn-sm"
                onClick={addStep}
              >
                <Plus size={14} /> Add Step
              </button>
            </div>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={draft.steps.map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                {draft.steps.length === 0 ? (
                  <div className="rk-empty">
                    No steps yet. Click <strong>Add Step</strong> to compose this routine.
                  </div>
                ) : (
                  draft.steps.map((step, idx) => (
                    <SortableStepRow
                      key={step.id}
                      step={step}
                      products={products}
                      onChange={(updated) => {
                        const next = [...draft.steps];
                        next[idx] = updated;
                        setDraft({ ...draft, steps: next });
                      }}
                      onRemove={() => {
                        setDraft({
                          ...draft,
                          steps: draft.steps
                            .filter((s) => s.id !== step.id)
                            .map((s, i) => ({ ...s, position: i })),
                        });
                      }}
                    />
                  ))
                )}
              </SortableContext>
            </DndContext>

            {showPreview && (
              <div
                style={{
                  marginTop: 20,
                  padding: 18,
                  borderRadius: 16,
                  background: "var(--rk-cream)",
                  border: "1px solid var(--rk-border-strong)",
                }}
              >
                <h4 style={{ margin: "0 0 12px", color: "var(--rk-forest)" }}>
                  Customer View Preview
                </h4>
                <div style={{ display: "grid", gap: 8 }}>
                  {draft.steps.map((s, i) => (
                    <div
                      key={s.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "10px 14px",
                        borderRadius: 12,
                        background: "#fff",
                        border: "1px solid var(--rk-border)",
                      }}
                    >
                      <div>
                        <span className="rk-badge rk-badge-sage" style={{ marginRight: 8 }}>
                          0{i + 1} · {s.timeOfDay.toUpperCase()}
                        </span>
                        <strong>{s.stepName}</strong>
                        <span style={{ color: "var(--rk-ink-muted)", fontSize: 12.5, marginLeft: 8 }}>
                          {s.productTitle || "Unassigned product"}
                        </span>
                      </div>
                      <strong>{formatMoney(s.productPriceCents)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rk-card rk-empty">Create your first routine to start editing.</div>
        )}
      </div>
    </div>
  );
}
