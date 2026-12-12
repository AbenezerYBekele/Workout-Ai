import { Schema } from 'firebase/ai';

/**
 * Response schemas passed to Gemini as `responseSchema`. With
 * `responseMimeType: 'application/json'` the model is constrained to emit JSON
 * of exactly this shape, so the client never has to scrape JSON out of prose.
 * `parse.js` still validates the result, because a schema constrains structure
 * but not semantics (e.g. it can't stop `sets: 0`).
 */
export const workoutPlanSchema = Schema.object({
  properties: {
    summary: Schema.string(),
    weeklyCaloriesBurnEstimate: Schema.integer(),
    workoutPlan: Schema.array({
      items: Schema.object({
        properties: {
          day: Schema.string(),
          title: Schema.string(),
          durationMinutes: Schema.integer(),
          exercises: Schema.array({
            items: Schema.object({
              properties: {
                name: Schema.string(),
                sets: Schema.integer(),
                reps: Schema.string(),
                restPeriodSecs: Schema.integer(),
                instructions: Schema.string(),
                alternativeExercise: Schema.string(),
              },
              optionalProperties: ['instructions', 'alternativeExercise'],
            }),
          }),
        },
        optionalProperties: ['durationMinutes'],
      }),
    }),
  },
});

export const mealPlanSchema = Schema.object({
  properties: {
    dailyCalories: Schema.integer(),
    waterIntakeLiters: Schema.number(),
    macros: Schema.object({
      properties: {
        proteinGrams: Schema.integer(),
        carbsGrams: Schema.integer(),
        fatsGrams: Schema.integer(),
      },
    }),
    meals: Schema.array({
      items: Schema.object({
        properties: {
          mealType: Schema.string(),
          name: Schema.string(),
          calories: Schema.integer(),
          ingredients: Schema.array({ items: Schema.string() }),
          recipeInstructions: Schema.string(),
        },
        optionalProperties: ['recipeInstructions'],
      }),
    }),
    groceryList: Schema.array({ items: Schema.string() }),
  },
  optionalProperties: ['waterIntakeLiters'],
});
