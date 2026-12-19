import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  RotateCcw,
  Save,
  ShoppingBag,
} from 'lucide-react';
import type {
  CosmeticCategory,
  FighterCustomization,
  PlayerProfileState,
} from '../game/progressionTypes';
import { FIGHTER_ROSTER, getFighterProfile } from '../game/roster';
import {
  CATEGORY_LABELS,
  STORE_CATALOG,
  STORE_CATEGORIES,
  categoryToSlotKey,
  getStoreItem,
} from '../game/storeCatalog';
import type { PartyId } from '../game/types';
import { FighterAvatar } from './FighterAvatar';
import { FighterPreviewCanvas, type PreviewPoseMode } from './FighterPreviewCanvas';

interface CharacterCustomizationViewProps {
  profile: PlayerProfileState;
  initialFighterId: PartyId;
  onSaveCustomization: (
    fighterId: PartyId,
    customization: FighterCustomization
  ) => Promise<void>;
  onResetCustomization: (fighterId: PartyId) => Promise<void>;
  onOpenStore: () => void;
  onBack: () => void;
}

export const CharacterCustomizationView: React.FC<CharacterCustomizationViewProps> = ({
  profile,
  initialFighterId,
  onSaveCustomization,
  onResetCustomization,
  onOpenStore,
  onBack,
}) => {
  const [selectedFighter, setSelectedFighter] = useState<PartyId>(initialFighterId);
  const [activeSlot, setActiveSlot] = useState<CosmeticCategory>('outfit');
  const [draft, setDraft] = useState<FighterCustomization>(
    () => ({ ...(profile.equippedByFighter[initialFighterId] || {}) })
  );
  const [poseMode, setPoseMode] = useState<PreviewPoseMode>('idle');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft({ ...(profile.equippedByFighter[selectedFighter] || {}) });
    setSavedNotice(null);
  }, [selectedFighter, profile.equippedByFighter]);

  const fighter = getFighterProfile(selectedFighter);

  const ownedInCategory = useMemo(
    () =>
      STORE_CATALOG.filter(
        (item) =>
          item.category === activeSlot &&
          profile.ownedCosmetics.includes(item.id)
      ),
    [activeSlot, profile.ownedCosmetics]
  );

  const activeSlotKey = categoryToSlotKey(activeSlot);
  const currentSlotValue = draft[activeSlotKey] || null;

  const handleSelectSlot = (cat: CosmeticCategory) => {
    setActiveSlot(cat);
    if (cat === 'special_vfx') setPoseMode('special');
    else if (cat === 'victory_anim') setPoseMode('victory');
    else setPoseMode('idle');
  };

  const handleSave = async () => {
    setSaving(true);
    await onSaveCustomization(selectedFighter, draft);
    setSaving(false);
    setSavedNotice(`Saved appearance for ${fighter.fighterName}.`);
  };

  const handleReset = async () => {
    setSaving(true);
    await onResetCustomization(selectedFighter);
    setDraft({});
    setSaving(false);
    setSavedNotice(`Reset ${fighter.fighterName} to default look.`);
  };

  return (
    <div
      className="h-[100dvh] w-full bg-[#0B0E1A] flex flex-col overflow-y-auto overflow-x-hidden"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right, 0px))',
      }}
    >
      {/* Top Bar */}
      <div className="max-w-7xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="min-w-0 flex-1 text-left sm:text-center">
          <h1 className="font-display text-lg sm:text-2xl font-extrabold text-white truncate">
            Character Customization
          </h1>
          <p className="text-xs text-slate-400 truncate">
            Customize outfits, gear, hairstyles, accessories, special VFX, and victory poses
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="min-h-[40px] flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#121629] border border-amber-500/40">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num text-sm font-extrabold text-amber-300 tabular-nums">
              {profile.coins.toLocaleString()}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenStore}
            className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Store
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 py-3 items-stretch">
        {/* Left: Fighter Roster Strip */}
        <div className="lg:col-span-3 space-y-2 overflow-y-auto max-h-[200px] lg:max-h-none pr-1">
          <div className="text-xs font-semibold text-slate-400 pb-1">
            Select Fighter
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-1 gap-2">
            {FIGHTER_ROSTER.map((f) => {
              const eqCount = Object.values(profile.equippedByFighter[f.id] || {}).filter(Boolean).length;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFighter(f.id)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    selectedFighter === f.id
                      ? 'border-amber-400 bg-amber-500/10'
                      : 'border-slate-800 bg-[#121629] hover:border-slate-600'
                  }`}
                >
                  <FighterAvatar partyId={f.id} size={40} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {f.fighterName}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {eqCount > 0 ? `${eqCount} equipped` : 'Default look'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Live 3D Turn-Table Preview */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <FighterPreviewCanvas
            partyId={selectedFighter}
            customization={draft}
            poseMode={poseMode}
            onPoseModeChange={setPoseMode}
            className="w-full h-[300px] sm:h-[380px] lg:flex-1 lg:min-h-[420px]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="flex-1 min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Appearance
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleReset()}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-700 bg-[#121629] hover:bg-slate-800 text-slate-200 font-semibold text-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>
          </div>

          {savedNotice && (
            <div className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-xs font-semibold text-emerald-300">
              {savedNotice}
            </div>
          )}
        </div>

        {/* Right: Category Slots & Owned Cosmetics */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#121629] p-4 flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5">
            {STORE_CATEGORIES.map((cat) => {
              const slotItem = getStoreItem(draft[categoryToSlotKey(cat)]);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectSlot(cat)}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeSlot === cat
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : slotItem
                      ? 'bg-slate-800 text-amber-300 hover:text-white'
                      : 'bg-[#0E1221] text-slate-300 hover:text-white'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-800 pt-3 flex-1 space-y-2 overflow-y-auto">
            <div className="text-xs font-bold text-slate-300">
              {CATEGORY_LABELS[activeSlot]}
            </div>

            {/* Default Option */}
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => {
                  const next = { ...prev };
                  delete next[activeSlotKey];
                  return next;
                })
              }
              className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left cursor-pointer ${
                !currentSlotValue
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-slate-800 bg-[#0E1221] hover:border-slate-600'
              }`}
            >
              <div>
                <div className="text-xs font-bold text-white">Default Signature Style</div>
                <div className="text-[11px] text-slate-400">
                  Original {fighter.fighterName} look
                </div>
              </div>
              {!currentSlotValue && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
            </button>

            {ownedInCategory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-4 text-center space-y-2.5">
                <p className="text-xs text-slate-400">
                  No unlocked items in {CATEGORY_LABELS[activeSlot]} yet.
                </p>
                <button
                  type="button"
                  onClick={onOpenStore}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Browse Store
                </button>
              </div>
            ) : (
              ownedInCategory.map((item) => {
                const selected = currentSlotValue === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        [activeSlotKey]: item.id,
                      }))
                    }
                    className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left cursor-pointer ${
                      selected
                        ? 'border-amber-400 bg-amber-500/10'
                        : 'border-slate-800 bg-[#0E1221] hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {item.rarity} · {item.description}
                      </div>
                    </div>
                    {selected && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
