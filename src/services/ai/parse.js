/**
 * Validation for model output. Even with a response schema, the model can
 * return empty arrays, zero/negative numbers or (rarely) malformed JSON, and the
 * screens render these values directly, so everything is checked here and the
 * UI only ever sees a well-formed plan or an AIResponseError.
 */

export class AIResponseError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AIResponseError';
  }
}

export function parseJson(text) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new AIResponseError('Empty response from model');
  }
  // Defensive: some models still wrap JSON in a markdown fence.
  const unfenced = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(unfenced);
  } catch {
    throw new AIResponseError('Model returned invalid JSON');
  }
}

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

function positiveInt(value, field) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n <= 0) {
    throw new AIResponseError(`Invalid ${field}: ${JSON.stringify(value)}`);
  }
  return n;
}

function optionalString(value) {
  return isNonEmptyString(value) ? value.trim() : undefined;
}

function requireString(value, field) {
  if (!isNonEmptyString(value)) throw new AIResponseError(`Missing ${field}`);
  return value.trim();
}

function requireArray(value, field) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new AIResponseError(`Missing or empty ${field}`);
  }
  return value;
}

/** Drops `undefined` keys so the object can be written to Firestore. */
function compact(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

/** Trims and de-duplicates strings case-insensitively, keeping the first spelling. */
function dedupeCaseInsensitive(items) {
  const seen = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    if (!isNonEmptyString(item)) continue;
    const key = item.trim().toLowerCase();
    if (!seen.has(key)) seen.set(key, item.trim());
  }
  return [...seen.values()];
}

export function parseWorkoutPlan(text) {
  const data = parseJson(text);

  const workoutPlan = requireArray(data.workoutPlan, 'workoutPlan').map((day, d) =>
    compact({
      day: requireString(day?.day, `workoutPlan[${d}].day`),
      title: requireString(day?.title, `workoutPlan[${d}].title`),
      durationMinutes: day?.durationMinutes ? positiveInt(day.durationMinutes, 'durationMinutes') : undefined,
      exercises: requireArray(day?.exercises, `workoutPlan[${d}].exercises`).map((ex, e) =>
        compact({
          name: requireString(ex?.name, `exercise[${d}][${e}].name`),
          sets: positiveInt(ex?.sets, 'sets'),
          reps: requireString(String(ex?.reps ?? ''), 'reps'),
          restPeriodSecs: positiveInt(ex?.restPeriodSecs, 'restPeriodSecs'),
          instructions: optionalString(ex?.instructions),
          alternativeExercise: optionalString(ex?.alternativeExercise),
          completed: false,
        })
      ),
    })
  );

  return {
    summary: optionalString(data.summary) ?? 'Personalized training plan',
    weeklyCaloriesBurnEstimate: Math.max(0, Math.round(Number(data.weeklyCaloriesBurnEstimate) || 0)),
    workoutPlan,
  };
}

export function parseMealPlan(text) {
  const data = parseJson(text);
  const macros = data.macros ?? {};

  const meals = requireArray(data.meals, 'meals').map((meal, i) =>
    compact({
      mealType: requireString(meal?.mealType, `meals[${i}].mealType`),
      name: requireString(meal?.name, `meals[${i}].name`),
      calories: positiveInt(meal?.calories, `meals[${i}].calories`),
      ingredients: Array.isArray(meal?.ingredients) ? meal.ingredients.filter(isNonEmptyString) : [],
      recipeInstructions: optionalString(meal?.recipeInstructions),
    })
  );

  return compact({
    dailyCalories: positiveInt(data.dailyCalories, 'dailyCalories'),
    macros: {
      proteinGrams: positiveInt(macros.proteinGrams, 'macros.proteinGrams'),
      carbsGrams: positiveInt(macros.carbsGrams, 'macros.carbsGrams'),
      fatsGrams: positiveInt(macros.fatsGrams, 'macros.fatsGrams'),
    },
    waterIntakeLiters: Number(data.waterIntakeLiters) > 0 ? Number(data.waterIntakeLiters) : undefined,
    meals,
    groceryList: dedupeCaseInsensitive(data.groceryList),
  });
}
