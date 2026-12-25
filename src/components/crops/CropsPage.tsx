import React, { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import type { CropRecord, GrowthStage, SoilType } from '../../types/index.js';
import type { Translations } from '../../i18n/translations.js';
import { SUPPORTED_CROPS } from '../../lib/crop-disease/dataset.js';
import { apiRequest } from '../../lib/api.js';
import { Button, Card, EmptyState, FieldLabel, Input, Select, Textarea, formatShortDate } from '../ui/Primitives.js';

interface CropsPageProps {
  t: Translations;
  token: string | null;
  isDemo: boolean;
  crops: CropRecord[];
  onCropSaved: (crop: CropRecord, isEdit: boolean) => void;
  onCropDeleted: (id: string) => void;
}

export function CropsPage({
  t,
  token,
  isDemo,
  crops,
  onCropSaved,
  onCropDeleted,
}: CropsPageProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [cropType, setCropType] = useState('Tomato');
  const [variety, setVariety] = useState('');
  const [plantingDate, setPlantingDate] = useState(new Date().toISOString().slice(0, 10));
  const [growthStage, setGrowthStage] = useState<GrowthStage>('vegetative');
  const [areaAcres, setAreaAcres] = useState('1.0');
  const [soilType, setSoilType] = useState<SoilType>('loamy');
  const [latestSoilMoisture, setLatestSoilMoisture] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function openNewForm() {
    setEditingId(null);
    setName('');
    setCropType('Tomato');
    setVariety('');
    setPlantingDate(new Date().toISOString().slice(0, 10));
    setGrowthStage('vegetative');
    setAreaAcres('1.0');
    setSoilType('loamy');
    setLatestSoilMoisture('');
    setNotes('');
    setError('');
    setShowForm(true);
  }

  function openEditForm(crop: CropRecord) {
    setEditingId(crop.id);
    setName(crop.name);
    setCropType(crop.cropType);
    setVariety(crop.variety);
    setPlantingDate(crop.plantingDate);
    setGrowthStage(crop.growthStage);
    setAreaAcres(String(crop.areaAcres));
    setSoilType(crop.soilType);
    setLatestSoilMoisture(crop.latestSoilMoisture !== null ? String(crop.latestSoilMoisture) : '');
    setNotes(crop.notes);
    setError('');
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const payload = {
      name: name.trim(),
      cropType,
      variety: variety.trim(),
      plantingDate,
      growthStage,
      areaAcres: Math.max(0.05, Number(areaAcres) || 1),
      soilType,
      latestSoilMoisture: latestSoilMoisture.trim() ? Number(latestSoilMoisture) : null,
      notes: notes.trim(),
    };

    if (isDemo) {
      const demoCrop: CropRecord = {
        id: editingId ?? `demo-crop-${Date.now()}`,
        ...payload,
        healthStatus: 'needs_review',
        isActive: true,
        createdAt: new Date().toISOString(),
        isSampleDemo: true,
      };
      onCropSaved(demoCrop, Boolean(editingId));
      setShowForm(false);
      return;
    }

    setLoading(true);
    try {
      if (editingId) {
        const res = await apiRequest<{ crop: CropRecord }>(`/api/crops/${editingId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        onCropSaved(res.crop, true);
      } else {
        const res = await apiRequest<{ crop: CropRecord }>('/api/crops', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onCropSaved(res.crop, false);
      }
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (isDemo) {
      onCropDeleted(id);
      return;
    }
    try {
      await apiRequest(`/api/crops/${id}`, { method: 'DELETE', token });
      onCropDeleted(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.errorGeneric);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3A26]">
            {t.nav.crops}
          </h1>
          <p className="mt-1 text-sm text-[#506658]">
            Manage your active farm plots, planting dates, soil profiles, and growth stages.
          </p>
        </div>
        <Button onClick={openNewForm}>
          <Plus className="w-4 h-4" />
          Add Crop Plot
        </Button>
      </div>

      {showForm && (
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-[#0F3A26] mb-4">
            {editingId ? 'Edit Crop Plot' : 'Add New Crop Plot'}
          </h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <FieldLabel htmlFor="plot-name">Plot Name</FieldLabel>
                <Input
                  id="plot-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., East Plot — Tomato"
                />
              </div>
              <div>
                <FieldLabel htmlFor="plot-type">Crop Type</FieldLabel>
                <Select
                  id="plot-type"
                  value={cropType}
                  onChange={(e) => setCropType(e.target.value)}
                >
                  {SUPPORTED_CROPS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="plot-variety" hint={t.common.optional}>
                  Variety
                </FieldLabel>
                <Input
                  id="plot-variety"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  placeholder="e.g., Arka Rakshak"
                />
              </div>
              <div>
                <FieldLabel htmlFor="plot-date">Planting Date</FieldLabel>
                <Input
                  id="plot-date"
                  type="date"
                  required
                  value={plantingDate}
                  onChange={(e) => setPlantingDate(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="plot-stage">Growth Stage</FieldLabel>
                <Select
                  id="plot-stage"
                  value={growthStage}
                  onChange={(e) => setGrowthStage(e.target.value as GrowthStage)}
                >
                  <option value="seedling">Seedling</option>
                  <option value="vegetative">Vegetative</option>
                  <option value="flowering">Flowering</option>
                  <option value="fruiting">Fruiting / Grain Fill</option>
                  <option value="maturity">Maturity</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="plot-soil">Soil Type</FieldLabel>
                <Select
                  id="plot-soil"
                  value={soilType}
                  onChange={(e) => setSoilType(e.target.value as SoilType)}
                >
                  <option value="loamy">Loamy</option>
                  <option value="sandy">Sandy</option>
                  <option value="clay">Clay</option>
                  <option value="silt">Silt</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="plot-area">Area (Acres)</FieldLabel>
                <Input
                  id="plot-area"
                  type="number"
                  step="0.1"
                  min="0.05"
                  value={areaAcres}
                  onChange={(e) => setAreaAcres(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="plot-moisture" hint={t.common.optional}>
                  Soil Moisture (%)
                </FieldLabel>
                <Input
                  id="plot-moisture"
                  type="number"
                  min={0}
                  max={100}
                  value={latestSoilMoisture}
                  onChange={(e) => setLatestSoilMoisture(e.target.value)}
                  placeholder="0–100"
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="plot-notes" hint={t.common.optional}>
                Notes
              </FieldLabel>
              <Textarea
                id="plot-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observations, irrigation system, or fertilizer schedule notes"
              />
            </div>

            {error && <p className="text-sm text-[#B91C1C]">{error}</p>}

            <div className="flex items-center gap-2.5">
              <Button type="submit" disabled={loading}>
                {loading ? t.common.loading : t.common.save}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                {t.common.cancel}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {crops.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-5">
          {crops.map((crop) => (
            <Card key={crop.id} className="p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0F3A26]">{crop.name}</h2>
                    <p className="text-xs text-[#5B7063] mt-0.5">
                      {crop.cropType}
                      {crop.variety ? ` · ${crop.variety}` : ''}
                      {crop.isSampleDemo ? ' · Demo' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditForm(crop)}
                      aria-label={`Edit ${crop.name}`}
                      className="p-2 rounded-lg text-[#485E50] hover:bg-[#EBF4EE] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(crop.id)}
                      aria-label={`Delete ${crop.name}`}
                      className="p-2 rounded-lg text-[#8D3838] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <dl className="mt-4 pt-4 border-t border-[#E8EFEA] grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#5E7466]">Growth Stage</dt>
                    <dd className="font-medium capitalize text-[#111F16]">{crop.growthStage}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5E7466]">Soil Moisture</dt>
                    <dd className="font-mono font-semibold text-[#0F3A26] tabular-nums">
                      {crop.latestSoilMoisture !== null ? `${crop.latestSoilMoisture}%` : 'Not logged'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5E7466]">Planted</dt>
                    <dd className="text-[#111F16]">{formatShortDate(crop.plantingDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5E7466]">Area / Soil</dt>
                    <dd className="text-[#111F16] capitalize tabular-nums">
                      {crop.areaAcres} ac · {crop.soilType}
                    </dd>
                  </div>
                </dl>
                {crop.notes && <p className="mt-3 text-xs text-[#546A5C] leading-relaxed">{crop.notes}</p>}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            title="No crop plots registered yet"
            description="Add your first plot with its planting date, growth stage, and soil type to personalize irrigation and action plan recommendations."
            action={<Button onClick={openNewForm}>Add First Crop Plot</Button>}
          />
        </Card>
      )}
    </div>
  );
}
