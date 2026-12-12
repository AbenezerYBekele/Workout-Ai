import { AIResponseError, parseJson, parseMealPlan, parseWorkoutPlan } from '../parse';

const validWorkout = {
  summary: 'Push / pull / legs',
  weeklyCaloriesBurnEstimate: 1450.6,
  workoutPlan: [
    {
      day: 'Day 1',
      title: 'Push',
      durationMinutes: 45,
      exercises: [
        { name: 'Push-up', sets: 3, reps: '10-12', restPeriodSecs: 60, alternativeExercise: 'Knee push-up' },
      ],
    },
  ],
};

const validMeal = {
  dailyCalories: 2200,
  macros: { proteinGrams: 150, carbsGrams: 220, fatsGrams: 70 },
  waterIntakeLiters: 3,
  meals: [{ mealType: 'Breakfast', name: 'Oats', calories: 450, ingredients: ['Oats', 'Milk'] }],
  groceryList: ['Oats', 'oats ', 'Milk'],
};

describe('parseJson', () => {
  it('parses plain JSON', () => {
    expect(parseJson('{"a":1}')).toEqual({ a: 1 });
  });

  it('strips a markdown code fence', () => {
    expect(parseJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  it('throws AIResponseError on empty or invalid input', () => {
    expect(() => parseJson('')).toThrow(AIResponseError);
    expect(() => parseJson('Sure! Here is your plan')).toThrow(AIResponseError);
    expect(() => parseJson(undefined)).toThrow(AIResponseError);
  });
});

describe('parseWorkoutPlan', () => {
  it('normalizes a valid plan', () => {
    const plan = parseWorkoutPlan(JSON.stringify(validWorkout));
    expect(plan.weeklyCaloriesBurnEstimate).toBe(1451);
    expect(plan.workoutPlan[0].exercises[0]).toEqual({
      name: 'Push-up',
      sets: 3,
      reps: '10-12',
      restPeriodSecs: 60,
      alternativeExercise: 'Knee push-up',
      completed: false,
    });
  });

  it('omits undefined optional fields so the plan can be written to Firestore', () => {
    const plan = parseWorkoutPlan(JSON.stringify(validWorkout));
    const exercise = plan.workoutPlan[0].exercises[0];
    expect('instructions' in exercise).toBe(false);
  });

  it('coerces numeric reps to a string', () => {
    const input = structuredClone(validWorkout);
    input.workoutPlan[0].exercises[0].reps = 8;
    expect(parseWorkoutPlan(JSON.stringify(input)).workoutPlan[0].exercises[0].reps).toBe('8');
  });

  it('rejects a plan with no days', () => {
    expect(() => parseWorkoutPlan(JSON.stringify({ ...validWorkout, workoutPlan: [] }))).toThrow(
      /workoutPlan/
    );
  });

  it('rejects non-positive sets', () => {
    const input = structuredClone(validWorkout);
    input.workoutPlan[0].exercises[0].sets = 0;
    expect(() => parseWorkoutPlan(JSON.stringify(input))).toThrow(/sets/);
  });

  it('rejects an exercise without a name', () => {
    const input = structuredClone(validWorkout);
    delete input.workoutPlan[0].exercises[0].name;
    expect(() => parseWorkoutPlan(JSON.stringify(input))).toThrow(AIResponseError);
  });
});

describe('parseMealPlan', () => {
  it('normalizes a valid plan and de-duplicates the grocery list', () => {
    const plan = parseMealPlan(JSON.stringify(validMeal));
    expect(plan.dailyCalories).toBe(2200);
    expect(plan.groceryList).toEqual(['Oats', 'Milk']);
    expect(plan.meals[0]).toEqual({
      mealType: 'Breakfast',
      name: 'Oats',
      calories: 450,
      ingredients: ['Oats', 'Milk'],
    });
  });

  it('drops a non-positive water target instead of failing', () => {
    const plan = parseMealPlan(JSON.stringify({ ...validMeal, waterIntakeLiters: -1 }));
    expect('waterIntakeLiters' in plan).toBe(false);
  });

  it('rejects missing macros', () => {
    expect(() => parseMealPlan(JSON.stringify({ ...validMeal, macros: undefined }))).toThrow(
      /macros/
    );
  });
});
