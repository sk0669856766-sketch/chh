import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Eye,
  FileWarning,
  Lock,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { getCharacterAssetAvailabilityReport } from '../game/characterAssets';
import type {
  CosmeticCategory,
  FighterCustomization,
  PlayerProfileState,
  RarityTier,
  StoreItem,
} from '../game/progressionTypes';
import { FIGHTER_ROSTER, getFighterProfile } from '../game/roster';
import {
  CATEGORY_LABELS,
  STORE_CATALOG,
  STORE_CATEGORIES,
  STORE_ITEM_MAP,
  SUIT_BUNDLES,
  categoryToSlotKey,
  type SuitBundle,
} from '../game/storeCatalog';
import type { PartyId } from '../game/types';
import { FighterPreviewCanvas, type PreviewPoseMode } from './FighterPreviewCanvas';

interface FighterStoreViewProps {
  profile: PlayerProfileState;
  initialFighterId: PartyId;
  onPurchaseItem: (itemId: string) => Promise<{ ok: boolean; error?: string }>;
  onEquipItem: (
    fighterId: PartyId,
    category: CosmeticCategory,
    itemId: string | null
  ) => Promise<{ ok: boolean; error?: string }>;
  onBack: () => void;
}

const RARITY_TEXT_COLOR: Record<RarityTier, string> = {
  Common: 'text-slate-300',
  Rare: 'text-sky-400',
  Epic: 'text-violet-400',
  Legendary: 'text-amber-400',
};

export const FighterStoreView: React.FC<FighterStoreViewProps> = ({
  profile,
  initialFighterId,
  onPurchaseItem,
  onEquipItem,
  onBack,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CosmeticCategory>('outfit');
  const [selectedFighter, setSelectedFighter] = useState<PartyId>(initialFighterId);
  const [previewItem, setPreviewItem] = useState<StoreItem | null>(null);
  const [previewBundle, setPreviewBundle] = useState<SuitBundle | null>(null);
  const [poseMode, setPoseMode] = useState<PreviewPoseMode>('idle');
  const [statusNotice, setStatusNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [showAssetModal, setShowAssetModal] = useState(false);

  const assetReport = useMemo(() => getCharacterAssetAvailabilityReport(), []);
  const fighterProfile = getFighterProfile(selectedFighter);

  const categoryItems = useMemo(
    () => STORE_CATALOG.filter((item) => item.category === selectedCategory),
    [selectedCategory]
  );

  const activeCustomization: FighterCustomization = useMemo(() => {
    const equipped = { ...(profile.equippedByFighter[selectedFighter] || {}) };
    if (previewBundle) {
      return { ...equipped, ...previewBundle.customization };
    }
    if (previewItem) {
      equipped[categoryToSlotKey(previewItem.category)] = previewItem.id;
    }
    return equipped;
  }, [profile.equippedByFighter, selectedFighter, previewItem, previewBundle]);

  const handleSelectCategory = (cat: CosmeticCategory) => {
    setSelectedCategory(cat);
    setPreviewItem(null);
    setPreviewBundle(null);
    if (cat === 'special_vfx') setPoseMode('special');
    else if (cat === 'victory_anim') setPoseMode('victory');
    else setPoseMode('idle');
  };

  const handleBuy = async (item: StoreItem) => {
    setBusyItemId(item.id);
    setStatusNotice(null);
    const res = await onPurchaseItem(item.id);
    setBusyItemId(null);
    if (res.ok) {
      setStatusNotice({
        type: 'ok',
        text: `Unlocked ${item.name}! Click Equip to wear it on ${fighterProfile.fighterName}.`,
      });
      setPreviewItem(item);
    } else {
      setStatusNotice({
        type: 'err',
        text: res.error || 'Could not complete purchase.',
      });
    }
  };

  const handleEquipToggle = async (item: StoreItem, isEquipped: boolean) => {
    setBusyItemId(item.id);
    setStatusNotice(null);
    const res = await onEquipItem(
      selectedFighter,
      item.category,
      isEquipped ? null : item.id
    );
    setBusyItemId(null);
    if (res.ok) {
      setPreviewItem(null);
      setPreviewBundle(null);
      setStatusNotice({
        type: 'ok',
        text: isEquipped
          ? `Unequipped ${item.name} from ${fighterProfile.fighterName}.`
          : `Equipped ${item.name} on ${fighterProfile.fighterName}.`,
      });
    } else {
      setStatusNotice({
        type: 'err',
        text: res.error || 'Failed to update equipment.',
      });
    }
  };

  const handleBundleAction = async (bundle: SuitBundle) => {
    const missingItems = bundle.itemIds
      .map((id) => STORE_ITEM_MAP[id])
      .filter((item): item is StoreItem => Boolean(item) && !profile.ownedCosmetics.includes(item.id));
    const missingCost = missingItems.reduce((sum, item) => sum + item.price, 0);

    if (missingItems.length > 0 && profile.coins < missingCost) {
      setStatusNotice({
        type: 'err',
        text: `Need ${missingCost - profile.coins} more Coins to unlock all pieces of ${bundle.name}.`,
      });
      return;
    }

    setBusyItemId(bundle.id);
    setStatusNotice(null);
    for (const missing of missingItems) {
      const buyRes = await onPurchaseItem(missing.id);
      if (!buyRes.ok) {
        setBusyItemId(null);
        setStatusNotice({
          type: 'err',
          text: buyRes.error || `Failed unlocking ${missing.name}.`,
        });
        return;
      }
    }

    for (const itemId of bundle.itemIds) {
      const item = STORE_ITEM_MAP[itemId];
      if (!item) continue;
      await onEquipItem(selectedFighter, item.category, item.id);
    }

    setBusyItemId(null);
    setPreviewBundle(null);
    setPreviewItem(null);
    setStatusNotice({
      type: 'ok',
      text: `${bundle.name} full suit bundle equipped on ${fighterProfile.fighterName}!`,
    });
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
            Fighter Store
          </h1>
          <p className="text-xs text-slate-400 truncate">
            Unlock gear, hairstyles, accessories, special VFX, and victory animations
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAssetModal(true)}
            className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-700 bg-[#121629] hover:border-slate-500 text-xs font-semibold text-slate-300 cursor-pointer whitespace-nowrap"
          >
            3D Model Assets
          </button>

          {/* Fighter Coins Display (Top-Right) */}
          <div className="min-h-[40px] flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#121629] border border-amber-500/40">
            <Coins className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-mono-num text-sm font-extrabold text-amber-300 tabular-nums">
              {profile.coins.toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-400 hidden sm:inline">Coins</span>
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="max-w-7xl w-full mx-auto pt-3 pb-2 overflow-x-auto">
        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-[#121629] border border-slate-800">
          {STORE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {statusNotice && (
        <div
          className={`max-w-7xl w-full mx-auto mb-2 px-4 py-2 rounded-xl border text-xs font-semibold ${
            statusNotice.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
          }`}
        >
          {statusNotice.text}
        </div>
      )}

      {/* Main Two-Column Widescreen Store Layout */}
      <div className="max-w-7xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 py-2 items-stretch">
        {/* Left/Center Column: Rotatable 3D Fighter Preview */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-amber-400">
                3D Preview Fighter
              </div>
              <div className="font-display text-base font-bold text-white truncate">
                {fighterProfile.fighterName} · {fighterProfile.partyShort}
              </div>
            </div>
            <select
              value={selectedFighter}
              onChange={(e) => {
                setSelectedFighter(e.target.value as PartyId);
                setPreviewItem(null);
                setPreviewBundle(null);
              }}
              aria-label="Select preview fighter"
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#121629] border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-amber-400"
            >
              {FIGHTER_ROSTER.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.fighterName}
                </option>
              ))}
            </select>
          </div>

          <FighterPreviewCanvas
            partyId={selectedFighter}
            customization={activeCustomization}
            poseMode={poseMode}
            onPoseModeChange={setPoseMode}
            className="w-full h-[290px] sm:h-[360px] lg:flex-1 lg:min-h-[400px]"
          />

          {(previewItem || previewBundle) && (
            <div className="rounded-xl border border-amber-500/40 bg-[#121629] px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] text-amber-300 font-semibold">
                  {previewBundle ? 'Previewing Full Suit Bundle' : 'Previewing Item'}
                </div>
                <div className="text-xs font-bold text-white truncate">
                  {previewBundle ? previewBundle.name : previewItem?.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreviewItem(null);
                  setPreviewBundle(null);
                }}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer shrink-0"
              >
                Clear Preview
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Full Suit Bundles + Individual Store Item Cards */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {/* Cohesive Full Suit Bundles Strip */}
          <div className="rounded-2xl border border-slate-800 bg-[#121629] p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div>
                <h2 className="font-display text-sm font-extrabold text-white">
                  Full Suit Bundles
                </h2>
                <p className="text-[11px] text-slate-400">
                  Preview or equip a coordinated 5-piece outfit, gloves, boots, hairstyle & mask
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUIT_BUNDLES.map((bundle) => {
                const ownedCount = bundle.itemIds.filter((id) =>
                  profile.ownedCosmetics.includes(id)
                ).length;
                const missingCost = bundle.itemIds.reduce((sum, id) => {
                  if (profile.ownedCosmetics.includes(id)) return sum;
                  return sum + (STORE_ITEM_MAP[id]?.price ?? 0);
                }, 0);
                const equippedAll = bundle.itemIds.every((id) => {
                  const item = STORE_ITEM_MAP[id];
                  if (!item) return false;
                  return (
                    profile.equippedByFighter[selectedFighter]?.[categoryToSlotKey(item.category)] === id
                  );
                });
                const isPreviewingBundle = previewBundle?.id === bundle.id;
                const isBusy = busyItemId === bundle.id;
                const canAffordBundle = missingCost === 0 || profile.coins >= missingCost;

                return (
                  <div
                    key={bundle.id}
                    className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 bg-[#0D1120] ${
                      equippedAll
                        ? 'border-emerald-500/70'
                        : isPreviewingBundle
                        ? 'border-amber-400'
                        : 'border-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: bundle.accentColor }}
                        />
                        <span className="font-display text-xs font-bold text-white truncate">
                          {bundle.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {bundle.subtitle} · {ownedCount}/{bundle.itemIds.length} owned
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewItem(null);
                          setPreviewBundle(isPreviewingBundle ? null : bundle);
                          setPoseMode('idle');
                        }}
                        className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          isPreviewingBundle
                            ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                            : 'border-slate-700 bg-slate-900 hover:border-slate-500 text-slate-200'
                        }`}
                      >
                        {isPreviewingBundle ? 'Active' : 'Try On'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || equippedAll || !canAffordBundle}
                        onClick={() => void handleBundleAction(bundle)}
                        className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap ${
                          equippedAll
                            ? 'bg-emerald-500/20 border border-emerald-500/60 text-emerald-300'
                            : missingCost === 0
                            ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                            : canAffordBundle
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {equippedAll
                          ? 'Equipped'
                          : missingCost === 0
                          ? 'Equip Set'
                          : `Get ${missingCost}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
          {categoryItems.map((item) => {
            const owned = profile.ownedCosmetics.includes(item.id);
            const slotKey = categoryToSlotKey(item.category);
            const isEquipped = profile.equippedByFighter[selectedFighter]?.[slotKey] === item.id;
            const isPreviewing = previewItem?.id === item.id;
            const canAfford = profile.coins >= item.price;
            const isBusy = busyItemId === item.id;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 bg-[#121629] transition-colors ${
                  isEquipped
                    ? 'border-emerald-500/70'
                    : isPreviewing
                    ? 'border-amber-400'
                    : 'border-slate-800'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-white leading-snug">
                      {item.name}
                    </h3>
                    <span className="font-mono-num text-xs font-extrabold text-amber-300 whitespace-nowrap shrink-0 tabular-nums">
                      {item.price} Coins
                    </span>
                  </div>

                  {/* Unboxed Metadata with Clean Separators */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className={RARITY_TEXT_COLOR[item.rarity]}>{item.rarity}</span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400">{CATEGORY_LABELS[item.category]}</span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono-num text-slate-500 text-[11px]">
                      {item.id}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed pt-1">
                    {item.description}
                  </p>
                </div>

                {/* Color Swatch + Actions */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {item.visual.primaryColor && (
                      <span
                        className="w-4 h-4 rounded border border-white/20"
                        style={{ backgroundColor: item.visual.primaryColor }}
                        title="Primary Finish"
                      />
                    )}
                    {item.visual.accentColor && (
                      <span
                        className="w-4 h-4 rounded border border-white/20"
                        style={{ backgroundColor: item.visual.accentColor }}
                        title="Accent Finish"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewBundle(null);
                        setPreviewItem(isPreviewing ? null : item);
                        if (item.category === 'special_vfx') setPoseMode('special');
                        else if (item.category === 'victory_anim') setPoseMode('victory');
                      }}
                      className={`min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        isPreviewing
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-slate-700 bg-slate-900 hover:border-slate-500 text-slate-200'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {isPreviewing ? 'Previewing' : 'Preview'}
                    </button>

                    {owned ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleEquipToggle(item, isEquipped)}
                        className={`min-h-[38px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                          isEquipped
                            ? 'bg-emerald-500/20 border border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/30'
                            : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Equipped
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            Equip
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford || isBusy}
                        onClick={() => void handleBuy(item)}
                        className={`min-h-[38px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? (
                          <ShoppingBag className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                        {canAfford ? 'Buy' : `Need ${item.price - profile.coins}`}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      </div>

      {/* External GLB Character Asset Availability Modal */}
      {showAssetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-2xl max-h-[85dvh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#121629] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-white">
                  GLB / GLTF Character Asset Registry
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Modular loader checks <span className="font-mono-num text-slate-200">/public/assets/models/manifest.json</span>. Currently using high-detail weighted skeletal procedural humanoids where external `.glb` files are not supplied:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAssetModal(false)}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden">
              {assetReport.map((entry) => (
                <div
                  key={entry.partyId}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#0E1221] text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{entry.fighterName}</div>
                    <div className="font-mono-num text-[11px] text-slate-400 truncate">
                      {entry.expectedPath}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-semibold">
                    {entry.status === 'registered' ? (
                      <span className="text-emerald-400">GLB Loaded</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <FileWarning className="w-3.5 h-3.5" />
                        Missing .glb (Weighted Rig Active)
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
