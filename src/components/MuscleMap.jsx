import React from 'react';
import Body from 'react-muscle-highlighter';
import { MUSCLE_TO_SLUGS, SLUG_TO_MUSCLE } from '../data/muscles';

/**
 * Pitch-black anatomical SVG muscle silhouette (frontal + trasero).
 * Crimson/flame palette matching the Fitbod/epic aesthetic:
 * - intensity 1 (secondary / recovering): #a855f7 or #fb923c
 * - intensity 2 (primary / fatigued): #f43f5e (crimson) or #ff5a1f (flame orange)
 */
export default function MuscleMap({
  primaryMuscles = [],
  secondaryMuscles = [],
  selectedMuscle = null,
  onSelectMuscle = null,
  scale = 0.76,
  compact = false,
  palette = 'flame', // 'flame' (orange/crimson) | 'recovery' (purple/crimson)
  singleSide = null // null (both) | 'front' | 'back'
}) {
  const slugMap = new Map();

  secondaryMuscles.forEach((m) => {
    const slugs = MUSCLE_TO_SLUGS[m] || [];
    slugs.forEach((slug) => {
      if (!slugMap.has(slug)) slugMap.set(slug, 1);
    });
  });

  primaryMuscles.forEach((m) => {
    const slugs = MUSCLE_TO_SLUGS[m] || [];
    slugs.forEach((slug) => slugMap.set(slug, 2));
  });

  if (selectedMuscle && selectedMuscle !== 'Todos') {
    const slugs = MUSCLE_TO_SLUGS[selectedMuscle] || [];
    slugs.forEach((slug) => slugMap.set(slug, 2));
  }

  const data = Array.from(slugMap.entries()).map(([slug, intensity]) => ({
    slug,
    intensity
  }));

  const colors =
    palette === 'recovery'
      ? ['#9333ea', '#e11d48'] // purple -> crimson red (like Fitbod screenshot)
      : ['#fb923c', '#f43f5e']; // warm amber-orange -> vivid crimson

  const handlePress = (bodyPart) => {
    if (!onSelectMuscle || !bodyPart?.slug) return;
    const mapped = SLUG_TO_MUSCLE[bodyPart.slug];
    if (!mapped) return;
    onSelectMuscle(selectedMuscle === mapped ? 'Todos' : mapped);
  };

  const showFront = !singleSide || singleSide === 'front';
  const showBack = !singleSide || singleSide === 'back';

  return (
    <div className={`flex flex-col items-center ${compact ? 'gap-1' : 'gap-2'}`}>
      <div className="flex items-center justify-center gap-3 sm:gap-6">
        {showFront && (
          <div className="flex flex-col items-center">
            <div className={onSelectMuscle ? 'cursor-pointer' : ''}>
              <Body
                data={data}
                side="front"
                gender="male"
                scale={scale}
                colors={colors}
                defaultFill="#23232c"
                defaultStroke="#383846"
                defaultStrokeWidth={1}
                border="none"
                onBodyPartPress={onSelectMuscle ? handlePress : undefined}
              />
            </div>
            <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold -mt-1">
              Frontal
            </span>
          </div>
        )}

        {showBack && (
          <div className="flex flex-col items-center">
            <div className={onSelectMuscle ? 'cursor-pointer' : ''}>
              <Body
                data={data}
                side="back"
                gender="male"
                scale={scale}
                colors={colors}
                defaultFill="#23232c"
                defaultStroke="#383846"
                defaultStrokeWidth={1}
                border="none"
                onBodyPartPress={onSelectMuscle ? handlePress : undefined}
              />
            </div>
            <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold -mt-1">
              Trasero
            </span>
          </div>
        )}
      </div>

      {!compact && (
        <div className="flex items-center gap-4 text-[10px] text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: colors[1] }}
            />
            {palette === 'recovery' ? 'Trabajado reciente' : 'Principal'}
          </span>
          {(secondaryMuscles.length > 0 || palette === 'recovery') && (
            <span className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: colors[0] }}
              />
              {palette === 'recovery' ? 'En recuperación' : 'Secundario'}
            </span>
          )}
          {onSelectMuscle && (
            <span className="text-zinc-500">· Toca un músculo</span>
          )}
        </div>
      )}
    </div>
  );
}
